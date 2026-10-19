après connexion le navigateur possède 2 cookies :
- access token : permet de s'authentifier auprès de django
- refresh token permet de récupérer un nouvel access token

quand l'utilisateur se déconnecte, le refresh token doit être ajouté à la blacklist de simpleJWT, pour en bloquer la réutilisation
côté navigateur on doit supprimer ses 2 cookies jwt.
on renvoie une réponse http qui confirme la déconnexion
et on refuse les tentatives de renouvellement avec l'ancien refresh token.

route : POST /api/logout


simpleJWT a une blacklist pour les refresh tokens mais pas pour les access tokens std : si qqn avait récupéré un ancien access token, il fonctionne jusqu'à expiration

l'action de déconnexion supprime l'access token du navigateur, mais pas la révocation immédiate des access tokens.

donc dans notre cas, par soucis de simplicité : access token de courte durée -> évite un mécanisme supplémentaire pour révoquer access tokens 

UM03 Déconnexion back 
- T1 : config blacklist
-> ajouter token blacklist à installed apps
-> appliquer les migrations
-> checker les tables crées et la configuration jwt

t2 : endpoint api/logout
-> cookielogoutview
-> lire le refresh token depuis le cookie
-> blacklist le refresh token valide
-> suppr les cookies access et refresh
-> return un réponse http appropriée

T3 : tests django
-> déco valide
-> suppression des 2 cookies
-> présence du refresh token dans blacklist
-> refresh révoqué est bien refusé
-> autres tests ? erreurs, csrf, appels répétés
-> global

t5 : intégration
-> probablement script bash avec curl
-> tester login -> refresh -> logout par nginx
-> vérifier les set-cookies de suppr
-> ancien refresh token ne fonctionne plus
-> checks génériques et PR ?



questions :

user se connecte, il reste inactif, son access token expire, il clique sur déconnexion.

si la vue exige un acces token valide, on peut retourner une 401 avant d'éxécuter le bloc déconnexion

donc si POST /api/logout est accessible sans auth jwt obligatoire on peut éviter ce cas et on a juste la verif csrf et le blacklist du refresh token


idem : si navigateur a clean le cache et n'a plus les cookies, déconnexion doit retourner 200

=> api plus simple pour le frontend


refresh valide : blacklist, supp cookie, 200 http
refresh absent ou déjà blacklisté : supp ookies, 200
refresh invalide ou expiré : suppr cookies et 200
csrf absent ou invalide : 403, client pas déconnécté
erreur bdd pour la blacklist : 500 (et logs ?)

