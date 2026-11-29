#! /bin/bash
# Full test of Vault Services
# Usage :
# 	./test_vault.sh			test 1-8 (no destruction)
# 	./test_vault.sh --full		test 1-9 (cut the website)
# /!\ No secrets will be printed
# --- Config ---
VAULT="vault"
INIT="vault-init"
WEB=web
NGINX=nginx
DB=database
SITE_URL="https://localhost:8443/admin/login/"
ADDR="https://vault:8200"
LOCAL_ADDR="https://127.0.0.1:8200" #Addr from the container
LOCAL_CERT="/vault/tls/vault.crt" #Cert from the container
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
# wait_until <secondes> <command...> : retry every 2s
wait_until() {
	local timeout=$1; shift
	local i=0
	while [ $i -lt "$timeout" ]; do
		"$@" >/dev/null 2>&1 && return 0
		sleep 2
		i=$((i+2))
	done
	return 1
}

# Vault status code (from HTTP to HTTPS)
vault_status_code() {
		podman exec -e VAULT_ADDR="$LOCAL_ADDR" -e VAULT_CACERT="$LOCAL_CERT" \
		"$VAULT" vault status >/dev/null 2>&1
		echo $?
}

vault_unsealed()	{ [ "$(vault_status_code)" = "0" ]; }
vault_responds()	{ [ "$(vault_status_code)" != "1" ]; }
web_ready()		{ podman exec "$WEB" python manage.py check --database default;}
site_up()		{ [ "$(curl -sk -m 5 -o /dev/null -w '%{http_code}' "$SITE_URL")" = "200" ]; }
running()		{ [ "$(podman inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = "true" ]; }

# Commands Vault in Vault-init with a given Token
vt() {
	local token=$1; shift
	podman exec -e VAULT_ADDR="$ADDR" -e VAULT_TOKEN="$token" "$INIT" "$@"
}
vroot() { vt "$ROOT" "$@"; }

approle_login() {
	podman exec -e VAULT_ADDR="$ADDR" "$INIT" sh -c \
	'vault write -field=token auth/approle/login role_id="$(cat /vault/creds/role_id)" secret_id=- < /vault/creds/secret_id'
	# secret_id passed on stdin (secret_id=-), never on the command line
}
kv_version() {
	vroot vault kv metadata get -format=json secret/django 2>/dev/null \
	| grep -o '"current_version": *[0-9]*' | grep -o '[0-9]*$'
}
wait_creds_ready_since(){
	local since=$1 i=0
	while [ $i -lt 60 ]; do
		podman logs --since "$since" "$INIT" 2>&1 | grep -q "Credentials of 'django' still valid" && return 0
		sleep 2; i=$((i+2))
	done
	return 1
}
restart_nginx(){
	podman restart "$NGINX" >/dev/null 2>&1
	wait_until 30 site_up
}

# Restore after breaking the system (Test 9)
DISRUPTED=0
restore() {
	[ $DISRUPTED -eq 1 ] || return
	echo
	info "Interrupted during a destructive test: restoring a working state..."
	local since
	since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
	podman restart "$INIT" >/dev/null 2>&1
	wait_creds_ready_since "$since"
	podman restart "$WEB" >/dev/null 2>&1
	wait_until 90 web_ready
	podman restart "$NGINX" >/dev/null 2>&1
	info "Restored"
}
trap 'restore; exit 130' INT TERM

# --- Pre-verif ---
if [ ! -f compose.yaml ]; then
	echo "Launch script from root folder"
	exit 1
fi
command -v curl >/dev/null || { echo "curl is required"; exit 1;}

#-----------------------------------------
title "Test 1: every services runs"
for c in "$DB" "$WEB" "$NGINX" "$VAULT" "$INIT"; do
	if running "$c"; then ok "$c is started"; else ko "$c isn't started"; fi
done

if wait_until 30 vault_unsealed; then ok "Vault is init and unsealed"
else ko "Vault is sealed or unreachable (code $(vault_status_code))"; fi

info "Waiting for Django to be ready (90s max)"
if wait_until 90 web_ready; then ok "Django started without errors"
else ko "Django didn't started: see 'podman logs --tail=30 $WEB'"; fi

# Token Root: read in the container, never displayed
ROOT=$(podman exec "$INIT" sh -c "grep 'Initial Root Token' /vault/keys/init.txt | awk '{print \$NF}'" 2>/dev/null)
if [ -z "$ROOT" ]; then
	ko "Unable to read the token root, stopping tests"
	exit 1
fi

# ---
title "Test 2: Django use Vault"
for f in role_id secret_id; do
	if podman exec "$WEB" test -s "/run/vault/$f" 2>/dev/null; then ok "/run/vault/$f present in web"
	else ko "/run/vault/$f empty or not available in web"; fi
done

if web_ready; then ok "Connection with MariaDB with the password coming from Vault"
else ko "Django couldn't reach connexion with data base"; fi

if site_up; then ok "Web site respond with HTTPS (200 on $SITE_URL)"
else ko "Web site didn't respond 200 (try 'podman restart $NGINX')"; fi

# ---
title "Test 3: the secrets are present in Vault"
SK=$(vroot vault kv get -field=secret_key secret/django 2>/dev/null)
DBP=$(vroot vault kv get -field=db_password secret/django 2>/dev/null)

if [ -n "$SK" ]; then ok "secret_key present in (${#SK} chars)"
else ko "secret_key not present in secret/django"; fi

if [ -n "$DBP" ]; then ok "db_password present"
else ko "db_password not present in secret/django"; fi

[ -n "$SK" ] && [ ${#SK} -lt 50 ] && warn "secret_key short (${#SK} chars, 50 recommended)"
[ -n "$DBP" ] && [ ${#DBP} -lt 16 ] && warn "db_password weak (${#DBP} chars, 16 recommended)"

#--------------------------------------------------------------
title "Test 4: least privilege (token AppRole of Django)"
TOKEN=$(approle_login)
if [ -n "$TOKEN" ]; then ok "Login AppRole success with id of Django"
else ko "Login AppRole impossible"; fi

if [ -n "$TOKEN" ]; then
	if vt "$TOKEN" vault kv get secret/django >/dev/null 2>&1; then ok "Read of secret/django allowed"
	else ko "Read of secret/django refused (policy has changed ?)"; fi
	
	check_denied() {
		local label=$1; shift
		if vt "$TOKEN" "$@" 2>&1 | grep -q "permission denied"; then ok "$label: refused"
		else ko "$label: NOT refused"; fi
	}
	check_denied "Writing in secret/django"	vault kv put secret/django hack=1
	check_denied "Read another secret"	vault kv get secret/autre
	check_denied "Lists engine"		vault secrets list
	check_denied "Lists policies"		vault policy list

	vt "$TOKEN" vault token revoke -self >/dev/null 2>&1
	info "Tested Token revoke"
fi

# -------------------------------------------------------------
title "Test 5: isolation network"
podman exec "$NGINX" getent hosts web >/dev/null 2>&1
rc=$?
if [ $rc -eq 0 ]; then
	ok "nginx see the web (witness test)"
	for host in vault db; do
		if podman exec "$NGINX" getent hosts "$host" >/dev/null 2>&1; then ko "nginx could resolve '$host'"
		else ok "nginx didn't see '$host'";
		fi
	done
elif [ $rc -eq 127 ]; then
	warn "getent not present in nginx's image, isolation test ignored"
else
	ko "nginx didn't resolve 'web': test none conclusive"
fi

if curl -s -m 3 http://localhost:8200 >/dev/null 2>&1; then ko "Vault is joinable from VM on port 8200"
else ok "Vault isn't published on VM"; fi

# ----------------------------------------------------------------
title "Test 6: no secret visible in web's config"
if podman inspect "$WEB" | grep -qiE 'secret_key|password|token'; then
	ko "A sensible variable appeared in 'podman inspect $WEB'"
else
	ok "Nothing sensible present in 'podman inspect $WEB'"
fi

# -----------------------------------------------------------------
title "Test 7: Automatic unseal after restarting Vault"
podman restart "$VAULT" >/dev/null 2>&1
wait_until 20 vault_responds
if [ "$(vault_status_code)" = "2" ]; then info "Vault has become sealed"; fi
if wait_until 40 vault_unsealed; then ok "Vault automatically unsealed  by vault-init"
else ko "Vault still sealed after 40s"; fi

if site_up; then ok "The website is still accessible"
else ko "Website didn't respond anymore"; fi

# ------------------------------------------------------------------
title "Test 8: idempotence of vault-init"
V_BEFORE=$(kv_version)
SK_BEFORE=$(echo -n "$SK" | sha256sum)
SINCE=$(date -u +%Y-%m-%dT%H:%M:%SZ)

podman restart "$INIT" >/dev/null 2>&1
sleep 30
if wait_creds_ready_since "$SINCE"; then ok "Vault-init restarted all the way"
else ko "vault-init did not finish within 60s"; fi

LOGS=$(podman logs --since "$SINCE" "$INIT" 2>&1)
if echo "$LOGS" | grep -qE "First init|Enabled"; then ko "Vault-init has been re-activated/re-init"
else ok "No re-init or re-activation"; fi

V_AFTER=$(kv_version)
SK_AFTER=$(vroot vault kv get -field=secret_key secret/django 2>/dev/null | tr -d '\n' | sha256sum)
if [ -n "$V_BEFORE" ] && [ "$V_BEFORE" = "$V_AFTER" ]; then ok "Secret version not changed ($V_AFTER)"
else ko "Secret version modified ($V_BEFORE -> $V_AFTER)"; fi

if [ "$SK_BEFORE" = "$SK_AFTER" ]; then ok "SECRET_KEY not changed"
else ko "SECRET_KEY modified: sessions will be invalidated"; fi

# -----------------------------------------------------------------
if [ $FULL -eq 1 ]; then
title "Test 9: Django after Vault not available"
DISRUPTED=1
info "Stop of vault-init, restart Vault (sealed) then web"
podman stop "$INIT" >/dev/null 2>&1
podman restart "$VAULT" >/dev/null 2>&1
wait_until 20 vault_responds
podman restart "$WEB" >/dev/null 2>&1
sleep 20

if web_ready >/dev/null 2>&1; then ko "Django started even if Vault is sealed (PROBLEM)"
else ok "Django refuse to start while Vault is sealed"; fi

info "Restart of Vault-init"
podman start "$INIT">/dev/null 2>&1
if wait_until 150 web_ready; then ok "Django restart alone"
else ko "Django couldn't restart in 150s"; fi

if restart_nginx; then ok "Website is re-accessible"
else ko "Website not accessible after restart"; fi


# -------------------------------------------------------------------
title "Test 10: Revoke of secret_id"
vroot sh -c 'vault write auth/approle/role/django/secret-id/destroy secret_id=- < /vault/creds/secret_id' >/dev/null 2>&1

if [ -z "$(approle_login)" ]; then ok "Old secret_id has been refused by Vault"
else ko "Old secret_id is still working"; fi

podman restart "$WEB" >/dev/null 2>&1
sleep 20
if web_ready >/dev/null 2>&1; then ko "Django start with revoked secret_id (problem)"
else ok "Django couldn't start with revoked secret_id"; fi

info "Generating new ids with vault-init"
SINCE=$(date -u +%Y-%m-%dT%H:%M:%SZ)
podman restart "$INIT" > /dev/null 2>&1
wait_creds_ready_since "$SINCE"

if wait_until 150 web_ready; then ok "Django has restart with new ids"
else ko "Django didn't restart in 150s"; fi

if restart_nginx; then ok "Website is accessible"
else ko "Website isn't accessible after revoke"; fi

else
	title "Tests 9 and 10 are ignored (re-launch with --full to execute them)"
fi
DISRUPTED=0

# ---------------------------------------------------------------------
unset ROOT TOKEN SK DBP
echo
echo -e "\e[1m Result: \e[32m$PASS OK\e[0m, \e[31m$FAIL FAIL\e[0m, \e[33m$WARN WARN\e[0m"
[ $FAIL -eq 0 ]


