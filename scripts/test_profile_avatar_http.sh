#!/usr/bin/env bash
set -euo pipefail

# Tests HTTP de /api/me/ et /api/me/avatar/ via Nginx.
# ATTENTION : utiliser EXCLUSIVEMENT un compte de test jetable :
# l'upload remplace et supprime définitivement l'avatar précédent.
BASE_URL="${BASE_URL:-https://localhost:8443}"
TMP_DIR=$(mktemp -d)
COOKIE_JAR="$TMP_DIR/cookies.txt"
trap 'rm -rf "$TMP_DIR"' EXIT

check_status() {
    local actual="$1" expected="$2" step="$3"
    if [[ "$actual" != "$expected" ]]; then
        echo "KO : $step : HTTP $actual (attendu : $expected)"
        [[ -f "$TMP_DIR/response.json" ]] && python3 -m json.tool "$TMP_DIR/response.json" 2>/dev/null || true
        exit 1
    fi
    echo "OK : $step : HTTP $actual"
}

check_json() {
    local path="$1" success="$2" detail="$3" field="${4:-}"
    python3 - "$path" "$success" "$detail" "$field" <<'PY'
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    payload = json.load(f)
assert payload.get("success") is (sys.argv[2] == "true"), payload
assert payload.get("detail") == sys.argv[3], payload
if sys.argv[4]:
    assert sys.argv[4] in payload.get("errors", {}), payload
print("OK : JSON success/detail" + ("/errors." + sys.argv[4] if sys.argv[4] else ""))
PY
}

printf '%s\n' 'ATTENTION : ce test remplace puis supprime l’avatar du compte connecté.'
printf '%s\n' 'Utiliser uniquement un compte de test dédié, sans avatar à conserver.'
read -r -p 'Confirmer le compte jetable (taper OUI) : ' CONFIRM
if [[ "$CONFIRM" != "OUI" ]]; then
    echo 'Annulé.'
    exit 1
fi
read -r -p 'Email du compte de test : ' EMAIL
read -r -s -p 'Mot de passe : ' PASSWORD
echo

# Évite une concaténation JSON non sécurisée pour les caractères spéciaux.
LOGIN_JSON=$(EMAIL="$EMAIL" PASSWORD="$PASSWORD" python3 - <<'PY'
import json, os
print(json.dumps({"email": os.environ["EMAIL"], "password": os.environ["PASSWORD"]}))
PY
)
unset PASSWORD

printf '\n=== 1. Initialisation CSRF ===\n'
STATUS=$(curl -ksS -o "$TMP_DIR/csrf.json" -w '%{http_code}' \
    -c "$COOKIE_JAR" "$BASE_URL/api/csrf/")
check_status "$STATUS" 200 'CSRF'
CSRF_TOKEN=$(awk '$6 == "csrftoken" {print $7}' "$COOKIE_JAR")
[[ -n "$CSRF_TOKEN" ]] || { echo 'KO : cookie CSRF absent'; exit 1; }

printf '\n=== 2. Connexion ===\n'
STATUS=$(curl -ksS -o "$TMP_DIR/login.json" -w '%{http_code}' \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H 'Content-Type: application/json' \
    -H "X-CSRFToken: $CSRF_TOKEN" -H "Origin: $BASE_URL" \
    --data "$LOGIN_JSON" "$BASE_URL/api/login/")
unset LOGIN_JSON
check_status "$STATUS" 200 'Login'
check_json "$TMP_DIR/login.json" true 'Connexion réussie.'
for name in access_token refresh_token; do
    awk -v name="$name" '$6 == name {found=1} END {exit !found}' "$COOKIE_JAR" || {
        echo "KO : cookie $name absent"; exit 1;
    }
done

printf '\n=== 3. GET /api/me/ ===\n'
STATUS=$(curl -ksS -o "$TMP_DIR/me.json" -w '%{http_code}' \
    -b "$COOKIE_JAR" "$BASE_URL/api/me/")
check_status "$STATUS" 200 'Profil courant'
python3 - "$TMP_DIR/me.json" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as f:
    data = json.load(f)

assert data.get("success") is True, "success=true attendu"
assert isinstance(data.get("user"), dict), "Objet user absent"

user = data["user"]

for field in ("id", "username", "email", "avatar"):
    assert field in user, f"Champ absent : {field}"

assert user["avatar"] is None, (
    "Compte de test avec avatar existant : arrêt pour ne pas le supprimer"
)

assert user["email"] == user["email"].strip().lower(), (
    "Compte avec email non normalisé : arrêt par précaution"
)
assert "password" not in user
assert "is_staff" not in user
assert "is_superuser" not in user

print("OK : GET profil ; contrat JSON valide, aucun avatar existant")
PY

printf '\n=== 4. Contrôles d’accès au profil : HTTP 401 / 403 ===\n'
STATUS=$(curl -ksS -o /dev/null -w '%{http_code}' "$BASE_URL/api/me/")
check_status "$STATUS" 401 'GET /api/me/ sans authentification'
STATUS=$(curl -ksS -o /dev/null -w '%{http_code}' \
    -b "$COOKIE_JAR" -H 'Content-Type: application/json' \
    -H "Origin: $BASE_URL" \
    -X PATCH --data '{"email":"invalid-email"}' "$BASE_URL/api/me/")
check_status "$STATUS" 403 'PATCH /api/me/ sans CSRF'

printf '\n=== 5. PATCH profil invalide : HTTP 202 ===\n'
STATUS=$(curl -ksS -o "$TMP_DIR/patch_bad.json" -w '%{http_code}' \
    -b "$COOKIE_JAR" \
    -H 'Content-Type: application/json' \
    -H "X-CSRFToken: $CSRF_TOKEN" -H "Origin: $BASE_URL" \
    -X PATCH --data '{"username":"bad!"}' "$BASE_URL/api/me/")
check_status "$STATUS" 202 'Username invalide'
check_json "$TMP_DIR/patch_bad.json" false 'Les données du profil sont invalides.' username

printf '\n=== 6. PATCH profil valide sans modification de valeurs ===\n'
# On soumet l'email existant. Cela teste le succès sans changer le profil.
PATCH_JSON=$(python3 - "$TMP_DIR/me.json" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as f:
    data = json.load(f)

user = data["user"]

print(json.dumps({"email": user["email"]}))
PY
)

STATUS=$(curl -ksS -o "$TMP_DIR/patch_ok.json" -w '%{http_code}' \
    -b "$COOKIE_JAR" \
    -H 'Content-Type: application/json' \
    -H "X-CSRFToken: $CSRF_TOKEN" -H "Origin: $BASE_URL" \
    -X PATCH --data "$PATCH_JSON" "$BASE_URL/api/me/")
check_status "$STATUS" 200 'PATCH profil valide'
check_json "$TMP_DIR/patch_ok.json" true 'Profil mis à jour.'
python3 - "$TMP_DIR/me.json" "$TMP_DIR/patch_ok.json" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as f:
    before = json.load(f)

with open(sys.argv[2], encoding="utf-8") as f:
    after = json.load(f)

assert before.get("success") is True
assert after.get("success") is True

assert isinstance(before.get("user"), dict), before
assert isinstance(after.get("user"), dict), after

before_user = before["user"]
after_user = after["user"]

assert after_user["id"] == before_user["id"]
assert after_user["username"] == before_user["username"]
assert after_user["email"] == before_user["email"]
assert after_user["avatar"] == before_user["avatar"]

print("OK : structure user et données du profil préservées")
PY


printf '\n=== 7. PUT avatar sans fichier : HTTP 202 ===\n'
# Le parser MultiPartParser attend une requête multipart, même si elle est vide.
STATUS=$(curl -ksS -o "$TMP_DIR/avatar_bad.json" -w '%{http_code}' \
    -b "$COOKIE_JAR" \
    -H "X-CSRFToken: $CSRF_TOKEN" -H "Origin: $BASE_URL" \
    -X PUT -F 'dummy=empty' "$BASE_URL/api/me/avatar/")
check_status "$STATUS" 202 'Avatar absent'
check_json "$TMP_DIR/avatar_bad.json" false 'Le fichier avatar est invalide.' avatar

printf '\n=== 8. Génération PNG et PUT avatar valide ===\n'
python3 - "$TMP_DIR/avatar.png" <<'PY'
# PNG RGB 64x64 produit avec la bibliothèque standard (aucune dépendance Pillow locale).
import struct, sys, zlib
width = height = 64
scanlines = b''.join(b'\x00' + b'\x36\x7c\xb2' * width for _ in range(height))
def chunk(name, data):
    return struct.pack('>I', len(data)) + name + data + struct.pack('>I', zlib.crc32(name + data) & 0xffffffff)
image = (b'\x89PNG\r\n\x1a\n'
         + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
         + chunk(b'IDAT', zlib.compress(scanlines))
         + chunk(b'IEND', b''))
with open(sys.argv[1], 'wb') as f:
    f.write(image)
PY
STATUS=$(curl -ksS -o "$TMP_DIR/avatar_ok.json" -w '%{http_code}' \
    -b "$COOKIE_JAR" \
    -H "X-CSRFToken: $CSRF_TOKEN" -H "Origin: $BASE_URL" \
    -X PUT -F "avatar=@$TMP_DIR/avatar.png;type=image/png" \
    "$BASE_URL/api/me/avatar/")
check_status "$STATUS" 200 'Upload avatar'
check_json "$TMP_DIR/avatar_ok.json" true 'Avatar mis à jour.'
AVATAR_PATH=$(python3 - "$TMP_DIR/avatar_ok.json" <<'PY'
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    data = json.load(f)
path = data.get('avatar')
assert isinstance(path, str) and path.startswith('/api/'), data
print(path)
PY
)

printf '\n=== 9. GET avatar via Nginx ===\n'
STATUS=$(curl -ksS -o "$TMP_DIR/downloaded_avatar" -w '%{http_code}' \
    -b "$COOKIE_JAR" "$BASE_URL$AVATAR_PATH")
check_status "$STATUS" 200 'Lecture avatar'
python3 - "$TMP_DIR/downloaded_avatar" <<'PY'
import sys
with open(sys.argv[1], 'rb') as f:
    assert f.read(8) == b'\x89PNG\r\n\x1a\n', 'Réponse non PNG'
print('OK : fichier PNG effectivement servi par Nginx')
PY

printf '\n=== 10. DELETE avatar ===\n'
for attempt in 1 2; do
    STATUS=$(curl -ksS -o "$TMP_DIR/delete_$attempt.json" -w '%{http_code}' \
        -b "$COOKIE_JAR" -H "X-CSRFToken: $CSRF_TOKEN" \
        -H "Origin: $BASE_URL" -X DELETE "$BASE_URL/api/me/avatar/")
    check_status "$STATUS" 200 "DELETE avatar #$attempt"
    check_json "$TMP_DIR/delete_$attempt.json" true 'Avatar supprimé.'
done

printf '\n=== 11. Vérification de l’avatar supprimé ===\n'
STATUS=$(curl -ksS -o /dev/null -w '%{http_code}' \
    -b "$COOKIE_JAR" "$BASE_URL$AVATAR_PATH")
check_status "$STATUS" 404 'Ancien avatar absent'

printf '\n=== 12. Logout ===\n'
STATUS=$(curl -ksS -o /dev/null -w '%{http_code}' \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "X-CSRFToken: $CSRF_TOKEN" -H "Origin: $BASE_URL" \
    -X POST "$BASE_URL/api/logout/")
check_status "$STATUS" 200 'Logout'

printf '\nOK : contrat HTTP profil + avatar vérifié via Nginx.\n'
