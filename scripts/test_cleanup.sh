#! /bin/bash
# Full test of the cleanup service (based on tests-cleanup.md)
# Usage :
# 	./test_cleanup.sh		tests 1-6
# 	./test_cleanup.sh --full	tests 1-7 (stops and restarts cleanup)
# /!\ Creates test accounts ghost1, ghost2, ghost3: use on a disposable stack
# /!\ No secrets will be printed
# --- Config ---
CLEANUP=cleanup
WEB=web
DB=database
INIT=vault-init
ADDR="https://vault:8200"
LOOP_WAIT=45		# cleanup loop (15s) + margin

FULL=0
[ "$1" = "--full" ] && FULL=1

# --- Display ---
PASS=0; FAIL=0; WARN=0
ok()	{ echo -e " \e[32m[OK]\e[0m	$1"; PASS=$((PASS+1)); }
ko()	{ echo -e "\e[31m[FAIL]\e[0m	$1"; FAIL=$((FAIL+1)); }
warn()	{ echo -e "\e[33m[WARN]\e[0m	$1"; WARN=$((WARN+1)); }
info()	{ echo -e "\e[36m[INFO]\e[0m	$1"; }
title()	{ echo; echo -e "\e[1m== $1\e[0m	  "; }

# --- Tools ---
running()	{ [ "$(podman inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = "true" ]; }

# Python in web (all rights): only the last line is kept
web_py()	{ podman exec "$WEB" python manage.py shell -c "$1" 2>/dev/null | tail -1; }

# Root query in database, no column names
db_root()	{ podman exec "$DB" sh -c "MYSQL_PWD=\"\$(cat /run/db-secrets/root_password)\" mariadb -u root -N -e \"$1\"" 2>/dev/null; }
#db_root()	{ podman exec "$DB" sh -c "MYSQL_PWD=\"\$MARIADB_ROOT_PASSWORD\" mariadb -u root -N -e \"$1\"" 2>/dev/null; }

# AppRole login with the credentials found in <dir> of vault-init, then read <path>
# Prints ALLOWED or DENIED, never the values
vault_read_as() {
	local dir=$1 path=$2
	podman exec -e VAULT_ADDR="$ADDR" "$INIT" sh -c "
		TOKEN=\$(vault write -field=token auth/approle/login role_id=\"\$(cat $dir/role_id)\" secret_id=- < $dir/secret_id 2>/dev/null)
		[ -n \"\$TOKEN\" ] || { echo NOLOGIN; exit 0; }
		VAULT_TOKEN=\$TOKEN vault kv get $path >/dev/null 2>&1 && echo ALLOWED || echo DENIED
		VAULT_TOKEN=\$TOKEN vault token revoke -self >/dev/null 2>&1
	"
}

wait_log_since() {
	local container=$1 since=$2 pattern=$3 timeout=$4 i=0
	while [ $i -lt "$timeout" ]; do
		podman logs --since "$since" "$container" 2>&1 | grep -q "$pattern" && return 0
		sleep 2; i=$((i+2))
	done
	return 1
}

# Common Python: get or create a test user
PY_USER='
from django.contrib.auth import get_user_model
U = get_user_model()
def user(name):
    u = U.objects.filter(username=name).first()
    return u or U.objects.create_user(
        username=name, email=f"{name}@cleanup.test", password="Test-cleanup-1234"
    )
'

# --- Pre-verif ---
if [ ! -f compose.yaml ]; then
	echo "Launch script from root folder"
	exit 1
fi

#-----------------------------------------
title "Test 1: cleanup service runs"
for c in "$CLEANUP" "$WEB" "$DB" "$INIT"; do
	if running "$c"; then ok "$c is started"; else ko "$c isn't started"; fi
done

if podman logs "$CLEANUP" 2>&1 | grep -q "démarré"; then ok "cleanup command started"
else ko "No 'démarré' in cleanup logs"; fi

RC=$(podman inspect "$CLEANUP" --format '{{.RestartCount}}' 2>/dev/null)
if [ "$RC" = "0" ]; then ok "No restart of cleanup"
else ko "cleanup restarted $RC time(s)"; fi

#-----------------------------------------
title "Test 2: MariaDB identity and least privilege"
DBUSER=$(podman exec "$CLEANUP" python manage.py shell -c \
	"from django.db import connection; print(connection.settings_dict['USER'])" 2>/dev/null | tail -1)
if [ "$DBUSER" = "cleanup" ]; then ok "cleanup connects to MariaDB as 'cleanup'"
else ko "cleanup connects as '$DBUSER' (expected 'cleanup')"; fi

if podman exec "$CLEANUP" python manage.py shell -c \
	"from django.contrib.auth import get_user_model; print(get_user_model().objects.count())" 2>&1 \
	| grep -q "1142"; then ok "Reading users table: refused (1142)"
else ko "Reading users table: NOT refused"; fi

GRANTS=$(podman exec "$DB" sh -c 'MYSQL_PWD="$(cat /run/db-secrets/clean_password)" mariadb -u "$MARIADB_CLEAN_USER" -N -e "SHOW GRANTS;"' 2>/dev/null)
#GRANTS=$(podman exec "$DB" sh -c 'MYSQL_PWD="$MARIADB_CLEAN_PASS" mariadb -u "$MARIADB_CLEAN_USER" -N -e "SHOW GRANTS;"' 2>/dev/null)
if [ -z "$GRANTS" ]; then
	ko "Unable to read grants of cleanup"
else
	OTHERS=$(echo "$GRANTS" | grep -v "GRANT USAGE" | grep -vE 'core_party`|core_gamesession`')
	if echo "$GRANTS" | grep -q 'core_party`' && echo "$GRANTS" | grep -q 'core_gamesession`' && [ -z "$OTHERS" ]; then
		ok "Grants on core_party and core_gamesession only"
	else
		ko "Unexpected grants for cleanup"
		echo "$GRANTS"
	fi
fi

ANON=$(db_root "SELECT COUNT(*) FROM mysql.user WHERE User='';")
if [ "$ANON" = "0" ]; then ok "No anonymous MariaDB user"
else ko "Anonymous MariaDB user(s) found ($ANON)"; fi

#-----------------------------------------
title "Test 3: identity isolation in Vault"
check_vault() {
	local who=$1 dir=$2 path=$3 expected=$4
	local got
	got=$(vault_read_as "$dir" "$path")
	if [ "$got" = "$expected" ]; then ok "$who -> $path: $got"
	else ko "$who -> $path: $got (expected $expected)"; fi
}
check_vault cleanup /vault/creds-cleanup secret/cleanup ALLOWED
check_vault cleanup /vault/creds-cleanup secret/django  DENIED
check_vault django  /vault/creds         secret/django  ALLOWED
check_vault django  /vault/creds         secret/cleanup DENIED

#-----------------------------------------
title "Test 4: Vault certificate in cleanup"
CA_FILES=$(podman exec "$CLEANUP" ls /run/vault-ca/ 2>/dev/null)
if [ "$CA_FILES" = "vault.crt" ]; then ok "/run/vault-ca contains only vault.crt"
else ko "/run/vault-ca contains: '${CA_FILES:-nothing}' (expected only vault.crt)"; fi

#-----------------------------------------
title "Test 5: abandoned waiting party is deleted"
ID1=$(podman exec -i "$WEB" python manage.py shell 2>/dev/null <<EOF | grep '^PARTY_ID=' | cut -d= -f2
$PY_USER
from datetime import timedelta
from django.utils import timezone
from core.models import Party
from core.services.party import join_matchmaking
p = join_matchmaking(user("ghost1"))
old = timezone.now() - timedelta(minutes=5)
Party.objects.filter(pk=p.pk).update(player_1_last_seen_at=old, created_at=old)
print(f"PARTY_ID={p.pk}")
EOF
)
if [ -z "$ID1" ]; then
	ko "Unable to create the waiting party"
else
	info "Waiting party $ID1 created, waiting for cleanup (${LOOP_WAIT}s max)"
	i=0; GONE=0
	while [ $i -lt $LOOP_WAIT ]; do
		if [ "$(web_py "from core.models import Party; print(Party.objects.filter(pk=$ID1).exists())")" = "False" ]; then
			GONE=1; break
		fi
		sleep 3; i=$((i+3))
	done
	if [ $GONE -eq 1 ]; then ok "Party $ID1 deleted (${i}s)"
	else
		ko "Party $ID1 still exists after ${LOOP_WAIT}s"
		# Remove it so that test 6 does not join this party
		web_py "from core.models import Party; Party.objects.filter(pk=$ID1).delete(); print('ok')" >/dev/null
	fi
fi

#-----------------------------------------
title "Test 6: running party, player 1 gone = forfeit"
OUT=$(podman exec -i "$WEB" python manage.py shell 2>/dev/null <<EOF | grep '^PARTY='
$PY_USER
from datetime import timedelta
from django.utils import timezone
from core.models import Party
from core.services.party import join_matchmaking
join_matchmaking(user("ghost2"))
p = join_matchmaking(user("ghost3"))
Party.objects.filter(pk=p.pk).update(
    player_1_last_seen_at=timezone.now() - timedelta(minutes=5),
    player_2_last_seen_at=timezone.now(),
)
print(f"PARTY={p.pk}|{Party.objects.get(pk=p.pk).status}")
EOF
)
ID2=$(echo "$OUT" | cut -d= -f2 | cut -d'|' -f1)
STATUS_BEFORE=$(echo "$OUT" | cut -d'|' -f2)
if [ -z "$ID2" ]; then
	ko "Unable to create the running party"
else
	info "Running party $ID2 created (status '$STATUS_BEFORE'), waiting for cleanup (${LOOP_WAIT}s max)"
	i=0; STATUS_AFTER="$STATUS_BEFORE"
	while [ $i -lt $LOOP_WAIT ]; do
		STATUS_AFTER=$(web_py "from core.models import Party; print(Party.objects.get(pk=$ID2).status)")
		[ "$STATUS_AFTER" != "$STATUS_BEFORE" ] && break
		sleep 3; i=$((i+3))
	done
	if [ "$STATUS_AFTER" != "$STATUS_BEFORE" ]; then ok "Party $ID2 closed: '$STATUS_BEFORE' -> '$STATUS_AFTER' (${i}s)"
	else ko "Party $ID2 still '$STATUS_BEFORE' after ${LOOP_WAIT}s"; fi

	SESSION=$(web_py "from core.models import GameSession; s = GameSession.objects.filter(party_id=$ID2).first(); print(f'{s.status}|{s.result}|{s.winner_slot}' if s else 'NONE')")
	info "Session: status|result|winner = $SESSION"
	WINNER=$(echo "$SESSION" | cut -d'|' -f3)
	if [ "$WINNER" = "2" ]; then ok "Winner is player 2 (forfeit of player 1)"
	else ko "Winner is '$WINNER' (expected 2)"; fi
	# TODO: also check the exact session status/result values (forfeit)
fi

#-----------------------------------------
if [ $FULL -eq 1 ]; then
title "Test 7: clean stop and restart of cleanup"
START=$(date +%s%N)
podman stop "$CLEANUP" >/dev/null 2>&1
MS=$(( ($(date +%s%N) - START) / 1000000 ))
if [ $MS -lt 2000 ]; then ok "cleanup stopped in ${MS} ms"
else ko "cleanup took ${MS} ms to stop (expected < 2000)"; fi

SINCE=$(date -u +%Y-%m-%dT%H:%M:%SZ)
podman start "$CLEANUP" >/dev/null 2>&1
if wait_log_since "$CLEANUP" "$SINCE" "démarré" 90; then ok "cleanup restarted"
else ko "cleanup did not restart within 90s"; fi
else
	title "Test 7 is ignored (re-launch with --full to execute it)"
fi

# ---------------------------------------------------------------------
echo
echo -e "\e[1m Result: \e[32m$PASS OK\e[0m, \e[31m$FAIL FAIL\e[0m, \e[33m$WARN WARN\e[0m"
[ $FAIL -eq 0 ]
