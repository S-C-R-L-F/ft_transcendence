#!/bin/sh
# Vault needs some initialisation commands to start.
# Init creates a file with 5 keys (3 needed to unseal).
# The script then configures Vault and gives Django its credentials.
# vault status codes: 0 -> unsealed, 1 -> unreachable, 2 -> sealed

export VAULT_ADDR=http://vault:8200
KEYS=/vault/keys/init.txt
CREDS=/vault/creds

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

# Store one secret, value read from stdin (not on the command line)
store() {
	if vault kv get secret/django >/dev/null 2>&1; then
		vault kv patch secret/django "$1=-" >/dev/null
	else
		vault kv put secret/django "$1=-" >/dev/null
	fi
}

# Random string of length $1
gen() {
	head -c 96 /dev/urandom | base64 | tr -d '\n/+=' | head -c "$1"
}

# Create every missing secrets declared in secrets.list file
grep -v '^[[:space:]]*#' /init/secrets.list | while read -r name source; do [ -z "$name" ] && continue
	vault kv get -field="$name" secret/django >/dev/null 2>&1 && continue
	case "$source" in
		generate:*)
			gen "${source#generate:}" | store "$name"
			echo "Secret '$name' generated"
			;;
		env:*)
			var=${source#env:}
			case "$var" in *[!A-Za-z0-9_]*) echo "WARNING: invalid variable '$var'"; continue ;; esac
			eval "val=\${$var:-}"
			if [ -n "$val" ]; then
				printf '%s' "$val" | store "$name"
				echo "Secret '$name' copied fron \$$var"
			else
				echo "WARNING: \$$var is empty, secret '$name' not set"
			fi
			;;
		manual)
			echo "WARNING: manual secret '$name' missing -> make secret-set KEY=$name"
			;;
		*)
			echo "WARNING: unknown source '$source' for '$name'"
			;;
	esac
done
			


vault policy write django /vault/policies/django-policy.hcl
vault auth list | grep -q '^approle/' \
	|| vault auth enable approle
vault write auth/approle/role/django \
	token_policies=django token_ttl=1h token_max_ttl=4h


# -----------------------------------------------------------------
# Django credentials (atomic write: temp file + move)
vault read -field=role_id auth/approle/role/django/role-id > "$CREDS/role_id.tmp"
mv "$CREDS/role_id.tmp" "$CREDS/role_id"

# secret_id: reused if existing if Vault still accept it, or create a new one
if [ -s "$CREDS/secret_id" ] && vault write auth/approle/login role_id="$(cat "$CREDS/role_id")" secret_id=-< "$CREDS/secret_id" >/dev/null 2>&1; then
		echo "Django credentials still valid"
else
		vault write -f -field=secret_id auth/approle/role/django/secret-id > "$CREDS/secret_id.tmp"
		mv "$CREDS/secret_id.tmp" "$CREDS/secret_id"
		echo "Django credentials ready"
fi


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
