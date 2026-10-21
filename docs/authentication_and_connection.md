# Authentification — contrat API backend / frontend

> **Projet :** ft_transcendence · Django REST Framework + SimpleJWT · Vue 3 / Vite / Pinia  
> **Scope :** inscription, connexion, renouvellement JWT, déconnexion et protection CSRF.  
> **Environnement de développement :** `https://localhost:8443` via Nginx.  
> **État :** endpoints d'authentification implémentés et testés ; endpoint « profil / utilisateur courant » à documenter après sa création.

## 1. Architecture et fonctionnement

```text
Navigateur (Vue / Pinia)
  │
  │ HTTPS https://localhost:8443
  ▼
Nginx (reverse proxy + WAF)
  ├── /api/*  → Django / DRF
  └── /*      → Vue / Vite
```

Le frontend **doit appeler l'API via `/api/...` sur la même origine HTTPS**, plutôt que contacter directement le conteneur Django (`web:8000`) ou utiliser `http://localhost:8000`.

Le backend utilise deux **JWT (JSON Web Tokens)** :

- **Access token :** envoyé automatiquement par le navigateur dans le cookie `access_token` pour accéder aux routes protégées. Durée actuellement configurée par SimpleJWT : **5 minutes**, sauf modification de la configuration.
- **Refresh token :** envoyé automatiquement dans le cookie `refresh_token` pour demander un nouvel access token. Durée actuellement configurée : **1 jour**, sauf modification de la configuration.

Les JWT sont stockés dans des cookies `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/`. En conséquence :

- **Ne pas** placer les JWT dans `localStorage`, `sessionStorage` ou un store Pinia.
- **Ne pas** essayer de lire `access_token` ou `refresh_token` en JavaScript : `HttpOnly` interdit cet accès.
- **Ne pas** ajouter `Authorization: Bearer ...` : l'authentification DRF du projet lit les JWT dans les **cookies**.
- Utiliser `credentials: 'same-origin'` pour les requêtes depuis l'application servie sur la même origine. Cela autorise l'envoi/la prise en compte des cookies ; c'est aussi la valeur par défaut de `fetch`, mais la préciser rend le contrat explicite.
- Utiliser HTTPS : les cookies `Secure` ne sont pas prévus pour fonctionner via HTTP non sécurisé.

> **Limite de la déconnexion :** le refresh token est blacklisté côté Django et les deux cookies JWT sont supprimés côté navigateur. Un access token déjà copié hors du navigateur peut encore être utilisable jusqu'à son expiration : la blacklist SimpleJWT ne révoque pas les access tokens standards.

## 2. CSRF : pourquoi et comment

**CSRF** signifie *Cross-Site Request Forgery*. Comme les cookies d'authentification sont envoyés automatiquement par le navigateur, Django doit distinguer une requête légitime d'une action déclenchée depuis un site tiers.

### Initialiser le cookie CSRF

Avant une première action sensible (notamment **login**), appeler :

```http
GET /api/csrf/
```

La réponse crée le cookie **`csrftoken`**, qui est volontairement accessible depuis JavaScript (`CSRF_COOKIE_HTTPONLY=False`). **Ce n'est pas un JWT.**

Pour les requêtes **POST / PUT / PATCH / DELETE protégées contre le CSRF**, envoyer :

```http
X-CSRFToken: <valeur du cookie csrftoken>
```

Django compare le token fourni avec le cookie et vérifie aussi l'origine des requêtes HTTPS. Le navigateur transmet normalement `Origin`/`Referer` selon le contexte ; **ne pas fabriquer manuellement un en-tête `Origin` dans le code frontend**. Avec `curl`, en revanche, il est utile de transmettre explicitement `Origin`, car il n'est pas envoyé automatiquement.

**Dans l'état actuel du projet**, le CSRF est exigé sur `POST /api/login/`, `POST /api/token/refresh/`, `POST /api/logout/`, et sur les opérations non sûres des endpoints authentifiés par `CookieJWTAuthentication`. La route d'inscription est une vue publique DRF et **n'a pas actuellement ce wrapper CSRF explicite** : ne pas en déduire que toute nouvelle route publique en est dispensée.

## 3. Routes disponibles

Toutes les URL sont relatives à `https://localhost:8443`.

| Méthode | Route | Auth JWT requise ? | `X-CSRFToken` requis ? | Fonction |
|---|---|---|---|---|
| `GET` | `/api/csrf/` | Non | Non | Initialise le cookie CSRF |
| `POST` | `/api/register/` | Non | Non, actuellement | Crée un compte utilisateur |
| `POST` | `/api/login/` | Non | **Oui** | Vérifie les identifiants ; pose les deux cookies JWT |
| `POST` | `/api/token/refresh/` | Non (refresh cookie requis) | **Oui** | Renouvelle l'access token |
| `POST` | `/api/logout/` | Non | **Oui** | Blackliste le refresh valide ; supprime les cookies JWT |

**Toutes les autres vues DRF sont protégées par défaut**, sauf dérogation explicite via leurs permissions. Une nouvelle route nécessitant l'authentification exploite automatiquement le cookie `access_token` grâce à `CookieJWTAuthentication`.

### 3.1 Inscription — `POST /api/register/`

Corps `application/json` :

```json
{
  "username": "toto",
  "email": "toto@example.com",
  "password": "ExamplePassword123!",
  "password_confirm": "ExamplePassword123!"
}
```

- **Succès :** `201 Created`, avec des informations publiques de l'utilisateur (`id`, `username`, `email`) ; **jamais le mot de passe**.
- **Erreurs de validation :** `400 Bad Request` avec des erreurs par champ (`username`, `email`, `password`, `password_confirm` selon le cas).
- Les `username` et `email` sont uniques. Pour le username, l'unicité est insensible à la casse : Toto, toto et TOTO sont considérés comme identiques. La casse d'origine est néanmoins conservée pour l'affichage.
- **L'inscription ne connecte pas automatiquement l'utilisateur** : appeler ensuite le login.

### 3.2 Initialisation CSRF — `GET /api/csrf/`

Réponse attendue : `200 OK`, création de `csrftoken` et message JSON :

```json
{"detail": "CSRF cookie initialisé."}
```

### 3.3 Connexion — `POST /api/login/`

En-têtes :

```http
Content-Type: application/json
X-CSRFToken: <csrftoken>
```

Corps :

```json
{
  "username": "toto",
  "password": "ExamplePassword123!"
}
```

- **Succès :** `200 OK` ; le backend définit les cookies HttpOnly `access_token` et `refresh_token` via `Set-Cookie`.
- Le **corps JSON ne contient aucun JWT**. Exemple de réponse : `{"detail":"Connexion réussie."}`.
- Identifiants incorrects : généralement `401 Unauthorized`.
- CSRF absent/invalide ou origine refusée : `403 Forbidden`.

### 3.4 Renouvellement — `POST /api/token/refresh/`

- Envoyer le cookie `refresh_token` **automatiquement**, avec `credentials` ; ne pas envoyer sa valeur en JSON.
- Envoyer aussi `X-CSRFToken`.
- **Aucun corps JSON nécessaire.**
- **Succès :** `200 OK`, nouveau cookie `access_token` et message `{"detail":"Token renouvelé."}`.
- Refresh manquant : `400 Bad Request` dans l'implémentation actuelle.
- Refresh invalide, expiré ou blacklisté : `401 Unauthorized`.
- La rotation des refresh tokens est actuellement **désactivée** (`ROTATE_REFRESH_TOKENS=False`) : cette route renouvelle l'access, pas le refresh.

### 3.5 Déconnexion — `POST /api/logout/`

- Envoyer les cookies existants automatiquement et l'en-tête `X-CSRFToken`.
- **Aucun corps JSON nécessaire.**
- **Succès :** `200 OK` ; le backend blackliste le refresh token encore valide et renvoie des `Set-Cookie` pour expirer `access_token` et `refresh_token` (même `Path=/api/`).
- Cette route **ne requiert pas un access token valide** : elle reste utilisable si l'access est expiré.
- Elle est **idempotente** : un logout répété ou sans refresh token retourne également `200` lorsque le CSRF est valide.
- CSRF absent/invalide : `403 Forbidden` ; la déconnexion n'est pas exécutée.
- Si l'enregistrement de la blacklist échoue en base, le serveur ne doit pas confirmer faussement la révocation (`500` possible).

## 4. Modèle standard de requête frontend

### `fetch` : requête GET

```ts
const response = await fetch('/api/csrf/', {
  method: 'GET',
  credentials: 'same-origin',
});

if (!response.ok) throw new Error(`HTTP ${response.status}`);
```

### Lire le cookie CSRF (et lui uniquement)

```ts
function getCsrfToken(): string | null {
  const match = document.cookie
    .split('; ')
    .find((part) => part.startsWith('csrftoken='));

  return match ? decodeURIComponent(match.slice('csrftoken='.length)) : null;
}
```

> `csrftoken` est lisible en JavaScript, contrairement aux JWT HttpOnly. Cette fonction suppose que la requête se fait depuis l'origine HTTPS qui a reçu le cookie CSRF.

### Petit helper `apiFetch` (TypeScript / Vue)

À placer par exemple dans `frontend/src/services/api.ts` :

```ts
type ApiOptions = RequestInit & { json?: unknown };

export async function initCsrf(): Promise<void> {
  const response = await fetch('/api/csrf/', {
    credentials: 'same-origin',
  });
  if (!response.ok) throw new Error(`CSRF init failed: HTTP ${response.status}`);
}

function getCsrfToken(): string | null {
  const part = document.cookie
    .split('; ')
    .find((item) => item.startsWith('csrftoken='));
  return part ? decodeURIComponent(part.slice('csrftoken='.length)) : null;
}

export async function apiFetch(path: string, options: ApiOptions = {}): Promise<Response> {
  const { json, ...requestOptions } = options;
  const method = (requestOptions.method ?? 'GET').toUpperCase();
  const unsafe = !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method);
  const headers = new Headers(requestOptions.headers);

  if (json !== undefined) headers.set('Content-Type', 'application/json');

  if (unsafe) {
    const csrf = getCsrfToken();
    if (!csrf) throw new Error('Missing CSRF token: call initCsrf() first');
    headers.set('X-CSRFToken', csrf);
  }

  return fetch(path, {
    ...requestOptions,
    method,
    credentials: 'same-origin',
    headers,
    ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
  });
}
```

**Pourquoi ce helper ?** Il centralise la gestion des cookies, de l'en-tête CSRF et du JSON. Il n'ajoute aucun bearer token et n'a pas besoin de lire les JWT.

### Exemples d'utilisation côté Vue / Pinia

```ts
// Avant la première connexion ou action POST nécessitant le CSRF :
await initCsrf();

// Inscription (ici, le helper envoie aussi le CSRF, ce qui est acceptable).
const register = await apiFetch('/api/register/', {
  method: 'POST',
  json: {
    username: 'toto',
    email: 'toto@example.com',
    password: 'ExamplePassword123!',
    password_confirm: 'ExamplePassword123!',
  },
});

// Connexion
const login = await apiFetch('/api/login/', {
  method: 'POST',
  json: { username: 'toto', password: 'ExamplePassword123!' },
});
if (!login.ok) throw new Error(`Login failed: HTTP ${login.status}`);

// Refresh (pas de body : refresh_token est dans le cookie)
const refresh = await apiFetch('/api/token/refresh/', { method: 'POST' });

// Logout (pas de body)
const logout = await apiFetch('/api/logout/', { method: 'POST' });
```

**Pinia doit conserver l'état de l'interface**, par exemple `isAuthenticated`, le profil public récupéré auprès du backend (quand la route existera) et les états de chargement. **Il ne doit pas stocker les JWT.** Après un rechargement de page, un booléen Pinia seul n'est pas une preuve d'authentification : il faudra interroger un endpoint protégé (à venir avec le profil) et éventuellement renouveler l'access token si nécessaire.

### Gestion des réponses d'erreur

```ts
const response = await apiFetch('/api/token/refresh/', { method: 'POST' });
if (response.status === 401 || response.status === 400) {
  // Impossible de renouveler la session : revenir à l'état déconnecté.
} else if (response.status === 403) {
  // CSRF refusé : vérifier l'initialisation CSRF, l'origine et les cookies.
} else if (!response.ok) {
  // Autre erreur : afficher un message adapté.
}
```

Ne pas relancer indéfiniment un refresh en cas de `401`, et ne pas loguer les mots de passe ou les JWT.

## 5. Mémo HTTP : en-têtes, cookies et corps

Une requête HTTP peut être représentée ainsi :

```http
POST /api/login/ HTTP/1.1
Host: localhost:8443
Content-Type: application/json
X-CSRFToken: <valeur de csrftoken>
Cookie: csrftoken=<...>

{"username":"toto","password":"ExamplePassword123!"}
```

- **Méthode et URL :** action demandée au backend.
- **Headers :** métadonnées (`Content-Type`, `X-CSRFToken`, `Cookie`, etc.).
- **Body :** données de la requête (`JSON` pour register/login ; pas de body nécessaire pour refresh/logout).
- **Response :** code HTTP, éventuellement JSON, et `Set-Cookie` pour créer ou supprimer des cookies.

Dans un navigateur, **ne construisez pas vous-mêmes le header `Cookie`** : il est géré par le navigateur en fonction de l'origine, du `Path` et des options `credentials`.

## 6. Tester avec `curl`

### Test automatisé déjà disponible

Depuis la racine du dépôt :

```bash
./scripts/test_auth_cookies.sh
```

Le script teste, via Nginx : initialisation CSRF, login, cookies JWT, refresh avec/sans CSRF, logout, suppression des cookies, rejet de l'ancien refresh token (`401`) et logout répété. Il demande un **compte de développement existant**.

### Options `curl` utilisées

| Option | Signification |
|---|---|
| `-k` / `--insecure` | Ignore la vérification du certificat HTTPS autosigné **uniquement en local** |
| `-s` / `--silent` | Masque progression et erreurs par défaut |
| `-S` / `--show-error` | Réaffiche les erreurs même avec `-s` |
| `-H` / `--header` | Ajoute un en-tête HTTP |
| `-d` / `--data` | Envoie le corps de la requête ; implique généralement POST |
| `-X POST` | Sélectionne explicitement la méthode POST |
| `-b` / `--cookie` | Envoie des cookies depuis un fichier ou une chaîne |
| `-c` / `--cookie-jar` | Sauvegarde les cookies reçus dans un fichier |
| `-o` / `--output` | Écrit le corps de la réponse dans un fichier |
| `-w` / `--write-out` | Affiche des informations (ex. `%{http_code}`) |
| `-i` / `--include` | Affiche les en-têtes de réponse avec le corps ; **attention aux JWT dans `Set-Cookie`** |

### Exemple : initialiser CSRF puis logout

Cet exemple suppose une session déjà présente dans un fichier de cookies ; pour le parcours complet avec login, utiliser le script automatisé.

```bash
BASE_URL='https://localhost:8443'
COOKIE_JAR='./cookies-dev.txt'

# 1. Initialiser le cookie CSRF.
curl -ksS -b "$COOKIE_JAR" -c "$COOKIE_JAR" "$BASE_URL/api/csrf/"

# 2. Lire le csrftoken dans le cookie jar (outil de développement local).
CSRF_TOKEN=$(awk '$6 == "csrftoken" {print $7}' "$COOKIE_JAR")

# 3. Envoyer POST logout avec cookies, CSRF et origine HTTPS.
curl -ksS -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
  -H "Origin: $BASE_URL" \
  -H "X-CSRFToken: $CSRF_TOKEN" \
  -X POST "$BASE_URL/api/logout/"

rm -f "$COOKIE_JAR"
```

⚠️ Ne jamais committer ou partager un cookie jar : il peut contenir des secrets de session. Préférer les fichiers temporaires et leur suppression automatique (déjà prévus dans `test_auth_cookies.sh`). `-k` est réservé à l'environnement de développement.

## 7. Erreurs fréquentes et dépannage

| Symptôme | Causes courantes | Première vérification |
|---|---|---|
| `403` au login/refresh/logout | CSRF absent/invalide, `Origin`/`Referer` refusé | `GET /api/csrf/` effectué ? Cookie `csrftoken` présent ? `X-CSRFToken` correct ? HTTPS ? |
| `401` au login | Identifiants incorrects | Username et mot de passe ; vérifier que le compte existe |
| `400` à l'inscription | Champs invalides ou doublons | Lire les erreurs JSON par champ |
| `400` au refresh | Cookie `refresh_token` absent | Cookies envoyés ? Origine et chemin `/api/` corrects ? |
| `401` au refresh | Refresh expiré, invalide ou blacklisté | Reconnexion nécessaire |
| `401` sur une route privée | Access absent, expiré ou invalide | Essayer une seule fois le refresh, puis retenter ; sinon déconnecter l'UI |
| Cookies absents | HTTP au lieu d'HTTPS, mauvaise origine, option `credentials`, `Path` | DevTools → Network → `Set-Cookie`, onglet Application → Cookies |
| `curl` fonctionne mais pas Vue | Front appelé sur un autre port/origine | Passer par `https://localhost:8443/api/...` sur la même origine Nginx |
| `curl` renvoie `403` malgré `X-CSRFToken` | Aucun header `Origin`/`Referer` en HTTPS | Ajouter `-H "Origin: https://localhost:8443"` **pour curl seulement** |

## 8. Checklist frontend

- [ ] Appeler l'API via des URL relatives `/api/...` lorsque le site est servi derrière Nginx.
- [ ] Utiliser `credentials: 'same-origin'` dans les appels `fetch`.
- [ ] Initialiser le cookie CSRF avec `GET /api/csrf/` avant login et opérations POST protégées.
- [ ] Envoyer `X-CSRFToken` sur les requêtes qui modifient des données.
- [ ] Envoyer `Content-Type: application/json` pour les requêtes avec un body JSON.
- [ ] **Ne jamais** lire, stocker ou transmettre explicitement les cookies JWT dans JavaScript/Pinia.
- [ ] Après login, mettre à jour l'état de l'interface sans s'appuyer sur la lecture du JWT.
- [ ] Gérer l'expiration de l'access token avec un refresh et éviter les boucles de retry.
- [ ] Après logout réussi, vider l'état utilisateur côté Pinia et rediriger vers l'écran attendu.
- [ ] Lors de l'ajout de l'endpoint profil, s'en servir pour retrouver l'utilisateur connecté après rechargement de la page.

## 9. Références techniques

- [Django 5.2 — CSRF](https://docs.djangoproject.com/en/5.2/ref/csrf/)
- [Django 5.2 — Cookies (`set_cookie`, `delete_cookie`)](https://docs.djangoproject.com/en/5.2/ref/request-response/)
- [Django REST Framework — Authentication](https://www.django-rest-framework.org/api-guide/authentication/)
- [SimpleJWT — Getting started](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/getting_started.html)
- [SimpleJWT — Settings](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html)
- [SimpleJWT — Blacklist app](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/blacklist_app.html)
- [MDN — `fetch()` et `credentials`](https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials)
- [curl — Manuel](https://curl.se/docs/manpage.html)

---

**À compléter plus tard :** documentation des endpoints de profil et du chargement de l'utilisateur courant, lorsqu'ils seront implémentés côté backend.