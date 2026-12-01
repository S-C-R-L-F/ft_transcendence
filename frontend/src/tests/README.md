# PLAYWRIGHT 
## test mis en test.fixme pour ne pas les lancer
## besoin de modif setting.py avec access 1min et refresh 2min
login_acces_expire.spec.ts
login_refresh_expire.spec.ts
## besoin de voir si adapté a friend list de ferdinand
publicProfil.spec.ts

---
# Index
**1. test Vitest
2. test check_auth.sh
3. test Playwright
4. explication diverse**

!! POUR LES TEST PLAYWRIGHT ETEINDRE LES CONTAINERS INUTILES(chez moi plante car pas assez de ram)
```
podman stop grafana prometheus exporter-nginx exporter-podman vault vault-init
```
---
# 1 : Vitest 
### = Simule les reponse du back et verifie que le code reagit correctement

### cf aprés pour l'installation et les script

### Étape 3 : Lancer les tests
**à partir du dossier** `frontend` celui qui contien package.json

#### 1. Lancer tous les tests d'un coup (avec les details des tests)
```
	npm run test:all
```
Appelle Node.js lit et exécute le fichier run_tests_Front.mjs
	- le script de run_tests_Front.mjs parcourt l'arborescence et liste tous les fichiers .spec.ts.
	- le script .mjs demande à Vitest de lancer un test sur un fichier .spec.ts précis, puis passe au suivant.
si erreur critique (Unhandled Error)
Pour identifier précisément ce qui fait planter le fichier, vous pouvez l'isoler en exécutant Vitest uniquement sur ce fichier avec l'option de débogage ou en mode synchrone (thread pool unique) :
```
	npx vitest run src/router/nomfichier --pool=threads
```
#### 2. Lancer tous les tests d'un coup (sans détail)
```
	npx vitest run 	
```
Appelle Vitest qui cherche et exécute vos tests de manière autonome
- vitest cherchera dans tous les sous dossiers
- et pour l'alias @/ du fichier de test, le fichier de configuration de Vite (vite.config.ts) définit que @/ pointe vers src/ se trouve à la racine du projet (frontend/)

#### 3. Lancer 1 test specifique (avec les details du test)
```
	npx vitest run NomDuFichier.spec.ts
```
Appelle Vitest qui cherche et exécute le test demandé(nomDuFichier.spec.ts) de manière autonome

### Étape 1 : installer et configurer
depuis le dossier du front :
```
// install vitest , mais deja installé
npm install -D vitest
```
Ouvrir package.json et ajouter dans scripts
```
"test": "vitest run"
```
Installez jsdom en tant que dépendance de développement dans votre projet :
pour simuler un navigateur (ce qui est indispensable pour tester un routeur Vue, des composants graphiques ou des éléments liés au DOM)
```
npm install -D jsdom
```

### Étape 2 : Creer les test *.spec.ts
authentificationState.spec.ts :
checkRegex.spec.ts
extractBackendMessage.spec.ts
getCookie.spec.ts
getCookieInfoFromBack.spec.ts
guard.spec.ts
handleLogOut.spec.ts
sendAuthRequestToBack.spec.ts
sendLogInToBack.spec.ts
sendLogOutToBack.spec.ts :
(supprimé sendRefreshTokenToBack.spec.ts)
**TEST qui lance tous les *.spec.ts du projet**
run_tests_Front.mjs


Certain ont besoin d’un environnement de navigateur simulé :
```
npm install -D jsdom
```

---

# 2. check_auth.sh
script shell (basé sur requêtes curl) qu'on lances directement depuis le terminal
	- Test rapido la tuyauterie HTTP de mon API sans ouvrir de navigateur
	- Vérifie par ex que si on fais une requête avec ou sans token (ou cookie de session), le serveur répond correctement (200 OK si authentifié, 401 Unauthorized si non authentifié). C'est ultra rapide pour valider les règles de sécurité du back-end
	-test les retour du back sans lien avec le code du front
### Étape 1 : 
Mettre check_auth.sh à la racine (là où est le Makefile)
### Étape 2 :
si manque les autorisations du fichier
`chmod +x check_auth.sh`
### Étape 3 : Lancer le test
se mettre  a la racine, avec de vrais identifiant

`CHECK_MAIL='monmail' CHECK_PASSWORD='MonMotDePasse1!' ./check_auth.sh`

`CHECK_MAIL='hello@yahoo.fr' CHECK_PASSWORD='aaaaaaA0&' ./check_auth.sh`

---

# 3. Playwright
outil de test end-to-end (E2E) qui pilote un vrai navigateur (Chromium, Firefox, etc.) de manière automatisée
	- Simuler un vrai utilisateur sur ton site web
	- Automatise les actions : cliquer sur le bouton de connexion, remplir le formulaire, vérifier que la redirection fonctionne, et s'assurer que l'interface graphique (UI) réagit bien quand l'utilisateur est connecté (par exemple, que les liens de navigation vers le Tchat ou le Tic Tac Toe s'affichent correctement)
Les deux se complètent.
### Étape 1 : installer et configurer (sous Fedora)
Installer les dépendances globales
```
	npm install
```
Installer l’outil de test (dépendance de dev)
```
	npm install -D @playwright/test
```
Télécharger le navigateur que Playwright pilote
```
	npx playwright install chromium
```
il y a des Beware car n'est pas prevu pour fedora

## Étape 2 : Creer le code
Ensuite, dans la fenêtre de la VM (pas en SSH), avec le site lancé
```
	npx playwright codegen --ignore-https-errors https://localhost:8443
```
Deux fenêtres s’ouvrent (un navigateur et l’inspecteur Playwright)
faire les chemins et copier le code dans un fichier test
## Étape 3 : Lancer le test
**Depuis le dossier frontend**
lancer tous les test 
```
	npx playwright test
```
Lancer 1 test
```
	cd frontend
npx playwright test src/tests/Playwright/register.spec.ts
```
option avec navigateur
```
 --ui
```
**Depuis la racine du projet**
```
	npm --prefix frontend exec playwright test
```
## Étape 4 : si erreur sur le test
Pour connaître précisément l’instruction bloquée, lance :
```
npx playwright test src/tests/Playwright/register.spec.ts --trace on
```

Puis ouvre la trace :
```
npx playwright show-trace test-results/register-test/trace.zip
```

Tu peux aussi voir le test dans le navigateur :
```
npx playwright test src/tests/Playwright/register.spec.ts --debug
```

Le rapport HTML est également utile :
```
npx playwright show-report
```

## Étape 5 : si ralentissement test
**Tester avec l'option --ui**
```
npx playwright test --ui src/tests/Playwright/register.spec.ts
```

**0 supprimer les containeur inutile**
```
podman stop grafana prometheus exporter-nginx exporter-podman vault vault-init
```
**1. Verifier si processus fantome playwright avec info**
```
ps aux | grep -i playwright
```
si oui kill procesuus
```
pkill -f playwright
```
pour check le navigateur chromium ou autre de playwright
```
ps aux | grep -i chromium
```
**2. Verifier présence d'artefacts des tests locaux**
```
du -sh test-results/ playwright-report/ 2>/dev/null || echo "Dossiers absents ou vides"
```
Nettoyer les artefacts de tests
```
rm -rf test-results/ playwright-report/
```

**3.  Verifier le cache global de Playwright**
1.3Go == normal
```
du -sh ~/.cache/ms-playwright 2>/dev/null
```
Nettoyer le cache + réitérer l'installation propre des navigateurs
```
npx playwright install --force
```
**4. Verifier le cache npm / node_modules**
vérifier l'espace pris par les modules locaux du projet
```
du -sh node_modules
```
vérifier le cache global de npm
```
npm cache verify
```
Nettoyer le cache npm / node_modules
```
npm cache clean --force
```
# 4. Explication diverse

**@vitest-environment jsdom**
simule un navigateur web léger en mémoire
necessite `npm install -D jsdom`

**@cible: src/services/site/getCookie.ts**
balise personnalisée pour le script general de test

Les **mocks** sont des fausses versions d'éléments utilisés par le code

**fetchMock** simule les appels réseau