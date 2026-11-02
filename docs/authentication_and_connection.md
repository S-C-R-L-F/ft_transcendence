# Authentification — contrat API backend / frontend

> **Projet :** ft_transcendence · Django REST Framework + SimpleJWT · Vue 3 / Vite / Pinia  
> **Périmètre :** inscription, connexion par **email + mot de passe**, renouvellement JWT, déconnexion et protection CSRF.  
> **Environnement de développement :** `https://localhost:8443` via Nginx.  
> **État :** endpoints d'authentification implémentés et testés (87 tests Django réussis ; script HTTP de bout en bout validé). Endpoint « profil / utilisateur courant » à documenter après son implémentation.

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

Le frontend **appelle l'API par des URL relatives `/api/...` sur la même origine HTTPS**, plutôt que de contacter directement le conteneur Django (`web:8000`) ou `http://localhost:8000`.

### Identité utilisateur et authentification

- **Inscription :** `username`, `email`, `password` et `password_confirm`.
- **Connexion :** **`email` + `password` exclusivement**. Un `username` ne remplace jamais l'email lors de la connexion.
- **`username` :** pseudonyme public, utilisé pour l'affichage, le chat et les jeux ; il reste obligatoire à l'inscription.
- **`email` :** identifiant d'authentification Django (`USERNAME_FIELD = "email"`). Le projet normalise les emails en minuscules à la création et à la connexion.
- **Mot de passe :** validation via les validateurs Django lors de l'inscription, puis hachage salé via `set_password()` ; jamais stocké ni retourné en clair.
- **Modèle :** `AUTH_USER_MODEL = "core.User"` et manager utilisateur personnalisé.

Le serializer de connexion hérite de SimpleJWT. La vérification initiale des identifiants est distincte de l'authentification des requêtes suivantes, effectuée via `CookieJWTAuthentication`.

### JWT et cookies

Le backend utilise deux **JWT (JSON Web Tokens)** :

- **Access token :** transmis automatiquement par le navigateur dans le cookie `access_token` sur les routes compatibles. Durée actuellement attendue : **5 minutes**, sauf changement de configuration.
- **Refresh token :** transmis dans le cookie `refresh_token` lors de `POST /api/token/refresh/`. Durée actuellement attendue : **1 jour**, sauf changement de configuration.

Les cookies JWT sont configurés avec `HttpOnly`, `Secure`, `SameSite=Lax` et `Path=/api/` dans l'environnement décrit. Les valeurs effectives dépendent de `settings.py`.

- **Ne pas** placer les JWT dans `localStorage`, `sessionStorage` ou Pinia.
- **Ne pas** lire `access_token` ou `refresh_token` en JavaScript : `HttpOnly` empêche cet accès.
- **Ne pas** ajouter `Authorization: Bearer ...` : le mécanisme d'authentification du projet lit le JWT dans le cookie.
- Utiliser `credentials: 'same-origin'` pour les appels depuis le frontend servi sur la même origine (également valeur par défaut de `fetch`).
- Utiliser HTTPS : les cookies `Secure` exigent un contexte sécurisé.

> **Limite de la déconnexion :** la blacklist invalide le refresh token et le backend demande la suppression des cookies JWT. Un access token préalablement copié peut rester valide jusqu'à son expiration : la blacklist SimpleJWT ne révoque pas les access tokens standards.

## 2. CSRF : pourquoi et comment

**CSRF** signifie *Cross-Site Request Forgery*. Les cookies étant envoyés automatiquement, une action sensible doit être protégée contre les requêtes non autorisées provenant d'autres sites.

### Initialiser le cookie CSRF

Avant le premier login ou une autre action nécessitant le CSRF :

```http
GET /api/csrf/
```

Cette route renvoie `200 OK`, un cookie `csrftoken` (lisible depuis JavaScript si `CSRF_COOKIE_HTTPONLY=False`) et :

```json
{"detail": "CSRF cookie initialisé."}
```

**`csrftoken` n'est pas un JWT.**

Pour les requêtes sensibles protégées contre le CSRF (`POST`, `PUT`, `PATCH`, `DELETE`), envoyer :

```http
X-CSRFToken: <valeur du cookie csrftoken>
```

Django compare le token fourni avec le secret CSRF et, pour les requêtes HTTPS concernées, contrôle aussi `Origin` ou `Referer`. **Ne pas construire manuellement un en-tête `Origin` depuis Vue** : c'est le navigateur qui le gère. Avec `curl`, il est parfois nécessaire d'ajouter explicitement `Origin`.

**Dans l'implémentation actuelle :** le wrapper CSRF protège `POST /api/login/`, `POST /api/token/refresh/` et `POST /api/logout/`. `CookieJWTAuthentication` applique également la vérification CSRF aux opérations non sûres qu'il authentifie. `POST /api/register/` est actuellement une route publique sans ce wrapper explicite ; cela ne constitue **pas** une règle générale autorisant à omettre le CSRF sur toutes les routes publiques.

## 3. Routes disponibles

Toutes les routes sont relatives à `https://localhost:8443`.

| Méthode | Route | JWT requis ? | `X-CSRFToken` requis ? | Fonction |
|---|---|---|---|---|
| `GET` | `/api/csrf/` | Non | Non | Initialise le cookie CSRF |
| `POST` | `/api/register/` | Non | Non, actuellement | Crée un compte utilisateur |
| `POST` | `/api/login/` | Non | **Oui** | Vérifie **email + password** ; pose les deux cookies JWT |
| `POST` | `/api/token/refresh/` | Non (cookie refresh requis) | **Oui** | Renouvelle l'access token |
| `POST` | `/api/logout/` | Non | **Oui** | Blackliste le refresh valide ; supprime les cookies JWT |

La protection des autres endpoints dépend des permissions DRF configurées : vérifier les permissions globales et les éventuelles dérogations propres à chaque vue. Les routes authentifiées utilisent `CookieJWTAuthentication` lorsqu'il est configuré.

### 3.1 Inscription — `POST /api/register/`

Corps `application/json` :

```json
{
  "username": "Toto",
  "email": "toto@example.com",
  "password": "ExamplePassword123!",
  "password_confirm": "ExamplePassword123!"
}
```

- **Succès :** `201 Created`, informations publiques de l'utilisateur (notamment `username` et `email`, et `id` selon la réponse de la vue) ; **jamais** le mot de passe ni sa confirmation.
- **Validation :** `400 Bad Request`, avec des erreurs par champ (`username`, `email`, `password`, `password_confirm`).
- **Username :** unique sans distinction de casse : `Toto`, `toto` et `TOTO` sont considérés comme équivalents. La casse saisie est conservée pour l'affichage.
- **Email :** unique sans distinction de casse dans la logique de validation de l'application ; normalisé en minuscules lors de la création. `Toto@Example.COM` devient `toto@example.com`.
- **Mot de passe :** validé selon les règles Django du projet et haché avant enregistrement.
- **Pas de connexion automatique :** après inscription, l'utilisateur se connecte avec **son email et son mot de passe**.

> **Attention base de données :** le validateur `email__iexact` protège la logique applicative, mais ne suffit pas, à lui seul, à garantir l'unicité lors de créations concurrentes. L'unicité réelle dépend aussi de la collation et des contraintes MariaDB. Vérifier la base et les anciens comptes lors d'une migration vers ce comportement.

### 3.2 Initialisation CSRF — `GET /api/csrf/`

Réponse attendue : `200 OK` ; cookie `csrftoken` et :

```json
{"detail": "CSRF cookie initialisé."}
```

### 3.3 Connexion — `POST /api/login/`

En-têtes :

```http
Content-Type: application/json
X-CSRFToken: <csrftoken>
```

**Corps JSON :**

```json
{
  "email": "toto@example.com",
  "password": "ExamplePassword123!"
}
```

**Ne plus envoyer `username` comme identifiant de connexion.** Le champ `username` reste réservé au pseudonyme de l'utilisateur et aux cas qui en ont besoin, comme l'inscription.

- **Succès :** `200 OK` ; le backend définit `access_token` et `refresh_token` avec `Set-Cookie`.
- **Réponse JSON :** `{"detail":"Connexion réussie."}` ; aucun JWT dans le corps.
- **Email :** la connexion accepte les variations de casse, grâce à la normalisation du serializer de login et à celle des emails enregistrés.
- **Identifiants incorrects, email inconnu ou compte non autorisé :** `401 Unauthorized`.
- **Email ou password manquant :** `400 Bad Request` avec l'erreur associée au champ.
- **CSRF absent, invalide ou origine refusée :** `403 Forbidden`.

Un JSON contenant seulement `username` et `password` est rejeté : le champ obligatoire `email` est manquant.

### 3.4 Renouvellement — `POST /api/token/refresh/`

- Envoyer automatiquement le cookie `refresh_token` avec `credentials: 'same-origin'` et transmettre `X-CSRFToken`.
- **Aucun corps JSON nécessaire** et ne pas envoyer le refresh token depuis JavaScript.
- **Succès :** `200 OK`, nouveau cookie `access_token` et `{"detail":"Token renouvelé."}`.
- **Refresh manquant :** `400 Bad Request`.
- **Refresh invalide, expiré ou blacklisté :** `401 Unauthorized`.
- La rotation est actuellement désactivée (`ROTATE_REFRESH_TOKENS=False`) : cette route renouvelle l'access, pas le refresh.

### 3.5 Déconnexion — `POST /api/logout/`

- Envoyer les cookies existants automatiquement et `X-CSRFToken` ; **aucun body nécessaire**.
- **Succès :** `200 OK` ; blacklist du refresh encore valide et expiration des cookies `access_token` et `refresh_token` (même chemin `/api/`).
- Aucun access token valide n'est requis : la déconnexion reste possible si l'access est expiré.
- Déconnexion **idempotente** : un logout répété, ou sans refresh, renvoie aussi `200` si le CSRF est correct.
- **CSRF absent/invalide :** `403 Forbidden`.
- En cas d'erreur d'écriture en base lors de la blacklist, le backend ne doit pas confirmer faussement la révocation (`500` possible).

## 4. Modèle standard de requête frontend

### Initialiser le CSRF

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
  const part = document.cookie
    .split('; ')
    .find((item) => item.startsWith('csrftoken='));

  return part ? decodeURIComponent(part.slice('csrftoken='.length)) : null;
}
```

`csrftoken` est accessible à JavaScript dans la configuration décrite, **contrairement aux JWT HttpOnly**.

### Helper `apiFetch` (TypeScript / Vue)

À placer, par exemple, dans `frontend/src/services/api.ts` :

```ts
type ApiOptions = RequestInit & { json?: unknown };

export async function initCsrf(): Promise<void> {
  const response = await fetch('/api/csrf/', {
    credentials: 'same-origin',
  });

  if (!response.ok) {
    throw new Error(`CSRF init failed: HTTP ${response.status}`);
  }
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

Ce helper centralise le JSON, les cookies et le CSRF. Il **ne lit et ne stocke aucun JWT**. Il ajoute également le CSRF sur l'inscription bien que le wrapper ne l'exige pas actuellement ; cela reste acceptable après initialisation du cookie CSRF.

### Exemples d'utilisation Vue / Pinia

```ts
await initCsrf();

// Inscription : username reste un pseudonyme public
const register = await apiFetch('/api/register/', {
  method: 'POST',
  json: {
    username: 'Toto',
    email: 'toto@example.com',
    password: 'ExamplePassword123!',
    password_confirm: 'ExamplePassword123!',
  },
});

// Connexion : email et password exclusivement
const login = await apiFetch('/api/login/', {
  method: 'POST',
  json: {
    email: 'toto@example.com',
    password: 'ExamplePassword123!',
  },
});
if (!login.ok) throw new Error(`Login failed: HTTP ${login.status}`);

// Refresh : aucun body, le refresh est envoyé via cookie
const refresh = await apiFetch('/api/token/refresh/', { method: 'POST' });

// Logout : aucun body
const logout = await apiFetch('/api/logout/', { method: 'POST' });
```

Pinia conserve **l'état de l'interface**, par exemple `isAuthenticated`, les données publiques de l'utilisateur et les indicateurs de chargement. Il **ne doit jamais stocker les JWT**. Après un rechargement, un booléen Pinia ne prouve pas l'authentification : utiliser ultérieurement un endpoint protégé « utilisateur courant » et, si besoin, tenter un renouvellement du token.

### Gestion des erreurs

```ts
const response = await apiFetch('/api/token/refresh/', { method: 'POST' });

if (response.status === 401 || response.status === 400) {
  // Session non renouvelable : repasser l'interface à l'état déconnecté.
} else if (response.status === 403) {
  // CSRF refusé : vérifier token, origine et cookies.
} else if (!response.ok) {
  // Autre erreur : message approprié.
}
```

Ne pas lancer de boucles infinies de refresh. Ne jamais loguer les mots de passe ou les JWT.

## 5. Mémo HTTP : en-têtes, cookies et corps

Exemple d'une connexion :

```http
POST /api/login/ HTTP/1.1
Host: localhost:8443
Content-Type: application/json
X-CSRFToken: <valeur de csrftoken>
Cookie: csrftoken=<...>

{"email":"toto@example.com","password":"ExamplePassword123!"}
```

- **Méthode / URL :** action demandée au backend.
- **Headers :** métadonnées (`Content-Type`, `X-CSRFToken`, `Cookie`, etc.).
- **Body :** données JSON pour register/login ; aucun body requis pour refresh/logout.
- **Réponse :** statut HTTP, JSON éventuel et `Set-Cookie` pour créer ou supprimer les cookies.

Dans le navigateur, **ne jamais fabriquer soi-même l'en-tête `Cookie`** : il est géré par le navigateur selon l'origine, le chemin et `credentials`.

## 6. Tests backend et `curl`

### Tests Django

Les tests existants couvrent notamment l'inscription, la connexion, le renouvellement et la déconnexion. Les tests de connexion utilisent désormais **`email` plutôt que `username`**, et vérifient le refus d'un login sans email, les erreurs d'identifiants, les cookies et le CSRF.

Depuis `app/` :

```bash
make test
```

Dernier résultat communiqué : **87 tests, tous réussis**.

### Test HTTP automatisé de bout en bout

Depuis la racine du dépôt :

```bash
./scripts/test_auth_cookies.sh
```

Le script demande **Email** et **Password** d'un compte de développement existant. Son JSON de connexion utilise :

```json
{"email":"toto@example.com","password":"ExamplePassword123!"}
```

Il teste via Nginx : initialisation du CSRF, connexion, présence des deux cookies JWT, refus du refresh sans CSRF, refresh valide, logout, suppression des cookies, refus d'un refresh blacklisté (`401`) et second logout. **Les huit étapes ont été validées** dans l'environnement de développement.

Un `401` à la connexion peut simplement signaler un mauvais mot de passe, un email inconnu ou un compte inactif. Vérifier en particulier les comptes de développement créés avant le passage de `username` à `email`, sans exposer leurs mots de passe.

### Options `curl` utilisées

| Option | Signification |
|---|---|
| `-k` / `--insecure` | Ignore le certificat autosigné, **uniquement en local** |
| `-s` / `--silent` | Masque la progression et, seul, les erreurs |
| `-S` / `--show-error` | Réaffiche les erreurs si `-s` est actif |
| `-H` / `--header` | Ajoute un en-tête HTTP |
| `-d` / `--data` | Envoie le corps de la requête ; sélectionne généralement POST |
| `-X POST` | Fixe explicitement la méthode POST |
| `-b` / `--cookie` | Fournit des cookies via un fichier ou une chaîne |
| `-c` / `--cookie-jar` | Enregistre les cookies reçus |
| `-o` / `--output` | Écrit le corps dans un fichier |
| `-w` / `--write-out` | Affiche notamment `%{http_code}` |
| `-i` / `--include` | Affiche les headers ; **attention aux JWT dans `Set-Cookie`** |

### Exemple : CSRF puis logout

Cet exemple suppose une session déjà présente dans un fichier cookies ; pour le parcours complet, utiliser le script automatisé.

```bash
BASE_URL='https://localhost:8443'
COOKIE_JAR='./cookies-dev.txt'

# 1. Initialiser ou récupérer CSRF.
curl -ksS -b "$COOKIE_JAR" -c "$COOKIE_JAR" "$BASE_URL/api/csrf/"

# 2. Extraire le jeton CSRF.
CSRF_TOKEN=$(awk '$6 == "csrftoken" {print $7}' "$COOKIE_JAR")

# 3. Envoyer le logout avec cookies et CSRF.
curl -ksS -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
  -H "Origin: $BASE_URL" \
  -H "X-CSRFToken: $CSRF_TOKEN" \
  -X POST "$BASE_URL/api/logout/"

rm -f "$COOKIE_JAR"
```

> **Sécurité :** ne jamais committer ou partager un cookie jar contenant des JWT. Utiliser un fichier temporaire et le nettoyer. L'option `-k` n'est adaptée qu'aux certificats de développement autosignés.

## 7. Erreurs fréquentes et dépannage

| Symptôme | Causes possibles | Première vérification |
|---|---|---|
| `400` au login | `email` ou `password` absent ; ancien payload `username` | Vérifier le JSON : **`email` + `password`** |
| `401` au login | Email inconnu, mauvais mot de passe, compte inactif | Vérifier le compte existant, l'email et le mot de passe |
| `403` au login/refresh/logout | CSRF absent/invalide, `Origin` ou `Referer` refusé | `GET /api/csrf/`, cookie `csrftoken`, header `X-CSRFToken`, HTTPS |
| `400` à l'inscription | Champ invalide, doublon, confirmation incorrecte | Lire les erreurs JSON par champ |
| `400` au refresh | Cookie `refresh_token` absent | Vérifier l'envoi des cookies et le chemin `/api/` |
| `401` au refresh | Refresh expiré, invalide ou blacklisté | Reconnexion nécessaire |
| `401` sur une route privée | Access absent, expiré ou invalide | Tenter une fois le refresh, puis retenter la route |
| Cookies JWT absents | Mauvaise origine, HTTP, `credentials`, `Path` | DevTools : Network et Application → Cookies |
| `curl` fonctionne, Vue échoue | URL ou origine frontend incorrecte | Appeler `/api/...` depuis `https://localhost:8443` |
| `curl` renvoie `403` avec CSRF | `Origin` / `Referer` absent en HTTPS | Ajouter `-H "Origin: https://localhost:8443"` **uniquement dans curl** |
| Tests Django OK, script HTTP KO | Base de test différente de la base de développement | Vérifier les identifiants et les anciens comptes en base de développement |

## 8. Checklist frontend

- [ ] Appeler l'API via des URL relatives `/api/...` derrière Nginx.
- [ ] Utiliser `credentials: 'same-origin'`.
- [ ] Initialiser le cookie CSRF avec `GET /api/csrf/` avant login et opérations protégées.
- [ ] Envoyer `X-CSRFToken` pour les opérations qui le nécessitent.
- [ ] Envoyer du JSON avec `Content-Type: application/json`.
- [ ] **Inscription :** envoyer `username`, `email`, `password`, `password_confirm`.
- [ ] **Connexion :** afficher un champ **email** et envoyer **`email` + `password`**, jamais `username` à sa place.
- [ ] Conserver `username` comme pseudonyme visible, sans l'utiliser pour la connexion.
- [ ] Ne jamais lire, stocker ou envoyer explicitement les JWT depuis JavaScript/Pinia.
- [ ] Après login, mettre à jour l'état de l'interface sans lire les JWT.
- [ ] Gérer l'expiration de l'access token et éviter les boucles de refresh.
- [ ] Après logout, vider l'état utilisateur Pinia et rediriger vers l'écran attendu.
- [ ] Lors de l'ajout de la route profil, s'en servir pour restaurer l'utilisateur après rechargement.

## 9. Références techniques

- [Django 5.2 — Personnaliser le modèle utilisateur](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/)
- [Django 5.2 — Mots de passe](https://docs.djangoproject.com/en/5.2/topics/auth/passwords/)
- [Django 5.2 — CSRF](https://docs.djangoproject.com/en/5.2/ref/csrf/)
- [Django 5.2 — Cookies `set_cookie` / `delete_cookie`](https://docs.djangoproject.com/en/5.2/ref/request-response/)
- [Django REST Framework — Authentication](https://www.django-rest-framework.org/api-guide/authentication/)
- [SimpleJWT — Getting started](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/getting_started.html)
- [SimpleJWT — Settings](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html)
- [SimpleJWT — Blacklist app](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/blacklist_app.html)
- [MDN — `fetch()` et `credentials`](https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials)
- [curl — Manuel](https://curl.se/docs/manpage.html)

---
