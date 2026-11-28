#!/bin/sh
# Creates the "cleanup" database user, used by the periodic cleanup
# of inactive parties. Rights are limited to the only two tables it
# needs: core_party and core_gamesession (no INSERT: it never creates rows).
# CREATE on these two exact tables is only there to allow granting
# rights before Django's migrations create them.
# Run by the MariaDB entrypoint ONLY when the data volume is empty.
# Sourced, not executed: this file must NOT be executable.

# Read the environment ONCE: every check and the SQL use these copies
_cleanup_user="${MARIADB_CLEAN_USER:-}"
# Password from the file written by vault-init if available OR from the variable)
_cleanup_pass="${MARIADB_CLEAN_PASS:-}"
if [ -n "${MARIADB_CLEAN_PASS_FILE:-}" ] && [ -r "$MARIADB_CLEAN_PASS_FILE" ]; then
	_cleanup_pass=$(cat "$MARIADB_CLEAN_PASS_FILE")
fi


if [ -z "$MARIADB_DATABASE" ] || [ -z "$_cleanup_user" ] || [ -z "$_cleanup_pass" ]; then
	echo "init: WARNING cleanup user variables not set, cleanup user NOT created" >&2
	return 0
fi

# Only letters, digits and _: no quote or backslash can break the SQL below
case "$_cleanup_user$_cleanup_pass" in
	*[!A-Za-z0-9_]*)
		echo "init: WARNING invalid characters in cleanup user or password, cleanup user NOT created" >&2
		return 0
		;;
esac

docker_process_sql <<-EOSQL
	CREATE USER IF NOT EXISTS '${_cleanup_user}'@'%' IDENTIFIED BY '${_cleanup_pass}';
	GRANT SELECT, UPDATE, DELETE, CREATE ON \`${MARIADB_DATABASE}\`.\`core_party\` TO '${_cleanup_user}'@'%';
	GRANT SELECT, UPDATE, DELETE, CREATE ON \`${MARIADB_DATABASE}\`.\`core_gamesession\` TO '${_cleanup_user}'@'%';
EOSQL

echo "init: cleanup user '${_cleanup_user}' created with rights on core_party and core_gamesession"

# The script is sourced: do not leave the password in the entrypoint's variables
unset _cleanup_user _cleanup_pass
