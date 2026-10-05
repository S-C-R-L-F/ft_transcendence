#!/bin/bash
# Manage the secrets stored in Vault (secret/django)
# Usage:
#   ./vault/secret.sh list                  list secret names (never values)
#   ./vault/secret.sh check                 compare secrets.list with Vault
#   ./vault/secret.sh set <name>            set a value (hidden input)
#   ./vault/secret.sh generate <name> [len] generate a random value
# The root token never leaves the vault-init container.

PROJECT=$(basename "$PWD")
INIT="${PROJECT}_vault-init_1"

# Shell prefix run inside vault-init: address + root token read in place
PREAMBLE='export VAULT_ADDR=http://vault:8200
export VAULT_TOKEN=$(grep "Initial Root Token" /vault/keys/init.txt | awk "{print \$NF}")
'
vsh() { podman exec -i "$INIT" sh -c "${PREAMBLE}$1"; }

die() { echo "Error: $1" >&2; exit 1; }

check_name() {
	[[ "$1" =~ ^[a-z][a-z0-9_]*$ ]] \
		|| die "invalid name '$1' (lowercase letters, digits and _ only)"
}

exists() { vsh "vault kv get -field=$1 secret/django >/dev/null 2>&1"; }

confirm_overwrite() {
	if exists "$1"; then
		read -rp "Secret '$1' already exists. Overwrite it? [y/N] " a
		[ "$a" = "y" ] || die "cancelled"
	fi
}

[ -f compose.yaml ] || die "run this from the folder containing compose.yaml"
[ "$(podman inspect -f '{{.State.Running}}' "$INIT" 2>/dev/null)" = "true" ] \
	|| die "container $INIT is not running"

case "$1" in
	list)
		echo "Secrets in secret/django:"
		vsh 'vault kv get secret/django 2>/dev/null | awk "/=+ Data =+/{d=1;next} d && NF && \$1!=\"Key\" && \$1!=\"---\" {print \"  - \" \$1}"'
		;;
	check)
		vsh 'grep -v "^[[:space:]]*#" /init/secrets.list | while read -r n s; do
			[ -z "$n" ] && continue
			if vault kv get -field="$n" secret/django >/dev/null 2>&1
			then echo "  [OK]      $n"
			else echo "  [MISSING] $n ($s)"; fi
		done'
		;;
	set)
		[ -n "$2" ] || die "usage: $0 set <name>"
		check_name "$2"
		confirm_overwrite "$2"
		read -rsp "Value for '$2': " v1; echo
		read -rsp "Confirm: " v2; echo
		[ -n "$v1" ] || die "empty value"
		[ "$v1" = "$v2" ] || die "values do not match"
		printf '%s' "$v1" | vsh "vault kv patch secret/django $2=- >/dev/null" \
			&& echo "Secret '$2' stored. Restart Django to use it: make reload"
		unset v1 v2
		;;
	generate)
		[ -n "$2" ] || die "usage: $0 generate <name> [length]"
		check_name "$2"
		len=${3:-50}
		[[ "$len" =~ ^[0-9]+$ ]] || die "length must be a number"
		confirm_overwrite "$2"
		head -c 96 /dev/urandom | base64 | tr -d '\n/+=' | head -c "$len" \
			| vsh "vault kv patch secret/django $2=- >/dev/null" \
			&& echo "Secret '$2' generated ($len chars). Restart Django to use it: make reload"
		;;
	*)
		sed -n '2,8p' "$0"
		exit 1
		;;
esac
