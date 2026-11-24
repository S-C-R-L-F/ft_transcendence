#!/bin/bash
# Manage the secrets stored in Vault (secret/<service>, default service: django)
# Usage:
#   ./vault/secret.sh list                              list secret names of every service (never values)
#   ./vault/secret.sh check                             compare secrets.list with Vault
#   ./vault/secret.sh set <name> [service]              set a value (hidden input)
#   ./vault/secret.sh generate <name> [len] [service]   generate a random value
# The root token never leaves the vault-init container.

# Fixed name (container_name in compose.yaml): works from any folder
INIT=vault-init

# Shell prefix run inside vault-init: address + root token read in place
PREAMBLE='export VAULT_ADDR=https://vault:8200
export VAULT_TOKEN=$(grep "Initial Root Token" /vault/keys/init.txt | awk "{print \$NF}")
'
vsh() { podman exec -i "$INIT" sh -c "${PREAMBLE}$1"; }

die() { echo "Error: $1" >&2; exit 1; }

check_name() {
	[[ "$1" =~ ^[a-z][a-z0-9_]*$ ]] \
		|| die "invalid name '$1' (lowercase letters, digits and _ only)"
}

check_service() {
	[[ "$1" =~ ^[a-z][a-z0-9_-]*$ ]] \
		|| die "invalid service '$1' (lowercase letters, digits, _ and - only)"
}

# $1 = name, $2 = service
exists() { vsh "vault kv get -field=$1 secret/$2 >/dev/null 2>&1"; }

confirm_overwrite() {
	if exists "$1" "$2"; then
		read -rp "Secret '$2/$1' already exists. Overwrite it? [y/N] " a
		[ "$a" = "y" ] || die "cancelled"
	fi
}

# Command run in vault-init to store the value read on stdin
# patch if secret/<service> exists, otherwise create it (new service)
# $1 = service, $2 = name (both validated above)
store_cmd() {
	echo "if vault kv get secret/$1 >/dev/null 2>&1; then vault kv patch secret/$1 $2=- >/dev/null; else vault kv put secret/$1 $2=- >/dev/null; fi"
}

[ "$(podman inspect -f '{{.State.Running}}' "$INIT" 2>/dev/null)" = "true" ] \
	|| die "container $INIT is not running"

case "$1" in
	list)
		vsh 'for svc in $(vault kv list secret/ 2>/dev/null | tail -n +3 | tr -d "/"); do
			echo "Secrets in secret/$svc:"
			vault kv get "secret/$svc" 2>/dev/null | awk "/=+ Data =+/{d=1;next} d && NF && \$1!=\"Key\" && \$1!=\"---\" {print \"  - \" \$1}"
		done'
		;;
	check)
		vsh 'grep -v "^[[:space:]]*#" /init/secrets.list | while read -r n s p; do
			[ -z "$n" ] && continue
			p=${p:-django}
			if vault kv get -field="$n" "secret/$p" >/dev/null 2>&1
			then echo "  [OK]      $p/$n"
			else echo "  [MISSING] $p/$n ($s)"; fi
		done'
		;;
	set)
		[ -n "$2" ] || die "usage: $0 set <name> [service]"
		svc=${3:-django}
		check_name "$2"
		check_service "$svc"
		confirm_overwrite "$2" "$svc"
		read -rsp "Value for '$svc/$2': " v1; echo
		read -rsp "Confirm: " v2; echo
		[ -n "$v1" ] || die "empty value"
		[ "$v1" = "$v2" ] || die "values do not match"
		printf '%s' "$v1" | vsh "$(store_cmd "$svc" "$2")" \
			&& echo "Secret '$svc/$2' stored. Restart the services to use it: make reload"
		unset v1 v2
		;;
	generate)
		[ -n "$2" ] || die "usage: $0 generate <name> [length] [service]"
		len=${3:-50}
		svc=${4:-django}
		check_name "$2"
		check_service "$svc"
		[[ "$len" =~ ^[0-9]+$ ]] || die "length must be a number"
		confirm_overwrite "$2" "$svc"
		head -c 96 /dev/urandom | base64 | tr -d '\n/+=' | head -c "$len" \
			| vsh "$(store_cmd "$svc" "$2")" \
			&& echo "Secret '$svc/$2' generated ($len chars). Restart the services to use it: make reload"
		;;
	*)
		sed -n '2,8p' "$0"
		exit 1
		;;
esac
