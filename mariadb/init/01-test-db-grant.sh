#!/bin/sh
# Gives the project user full rights ton Django's test db
# (test_<db_name>) used by "manage.py test"
# Run by MariaDB entrypoint ONly when the data volume is empty

if [ -z "$MARIADB_DATABASE" ] || [ -z "$MARIADB_USER" ]; then
		echo "[WARNING] Init: MARIADB_DATABASE or MARIADB_USER not set, test grant skipped"
		return 0
fi

docker_process_sql <<-EOSQL
	GRANT ALL PRIVILEGES ON \`test_${MARIADB_DATABASE}\`.* TO '${MARIADB_USER}'@'%';
EOSQL

echo "Init: test database grant created for '${MARIADB_USER}'"
