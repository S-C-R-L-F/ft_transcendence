#!/usr/bin/env bash

set -euo pipefail #arrête le script si fail (ou si variable non définie)

BASE_URL="https://localhost:8443"
TMP_DIR=$(mktemp -d) #mktemp = dossier temporaire
COOKIE_JAR="$TMP_DIR/cookies.txt"

trap 'rm -rf "$TMP_DIR"' EXIT #netoyage en fin de script


read -r -p "Email: " EMAIL
read -r -s -p "Password: " PASSWORD
echo

# création du json, inclut des caractères spéciaux
LOGIN_JSON=$(EMAIL="$EMAIL" PASSWORD="$PASSWORD" python3 -c '
import json
import os
print(json.dumps({
    "email": os.environ["EMAIL"],
    "password": os.environ["PASSWORD"]
}))
')
unset PASSWORD

# vérifier un statut HTTP
check_status() {
    local actual="$1"
    local expected="$2"
    local step="$3"

    if [[ "$actual" != "$expected" ]]; then
        echo "KO : $step : HTTP $actual (attendu : $expected)"
        exit 1
    fi

    echo "OK $step : HTTP $actual"
}

echo "=== 1. Initialisation CSRF ==="

#curl -k pour accepter le certificat https auto signé uniquement pour développement
# -w récupère le code http de la réponse
# -s silent -S show error (écrit même avec silent actif)
# -c enregistre les cookies reçus
STATUS=$(curl -ksS -o /dev/null -w "%{http_code}" \
    -c "$COOKIE_JAR" \
    "$BASE_URL/api/csrf/")

check_status "$STATUS" "200" "CSRF"

# on extrait la valeur du cookie csrftoken
CSRF_TOKEN=$(awk '$6 == "csrftoken" {print $7}' "$COOKIE_JAR")

if [[ -z "$CSRF_TOKEN" ]]; then
    echo "KO : No CSRF"
    exit 1
fi

echo "OK : Cookie CSRF"

echo "=== Connexion avec mauvais mot de passe ==="

# Mot de passe volontairement incorrect.
INVALID_LOGIN_JSON=$(EMAIL="$EMAIL" python3 -c '
import json
import os

print(json.dumps({
    "email": os.environ["EMAIL"],
    "password": "__invalid_password_for_test__"
}))
')

STATUS=$(curl -ksS \
    -o "$TMP_DIR/login_invalid.json" \
    -w "%{http_code}" \
    -b "$COOKIE_JAR" \
    -c "$COOKIE_JAR" \
    -H "Content-Type: application/json" \
    -H "X-CSRFToken: $CSRF_TOKEN" \
    -H "Origin: $BASE_URL" \
    -d "$INVALID_LOGIN_JSON" \
    "$BASE_URL/api/login/")

check_status "$STATUS" "202" "Login invalide"

python3 - "$TMP_DIR/login_invalid.json" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as file:
    data = json.load(file)

assert data.get("success") is False
assert data.get("detail") == "Email ou mot de passe incorrect."

print("OK : Login refusé avec success=false")
PY

# Aucun JWT ne doit être créé après un login invalide.
for COOKIE in access_token refresh_token; do
    if awk -v name="$COOKIE" \
        '$6 == name {found=1} END {exit !found}' \
        "$COOKIE_JAR"; then

        echo "KO : Cookie $COOKIE créé après un login invalide"
        exit 1
    fi
done

echo "OK : Aucun JWT créé après login invalide"


echo "=== 2. Connexion ==="

#curl -b pour envoyer les cookies enregistrés avant
# -H pour ajouter un header à la requête
# -d pour --data : pour inclure un body dans la requête > fait utiliser POST par défaut
# -H origin: base_url pour indiquer à django que la requête vient de localhost 8443 (éviter une 403)
STATUS=$(curl -ksS -o "$TMP_DIR/login.json" -w "%{http_code}" \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "Content-Type: application/json" \
    -H "X-CSRFToken: $CSRF_TOKEN" \
    -H "Origin: $BASE_URL" \
    -d "$LOGIN_JSON" \
    "$BASE_URL/api/login/")

check_status "$STATUS" "200" "Login"


# Vérification du JSON de connexion réussie.
python3 - "$TMP_DIR/login.json" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as file:
    data = json.load(file)

assert data.get("success") is True, "Login success attendu"
assert data.get("detail") == "Connexion réussie."
assert "access" not in data
assert "refresh" not in data

print("OK : Login success=true, aucun JWT dans le JSON")
PY


# check la présence des cookies sans afficher leur contenu
for COOKIE in access_token refresh_token; do
    if ! awk -v name="$COOKIE" '$6 == name {found=1} END {exit !found}' "$COOKIE_JAR"; then
        echo "KO : No cookie $COOKIE"
        exit 1
    fi
    echo "OK : Cookie $COOKIE found"
done

echo "=== 3. Refresh sans CSRF ==="

STATUS=$(curl -ksS -o /dev/null -w "%{http_code}" \
    -b "$COOKIE_JAR" \
    -X POST \
    "$BASE_URL/api/token/refresh/")

check_status "$STATUS" "403" "Refresh sans CSRF"

echo "=== 4. Refresh avec CSRF ==="

STATUS=$(curl -ksS -o "$TMP_DIR/refresh.json" -w "%{http_code}" \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "X-CSRFToken: $CSRF_TOKEN" \
    -H "Origin: $BASE_URL" \
    -X POST \
    "$BASE_URL/api/token/refresh/")

check_status "$STATUS" "200" "Refresh valide"

echo
echo "OK : auth HTTP valid !"

OLD_REFRESH=$(awk '$6 == "refresh_token" {print $7}' "$COOKIE_JAR")

echo "=== 5. Déconnexion ==="
# ici on va réutiliser les cookies de la connexion précédente
# le serveur doit révoquer le refresh token et demander la suppression des cookies jwt
STATUS=$(curl -ksS -o "$TMP_DIR/logout.json" -w "%{http_code}" \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "Origin: $BASE_URL" \
    -H "X-CSRFToken: $CSRF_TOKEN" \
    -X POST \
    "$BASE_URL/api/logout/")
# mise à jour du fichier cookies après la response

check_status "$STATUS" "200" "Logout"

echo "=== 6. Vérification des cookies ==="
#vérification qu'il ne reste aucun cookie
# test le résultat de la suppression dans le cookie jar de curl
for COOKIE in access_token refresh_token; do
    if awk -v name="$COOKIE" \
        '$6 == name {found=1} END {exit !found}' \
        "$COOKIE_JAR"; then
        echo "KO : Cookie $COOKIE encore présent"
        exit 1
    fi

    echo "OK : Cookie $COOKIE supprimé"
done

echo "=== 7. Refresh avec ancien token révoqué ==="

STATUS=$(curl -ksS -o /dev/null -w "%{http_code}" \
    -H "Origin: $BASE_URL" \
    -H "X-CSRFToken: $CSRF_TOKEN" \
    -b "$COOKIE_JAR" \
    -b "refresh_token=$OLD_REFRESH" \
    -X POST \
    "$BASE_URL/api/token/refresh/")

check_status "$STATUS" "401" "Refresh après logout"

echo "=== 8. Déconnexion répétée ==="

STATUS=$(curl -ksS -o /dev/null -w "%{http_code}" \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "Origin: $BASE_URL" \
    -H "X-CSRFToken: $CSRF_TOKEN" \
    -X POST \
    "$BASE_URL/api/logout/")

check_status "$STATUS" "200" "Deuxième logout"