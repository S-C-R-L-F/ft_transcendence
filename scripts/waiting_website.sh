#!/usr/bin/env bash
# Waiting answer from website https://localhost:8443 (5 mins)
#

set -u

URL="https://127.0.0.1:8443/"
echo "Waiting connection's established"
for i in $(seq 1 40); do
		code=$(curl -sk -o /dev/null -w '%{http_code}' "$URL" 2>/dev/null || echo "000")
		case "$code" in
				200|301|302|400|403|404)
						exit 0
						;;
		esac
		#echo "Tries $i : code '$code', waiting..."
		sleep 5
done
echo "Website didn't respond after $i tries.."
exit 1

