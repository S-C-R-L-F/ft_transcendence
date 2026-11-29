#!/usr/bin/env bash
# Waiting answer from database (Mariadb | db service)
#

set -u

for i in $(seq 1 30); do
	if podman exec database healthcheck.sh --connect --innodb_initialized 2>/dev/null; then
		echo "Data base ready after $i tries"
		exit 0
	fi
	echo "Tries $i : data base isn't ready, waiting..."
	sleep 5
done
echo "Database isn't ready on time"
podman logs database 2>&1 | tail -30
exit 1
