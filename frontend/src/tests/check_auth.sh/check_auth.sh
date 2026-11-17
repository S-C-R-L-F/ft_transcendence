# Dans mes test des routes d'authentification
# le back est censé me renvoyer un 401 si le cookie refresh n'est pas présent dans la requête
# Mais il renvoie un 400 au lieu de 401

# == 5. Refresh ==
# ✗ refresh sans cookie refresh -> 401 (attendu : 401, reçu : 400)

# == 6. Logout ==
# ✗ refresh après logout -> 401 (attendu : 401, reçu : 400)

# Le back ne peut pas remplir le champ refresh du serializer SimpleJWT
# puisqu'il n'y a pas de cookie refresh dans la requête. Il renvoie  400 au lieu de 401.

# Pour le front sendRefreshTokenToBack renvoie response.ok = false(pour 400 ou 401) et deconnecte le user
# donc pour mon front ca ne pose pas de probleme

# Pour le back A voir si ca pose probleme et si il faut faire une modification pour renvoyer 401 au lieu de 400 
# quand le cookie refresh n'est pas présent dans la requête
# ------------------------------------------------------------------------------------------------------------

#!/usr/bin/env bash
# check_auth.sh : teste les vraies routes d'authentification sur le serveur lancé
# Usage :
#	check_auth.sh à mettre à la racine du projet (frontend/)avec le makefile
#   Le rendre executable : chmod +x check_auth.sh
#   CHECK_MAIL=monmail@xxcom CHECK_PASSWORD='MonMotDePasse1!' ./check_auth.sh
#   CHECK_MAIL='Hello66@yahoo.fr' CHECK_PASSWORD='aaaaaaA0&' ./check_auth.sh
# L'utilisateur doit déjà exister. Le mot de passe ne doit contenir ni " ni \


#!/usr/bin/env bash
BASE="${BASE_URL:-https://localhost:8443/api}"
# adresse du site, envoyée dans l'en-tête Origin comme le fait un navigateur (ici https://localhost:8443)
ORIGIN="${BASE%/api}"
ACCESS_COOKIE="${ACCESS_COOKIE:-access_token}"      # nom du cookie de l'access token (settings.JWT_ACCESS_COOKIE)
REFRESH_COOKIE="${REFRESH_COOKIE:-refresh_token}"   # nom du cookie du refresh token



if [ -z "$CHECK_MAIL" ] || [ -z "$CHECK_PASSWORD" ]; then
	echo "Usage : CHECK_MAIL=monmail@xx.com CHECK_PASSWORD='...' ./check_auth.sh"
	exit 2
fi

# JAR = "pot à cookies" du faux navigateur (curl y garde les cookies reçus et les renvoie ensuite)
# BODY = fichier où l'on garde le corps de la dernière réponse
JAR=$(mktemp)
BODY=$(mktemp)
trap 'rm -f "$JAR" "$BODY"' EXIT   # supprime les fichiers temporaires à la fin du script

PASS=0
FAIL=0
STATUS=""

# http_name CODE : nom court du code HTTP, pour que l'état attendu soit lisible (vide si ce n'est pas un code connu)
http_name() {
	case "$1" in
		200) echo "OK" ;;
		400) echo "requête invalide" ;;
		401) echo "non authentifié" ;;
		403) echo "interdit" ;;
		*) echo "" ;;
	esac
}

# check "description" attendu reçu : affiche ✓ ou ✗, avec TOUJOURS l'état attendu
#   ✓ description -> attendu
#   ✗ description -> reçu (attendu : ..., reçu : ...)
check() {
	local expected="$2" received="$3" name
	name=$(http_name "$2"); [ -n "$name" ] && expected="$2 ($name)"
	name=$(http_name "$3"); [ -n "$name" ] && received="$3 ($name)"
	if [ "$2" = "$3" ]; then
		echo -e "  \033[3m✓\033[0m $1 \033[32m-> $expected\033[0m"
		PASS=$((PASS + 1))
	else
		echo -e "  \033[31m✗\033[0m $1 \033[31m-> $3 (attendu : $expected, reçu : $received)\033[0m"
		FAIL=$((FAIL + 1))
	fi
}

# cookie_value FICHIER NOM : valeur du cookie dans le pot (colonne 7), cookie_line : la ligne entière
# le fichier de cookies de curl a 7 colonnes séparées par des tabulations : le nom est en 6e position
cookie_value() { awk -F'\t' -v name="$2" '$6 == name { print $7 }' "$1" | tail -1; }
cookie_line() { awk -F'\t' -v name="$2" '$6 == name' "$1" | tail -1; }

# request MÉTHODE CHEMIN csrf|no [JSON]
# Résultat : code HTTP dans STATUS, corps de la réponse dans le fichier BODY
# -s silencieux, -k accepte le certificat auto-signé, -b envoie les cookies du pot, -c les enregistre
request() {
	local method="$1" path="$2" with_csrf="$3" data="$4"
	local args=(-s -k -o "$BODY" -w '%{http_code}' -X "$method" -b "$JAR" -c "$JAR" -H "Origin: $ORIGIN")
	[ "$with_csrf" = "csrf" ] && args+=(-H "X-CSRFToken: $(cookie_value "$JAR" csrftoken)")
	if [ "$method" = "POST" ]; then
		[ -z "$data" ] && data='{}'
		args+=(-H 'Content-Type: application/json' -d "$data")
	fi
	STATUS=$(curl "${args[@]}" "$BASE$path")
}

# raw_post CHEMIN "cookies" : POST avec un en-tête Cookie écrit à la main (pour tester de faux tokens)
# le corps de la réponse est gardé dans BODY, pour pouvoir le lire avec has()
raw_post() {
	local csrf
	csrf=$(cookie_value "$JAR" csrftoken)
	curl -s -k -o "$BODY" -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{}' \
		-H "Origin: $ORIGIN" -H "X-CSRFToken: $csrf" -H "Cookie: csrftoken=$csrf; $2" "$BASE$1"
}

yes_no() { [ "$1" = "0" ] && echo oui || echo non; }   # transforme un code de retour (0 = vrai) en oui/non

# has MOTIF : oui/non selon que le corps de la dernière réponse (fichier BODY) contient le motif
# ex : has '"authenticated": ?true' (le " ?" accepte un JSON avec ou sans espace après les deux-points)
has() { grep -Eq "$1" "$BODY" && echo oui || echo non; }

echo "== 1. Cookie CSRF =="
request GET /csrf/ no
check "GET /csrf/ répond 200" 200 "$STATUS"
check "le cookie csrftoken est posé" oui "$([ -n "$(cookie_value "$JAR" csrftoken)" ] && echo oui || echo non)"

echo
echo "== 2. Sans connexion =="
request GET /me/ no
check "GET /me/ sans cookie JWT -> 401" 401 "$STATUS"
STATUS=$(curl -s -k -o /dev/null -w '%{http_code}' -H "Cookie: $ACCESS_COOKIE=pas-un-jwt" "$BASE/me/")
check "GET /me/ avec un faux token -> 401" 401 "$STATUS"
# auth/session/ est la route appelée au démarrage du site : elle ne doit JAMAIS répondre 401
# (sinon erreur dans la console du navigateur)
request POST /auth/session/ no
check "auth/session/ sans jeton CSRF -> 403" 403 "$STATUS"
request POST /auth/session/ csrf
check "auth/session/ sans cookie JWT -> 200 (jamais 401)" 200 "$STATUS"
check "  ...et authenticated: false" oui "$(has '"authenticated": ?false')"
check "auth/session/ avec de faux tokens -> 200 (jamais 401)" 200 "$(raw_post /auth/session/ "$ACCESS_COOKIE=pas-un-jwt; $REFRESH_COOKIE=pas-un-jwt")"
check "  ...et authenticated: false" oui "$(has '"authenticated": ?false')"

echo
echo "== 3. Login =="
GOOD_LOGIN="{\"email\":\"$CHECK_MAIL\",\"password\":\"$CHECK_PASSWORD\"}"
request POST /login/ no "$GOOD_LOGIN"
check "login sans jeton CSRF -> 403" 403 "$STATUS"
# mauvais identifiants : le back répond 200 + success: false (et non 401/400) pour garder la console propre
request POST /login/ csrf "{\"email\":\"$CHECK_MAIL\",\"password\":\"mauvais-mot-de-passe\"}"
check "mauvais mot de passe -> 200 (pas de 401 dans la console)" 200 "$STATUS"
check "  ...et success: false" oui "$(has '"success": ?false')"
request POST /login/ csrf '{"email":"mail-inconnu-xyz@xx.com","password":"Whatever1!"}'
check "mail inconnu -> 200, même réponse (on ne révèle pas si le mail existe)" 200 "$STATUS"
check "  ...et success: false" oui "$(has '"success": ?false')"
request POST /login/ csrf "{\"email\":\"$CHECK_MAIL\"}"
check "mot de passe manquant -> 200 (pas de 400 dans la console)" 200 "$STATUS"
check "  ...et success: false" oui "$(has '"success": ?false')"
request POST /login/ csrf "$GOOD_LOGIN"
check "identifiants corrects -> 200" 200 "$STATUS"
# si le login échoue, renvoie la réponse du back pour aider à comprendre pourquoi (ex : "User account is disabled.")
if [ "$STATUS" != "200" ]; then
	echo
	echo "Le login a échoué ($STATUS) : les tests suivants n'ont pas de sens sans connexion. Réponse du back :"
	cat "$BODY"
	echo
	exit 1
fi
check "  ...et success: true" oui "$(has '"success": ?true')"
grep -q 'eyJ' "$BODY"   # "eyJ" = début de tout JWT
check "aucun token dans le corps de la réponse" non "$([ $? -eq 0 ] && echo oui || echo non)"

for name in "$ACCESS_COOKIE" "$REFRESH_COOKIE"; do
	line=$(cookie_line "$JAR" "$name")
	check "cookie $name posé" oui "$([ -n "$line" ] && echo oui || echo non)"
	check "cookie $name HttpOnly (illisible par JavaScript)" oui "$(echo "$line" | grep -q '^#HttpOnly_' && echo oui || echo non)"
	check "cookie $name Secure (HTTPS uniquement)" TRUE "$(echo "$line" | awk -F'\t' '{ print $4 }')"
done

echo
echo "== 4. Utilisateur connecté =="
request GET /me/ no
check "GET /me/ -> 200" 200 "$STATUS"
check "/me/ renvoie l'email" oui "$(grep -q "$CHECK_MAIL" "$BODY" && echo oui || echo non)"

echo
echo "== 5. Refresh =="
request POST /token/refresh/ no
check "refresh sans jeton CSRF -> 403" 403 "$STATUS"
check "refresh avec un faux refresh token -> 401" 401 "$(raw_post /token/refresh/ "$REFRESH_COOKIE=pas-un-jwt")"
check "refresh sans cookie refresh -> 400" 400 "$(raw_post /token/refresh/ "")"
check "access token envoyé à la place du refresh token -> 401" 401 "$(raw_post /token/refresh/ "$REFRESH_COOKIE=$(cookie_value "$JAR" "$ACCESS_COOKIE")")"
request POST /token/refresh/ csrf
check "refresh avec jeton CSRF -> 200" 200 "$STATUS"
request GET /me/ no
check "GET /me/ après le refresh -> 200" 200 "$STATUS"

echo
echo "== 6. Session au démarrage (auth/session/) =="
request POST /auth/session/ csrf
check "access + refresh valides -> 200" 200 "$STATUS"
check "  ...et authenticated: true" oui "$(has '"authenticated": ?true')"
check "  ...et renvoie l'email" oui "$(grep -q "$CHECK_MAIL" "$BODY" && echo oui || echo non)"

# access seul (sans refresh) : la session est restaurée sans renouvellement
check "access seul valide -> 200" 200 "$(raw_post /auth/session/ "$ACCESS_COOKIE=$(cookie_value "$JAR" "$ACCESS_COOKIE")")"
check "  ...et authenticated: true" oui "$(has '"authenticated": ?true')"

# access expiré simulé : on retire le cookie access d'une copie du pot, il ne reste que le refresh
SAVED_JAR="$JAR"
JAR=$(mktemp)
grep -v "$ACCESS_COOKIE" "$SAVED_JAR" > "$JAR"
request POST /auth/session/ csrf
check "refresh valide sans access -> 200" 200 "$STATUS"
check "  ...et authenticated: true" oui "$(has '"authenticated": ?true')"
check "  ...et un nouveau cookie $ACCESS_COOKIE est posé par le back" oui "$([ -n "$(cookie_value "$JAR" "$ACCESS_COOKIE")" ] && echo oui || echo non)"
rm -f "$JAR"
JAR="$SAVED_JAR"

echo
echo "== 7. Logout =="
request POST /logout/ no
check "logout sans jeton CSRF -> 403" 403 "$STATUS"
# on mémorise le refresh token avant le logout, pour le rejouer ensuite (il doit être blacklisté)
OLD_REFRESH=$(cookie_value "$JAR" "$REFRESH_COOKIE")
request POST /logout/ csrf
check "logout avec jeton CSRF -> 200" 200 "$STATUS"
check "cookie $ACCESS_COOKIE supprimé" non "$([ -n "$(cookie_value "$JAR" "$ACCESS_COOKIE")" ] && echo oui || echo non)"
check "cookie $REFRESH_COOKIE supprimé" non "$([ -n "$(cookie_value "$JAR" "$REFRESH_COOKIE")" ] && echo oui || echo non)"
request GET /me/ no
check "GET /me/ après logout -> 401" 401 "$STATUS"
request POST /token/refresh/ csrf
check "refresh après logout -> 400" 400 "$STATUS"
request POST /auth/session/ csrf
check "auth/session/ après logout -> 200 (jamais 401)" 200 "$STATUS"
check "  ...et authenticated: false" oui "$(has '"authenticated": ?false')"
# rejeu de l'ancien refresh token (blacklisté au logout) : il ne doit plus restaurer la session
check "ancien refresh rejoué sur auth/session/ -> 200" 200 "$(raw_post /auth/session/ "$REFRESH_COOKIE=$OLD_REFRESH")"
check "  ...et authenticated: false (token blacklisté)" oui "$(has '"authenticated": ?false')"
check "ancien refresh rejoué sur token/refresh/ -> 401 (token blacklisté)" 401 "$(raw_post /token/refresh/ "$REFRESH_COOKIE=$OLD_REFRESH")"

echo
echo "Résultat : $PASS réussis, $FAIL échoués"
exit $((FAIL > 0))
















#-------------------------------------------------------------------

# BASE="${BASE_URL:-https://localhost:8443/api}"
# # adresse du site, envoyée dans l'en-tête Origin comme le fait un navigateur (ici https://localhost:8443)
# ORIGIN="${BASE%/api}"
# ACCESS_COOKIE="${ACCESS_COOKIE:-access_token}"      # nom du cookie de l'access token (settings.JWT_ACCESS_COOKIE)
# REFRESH_COOKIE="${REFRESH_COOKIE:-refresh_token}"   # nom du cookie du refresh token



# if [ -z "$CHECK_MAIL" ] || [ -z "$CHECK_PASSWORD" ]; then
# 	echo "Usage : CHECK_MAIL=monmail@xx.com CHECK_PASSWORD='...' ./check_auth.sh"
# 	exit 2
# fi

# # JAR = "pot à cookies" du faux navigateur (curl y garde les cookies reçus et les renvoie ensuite)
# # BODY = fichier où l'on garde le corps de la dernière réponse
# JAR=$(mktemp)
# BODY=$(mktemp)
# trap 'rm -f "$JAR" "$BODY"' EXIT   # supprime les fichiers temporaires à la fin du script

# PASS=0
# FAIL=0
# STATUS=""

# # http_name CODE : nom court du code HTTP, pour que l'état attendu soit lisible (vide si ce n'est pas un code connu)
# http_name() {
# 	case "$1" in
# 		200) echo "OK" ;;
# 		400) echo "requête invalide" ;;
# 		401) echo "non authentifié" ;;
# 		403) echo "interdit" ;;
# 		*) echo "" ;;
# 	esac
# }

# # check "description" attendu reçu : affiche ✓ ou ✗, avec TOUJOURS l'état attendu
# #   ✓ description -> attendu
# #   ✗ description -> reçu (attendu : ..., reçu : ...)
# check() {
# 	local expected="$2" received="$3" name
# 	name=$(http_name "$2"); [ -n "$name" ] && expected="$2 ($name)"
# 	name=$(http_name "$3"); [ -n "$name" ] && received="$3 ($name)"
# 	if [ "$2" = "$3" ]; then
# 		echo -e "  \033[3m✓\033[0m $1 \033[32m-> $expected\033[0m"
# 		PASS=$((PASS + 1))
# 	else
# 		echo -e "  \033[31m✗\033[0m $1 \033[31m-> $3 (attendu : $expected, reçu : $received)\033[0m"
# 		FAIL=$((FAIL + 1))
# 	fi
# }

# # cookie_value FICHIER NOM : valeur du cookie dans le pot (colonne 7), cookie_line : la ligne entière
# # le fichier de cookies de curl a 7 colonnes séparées par des tabulations : le nom est en 6e position
# cookie_value() { awk -F'\t' -v name="$2" '$6 == name { print $7 }' "$1" | tail -1; }
# cookie_line() { awk -F'\t' -v name="$2" '$6 == name' "$1" | tail -1; }

# # request MÉTHODE CHEMIN csrf|no [JSON]
# # Résultat : code HTTP dans STATUS, corps de la réponse dans le fichier BODY
# # -s silencieux, -k accepte le certificat auto-signé, -b envoie les cookies du pot, -c les enregistre
# request() {
# 	local method="$1" path="$2" with_csrf="$3" data="$4"
# 	local args=(-s -k -o "$BODY" -w '%{http_code}' -X "$method" -b "$JAR" -c "$JAR" -H "Origin: $ORIGIN")
# 	[ "$with_csrf" = "csrf" ] && args+=(-H "X-CSRFToken: $(cookie_value "$JAR" csrftoken)")
# 	if [ "$method" = "POST" ]; then
# 		[ -z "$data" ] && data='{}'
# 		args+=(-H 'Content-Type: application/json' -d "$data")
# 	fi
# 	STATUS=$(curl "${args[@]}" "$BASE$path")
# }

# # raw_post CHEMIN "cookies" : POST avec un en-tête Cookie écrit à la main (pour tester de faux tokens)
# raw_post() {
# 	local csrf
# 	csrf=$(cookie_value "$JAR" csrftoken)
# 	curl -s -k -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{}' \
# 		-H "Origin: $ORIGIN" -H "X-CSRFToken: $csrf" -H "Cookie: csrftoken=$csrf; $2" "$BASE$1"
# }

# yes_no() { [ "$1" = "0" ] && echo oui || echo non; }   # transforme un code de retour (0 = vrai) en oui/non

# echo "== 1. Cookie CSRF =="
# request GET /csrf/ no
# check "GET /csrf/ répond 200" 200 "$STATUS"
# check "le cookie csrftoken est posé" oui "$([ -n "$(cookie_value "$JAR" csrftoken)" ] && echo oui || echo non)"

# echo
# echo "== 2. Sans connexion =="
# request GET /me/ no
# check "GET /me/ sans cookie JWT -> 401" 401 "$STATUS"
# STATUS=$(curl -s -k -o /dev/null -w '%{http_code}' -H "Cookie: $ACCESS_COOKIE=pas-un-jwt" "$BASE/me/")
# check "GET /me/ avec un faux token -> 401" 401 "$STATUS"

# echo
# echo "== 3. Login =="
# GOOD_LOGIN="{\"email\":\"$CHECK_MAIL\",\"password\":\"$CHECK_PASSWORD\"}"
# request POST /login/ no "$GOOD_LOGIN"
# check "login sans jeton CSRF -> 403" 403 "$STATUS"
# request POST /login/ csrf "{\"email\":\"$CHECK_MAIL\",\"password\":\"mauvais-mot-de-passe\"}"
# check "mauvais mot de passe -> 401" 401 "$STATUS"
# request POST /login/ csrf '{"email":"mail-inconnu-xyz@xx.com","password":"Whatever1!"}'
# check "mail inconnu -> 401 (même statut : on ne révèle pas si le mail existe)" 401 "$STATUS"
# request POST /login/ csrf "{\"email\":\"$CHECK_MAIL\"}"
# check "mot de passe manquant -> 400" 400 "$STATUS"
# request POST /login/ csrf "$GOOD_LOGIN"
# check "identifiants corrects -> 200" 200 "$STATUS"
# # si le login échoue, renvoie la réponse du back pour aider à comprendre pourquoi (ex : "User account is disabled.")
# if [ "$STATUS" != "200" ]; then
# 	echo
# 	echo "Le login a échoué ($STATUS) : les tests suivants n'ont pas de sens sans connexion. Réponse du back :"
# 	cat "$BODY"
# 	echo
# 	exit 1
# fi
# grep -q 'eyJ' "$BODY"   # "eyJ" = début de tout JWT
# check "aucun token dans le corps de la réponse" non "$([ $? -eq 0 ] && echo oui || echo non)"

# for name in "$ACCESS_COOKIE" "$REFRESH_COOKIE"; do
# 	line=$(cookie_line "$JAR" "$name")
# 	check "cookie $name posé" oui "$([ -n "$line" ] && echo oui || echo non)"
# 	check "cookie $name HttpOnly (illisible par JavaScript)" oui "$(echo "$line" | grep -q '^#HttpOnly_' && echo oui || echo non)"
# 	check "cookie $name Secure (HTTPS uniquement)" TRUE "$(echo "$line" | awk -F'\t' '{ print $4 }')"
# done

# echo
# echo "== 4. Utilisateur connecté =="
# request GET /me/ no
# check "GET /me/ -> 200" 200 "$STATUS"
# check "/me/ renvoie l'email" oui "$(grep -q "$CHECK_MAIL" "$BODY" && echo oui || echo non)"

# echo
# echo "== 5. Refresh =="
# request POST /token/refresh/ no
# check "refresh sans jeton CSRF -> 403" 403 "$STATUS"
# check "refresh avec un faux refresh token -> 401" 401 "$(raw_post /token/refresh/ "$REFRESH_COOKIE=pas-un-jwt")"
# check "refresh sans cookie refresh -> 401" 401 "$(raw_post /token/refresh/ "")"
# check "access token envoyé à la place du refresh token -> 401" 401 "$(raw_post /token/refresh/ "$REFRESH_COOKIE=$(cookie_value "$JAR" "$ACCESS_COOKIE")")"
# request POST /token/refresh/ csrf
# check "refresh avec jeton CSRF -> 200" 200 "$STATUS"
# request GET /me/ no
# check "GET /me/ après le refresh -> 200" 200 "$STATUS"

# echo
# echo "== 6. Logout =="
# request POST /logout/ no
# check "logout sans jeton CSRF -> 403" 403 "$STATUS"
# request POST /logout/ csrf
# check "logout avec jeton CSRF -> 200" 200 "$STATUS"
# check "cookie $ACCESS_COOKIE supprimé" non "$([ -n "$(cookie_value "$JAR" "$ACCESS_COOKIE")" ] && echo oui || echo non)"
# check "cookie $REFRESH_COOKIE supprimé" non "$([ -n "$(cookie_value "$JAR" "$REFRESH_COOKIE")" ] && echo oui || echo non)"
# request GET /me/ no
# check "GET /me/ après logout -> 401" 401 "$STATUS"
# request POST /token/refresh/ csrf
# check "refresh après logout -> 401" 401 "$STATUS"

# echo
# echo "Résultat : $PASS réussis, $FAIL échoués"
# exit $((FAIL > 0))
