#!/bin/sh
# Wait passwords written by vault-init, then start MariaDB
#

for p in root_password app_password clean_password; do
	i=0
	until [ -s "/run/db-secrets/$f" ]; do
		i=$((i + 1))
		if [ "$i" -gt 30 ]; then
			echo "[ERROR]: /run/db-secrets/$f not present after 60s"
			exit 1
		fi
		echo "Waiting for $f ($i/30)"
		sleep 3
	done
done
exec docker-entrypoint.sh "$@"
