#!/bin/sh
# Vault needs some initialisation commands to start.
# Init creates a file with 5 keys (3 needed to unseal).
# The script then configures Vault and gives Django its credentials.
# vault status codes: 0 -> unsealed, 1 -> unreachable, 2 -> sealed

export VAULT_ADDR=https://vault:8200
KEYS=/vault/keys/init.txt
CREDS=/vault/creds
CREDS_CLEANUP=/vault/creds-cleanup

echo "Waiting response from Vault"
while true; do
	vault status >/dev/null 2>&1
	[ $? -ne 1 ] && break
	sleep 2
done


# -----------------------------------------------------------------
# Use 3 keys out of 5
unseal() {
	n=0
	for key in $(grep 'Unseal Key' "$KEYS" | head -n 3 | awk '{print $NF}'); do
		if ! vault operator unseal "$key" >/dev/null; then
			echo "ERREUR : échec du déscellement avec une des clés."
		fi
		n=$((n + 1))
	done
	echo "$n key(s) used to unseal Vault"
}


# -----------------------------------------------------------------
# Init only once, the very first time
if ! vault status -format=json 2>/dev/null | grep -q '"initialized": true'; then
	echo "First init of Vault"
	if ! vault operator init -key-shares=5 -key-threshold=3 > "$KEYS"; then
		echo "ERREUR : vault operator init a échoué."
		rm -f "$KEYS"
		exit 1
	fi
	chmod 600 "$KEYS"
fi


# ------------------------------------------------------------------
# Unseal, with checks
if [ ! -s "$KEYS" ]; then
	echo "ERREUR : Vault est déjà initialisé mais $KEYS est absent ou vide."
	echo "Les clés ont été perdues. Supprimez les volumes vault_* et relancez."
	exit 1
fi

unseal

vault status >/dev/null 2>&1
if [ $? -eq 2 ]; then
	echo "ERREUR : Vault est toujours scellé après le déscellement."
	echo "Vérifiez le contenu de $KEYS."
	exit 1
fi
echo "Vault is open"

export VAULT_TOKEN=$(grep 'Initial Root Token' "$KEYS" | awk '{print $NF}')


# -----------------------------------------------------------------
# Configure Vault and store the secrets (idempotent)
vault secrets list | grep -q '^secret/' \
	|| vault secrets enable -path=secret kv-v2

# Store one secret in secret/<path>, value read from stdin (not on the command line)
# $1 = path, $2 = name
store() {
	if vault kv get "secret/$1" >/dev/null 2>&1; then
		vault kv patch "secret/$1" "$2=-" >/dev/null
	else
		vault kv put "secret/$1" "$2=-" >/dev/null
	fi
}

# Random string of length $1
gen() {
	head -c 96 /dev/urandom | base64 | tr -d '\n/+=' | head -c "$1"
}

# Create every missing secrets declared in secrets.list file
grep -v '^[[:space:]]*#' /init/secrets.list | while read -r name source path; do [ -z "$name" ] && continue
	path=${path:-django}
	case "$path" in *[!a-z0-9_-]*) echo "WARNING: invalid path '$path' for '$name'"; continue ;; esac
	vault kv get -field="$name" "secret/$path" >/dev/null 2>&1 && continue
	case "$source" in
		generate:*)
			gen "${source#generate:}" | store "$path" "$name"
			echo "Secret '$path/$name' generated"
			;;
		env:*)
			var=${source#env:}
			case "$var" in *[!A-Za-z0-9_]*) echo "WARNING: invalid variable '$var'"; continue ;; esac
			eval "val=\${$var:-}"
			if [ -n "$val" ]; then
				printf '%s' "$val" | store "$path" "$name"
				echo "Secret '$path/$name' copied from \$$var"
			else
				echo "WARNING: \$$var is empty, secret '$path/$name' not set"
			fi
			;;
		manual)
			echo "WARNING: manual secret '$path/$name' missing -> make secret-set KEY=$name"
			;;
		*)
			echo "WARNING: unknown source '$source' for '$path/$name'"
			;;
	esac
done

vault auth list | grep -q '^approle/' \
	|| vault auth enable approle

# One policy + one AppRole per service: /vault/policies/<svc>-policy.hcl, role <svc>
for svc in django cleanup; do
	vault policy write "$svc" "/vault/policies/$svc-policy.hcl"
	vault write "auth/approle/role/$svc" \
		token_policies="$svc" token_ttl=1h token_max_ttl=4h
done

# -----------------------------------------------------------------
# Django credentials (atomic write: temp file + move)
# $1 = role name, $2 = credentials directory
# role_id is stable -> always rewritten
# secret_id: reused while Vault accept it, otherwise create a new one
write_creds() {
	vault read -field=role_id "auth/approle/role/$1/role-id" > "$2/role_id.tmp"
	mv "$2/role_id.tmp" "$2/role_id"

	if [ -s "$2/secret_id" ] \
		&& vault write auth/approle/login role_id="$(cat "$2/role_id")" secret_id=- \
			< "$2/secret_id" >/dev/null 2>&1; then
		echo "Credentials of '$1' still valid"
	else
		vault write -f -field=secret_id "auth/approle/role/$1/secret-id" > "$2/secret_id.tmp"
		mv "$2/secret_id.tmp" "$2/secret_id"
		echo "Credentials of '$1' ready"
	fi
}

write_creds django "$CREDS"
write_creds cleanup "$CREDS_CLEANUP"

# -----------------------------------------------------------------
# Mariadb passwords (root & user) written as files in the db_secrets volume
# 
DB_SECRETS=/vault/db-secrets
MYSQL_UI=999 # ui of mysql in the image of Mariadb: 
# 				check with podman exec database id -u mysql
chown	"$MYSQL_UI:$MYSQL_UI" "$DB_SECRETS"
chmod 700 "$DB_SECRETS"

# Atomic write, content read from stdin. $1 = file name
#
put_db_in_file() {
	cat > "$DB_SECRETS/$1.tmp" || return 1
	chown "$MYSQL_UI:$MYSQL_UI" "$DB_SECRETS/$1.tmp"
	chmod 400 "$DB_SECRETS/$1.tmp"
	mv "$DB_SECRETS/$1.tmp" "$DB_SECRETS/$1"
	
# Copy of secret/<path> -> db_password to file | $1 = vault path, $2 = file name
#
export_db_pass(){
	value=$(vault kv get -field=db_password "secret/$1" 2>/dev/null)
	if [ -z "$val" ]; then
		echo "ERROR: secret/$1/db_password not found and $2 not written"
		exit 1
	fi
	printf '%s' "$val" | put_db_in_file "$2"
	unset value
}

export_db_pass django app_password
export_db_pass cleanup clean_password

# Root Password: generated once, never stored in Vault
#
[ -s "$DB_SECRETS/root_password" ] || gen 32 | put_db_in_file root_password
echo "Secrets Mariadb are ready now"

# -----------------------------------------------------------------
# Watch: unseal again if Vault restarts
while true; do
	sleep 10
	vault status >/dev/null 2>&1
	if [ $? -eq 2 ]; then
		echo "Vault sealed, unsealing..."
		unseal
	fi
done
