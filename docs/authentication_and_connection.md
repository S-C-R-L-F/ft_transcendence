# Authentification — contrat API backend / frontend


## 1. Tableau récapitulatif

| Méthode et route | Cas | HTTP | Corps JSON / effet |
|---|---|---:|---|
| `GET /api/csrf/` | Initialisation | `200` | `{"detail":"CSRF cookie initialisé."}` + cookie `csrftoken` |
| `POST /api/register/` | Inscription acceptée | `201` | `success: true`, `detail`, `id`, `username`, `email` |
| `POST /api/register/` | Validation refusée (doublon, saisie invalide, etc.) | `202` | `success: false`, `detail`, `errors` (par champ) |
| `POST /api/login/` | Identifiants corrects | `200` | `success: true`, `detail` + cookies JWT |
| `POST /api/login/` | Identifiants incorrects / compte non autorisé | `202` | `success: false`, `detail` générique |
| `POST /api/login/` | Champs manquants ou vides | `202` | `success: false`, `detail`, `errors` (par champ) |
| `POST /api/login/` | CSRF absent/invalide | `403` | Requête refusée avant authentification |
| `POST /api/auth/session/` | Session valide ou restaurable | `200` | `authenticated: true`, `user` ; peut reposer l'access cookie |
| `POST /api/auth/session/` | Aucune session restaurable | `200` | `{"authenticated":false,"user":null}` |
| `POST /api/auth/session/` | CSRF absent/invalide | `403` | Requête refusée |
| `POST /api/token/refresh/` | Refresh valide | `200` | `{"detail":"Token renouvelé."}` + nouvel access cookie |
| `POST /api/token/refresh/` | Refresh absent | `400` | `{"detail":"Refresh token manquant."}` |
| `POST /api/token/refresh/` | Refresh invalide/expiré/blacklisté | `401` | Erreur de token |
| `POST /api/logout/` | Déconnexion, même répétée ou sans refresh valide | `200` | `{"detail":"Déconnexion réussie"}` ; suppression des cookies JWT |
| `POST /api/token/refresh/` ou `/api/logout/` | CSRF absent/invalide | `403` | Requête refusée |
| `GET /api/register/` ou `/api/login/` | Méthode non autorisée | `405` | Réponse standard DRF |

**Convention spécifique au projet :** `202 Accepted` signifie ici *refus fonctionnel d'un formulaire*, transmis avec `success: false`. Ce n'est **pas** le sens habituel de `202` en HTTP (requête acceptée pour traitement). Les codes de sécurité (`403`), de token (`400/401` sur refresh) et les erreurs techniques (`5xx`) ne sont **pas** convertis en `202`.

## 2. Formats Registration / Login

### Inscription — `POST /api/register/`

Requête :

```json
{
  "username": "Toto123",
  "email": "toto@example.com",
  "password": "ExamplePassword123!",
  "password_confirm": "ExamplePassword123!"
}
```

Succès (`201`) :

```json
{
  "success": true,
  "detail": "Inscription réussie.",
  "id": 42,
  "username": "Toto123",
  "email": "toto@example.com"
}
```

Refus (`202`), exemple d'email déjà utilisé :

```json
{
  "success": false,
  "detail": "Les données d'inscription sont invalides.",
  "errors": {
    "email": ["Cette adresse email est déjà utilisée."]
  }
}
```

Règles principales : pseudo alphanumérique de **6 à 15 caractères**, unicité du pseudo et de l'email **sans tenir compte de la casse**, confirmation et validation Django du mot de passe. L'email est normalisé en minuscules. Une inscription **ne connecte pas** automatiquement l'utilisateur. `errors` peut contenir plusieurs champs, mais ne garantit pas toutes les erreurs possibles simultanément (validation individuelle puis globale du serializer).

### Connexion — `POST /api/login/`

Requête : `{"email":"toto@example.com","password":"ExamplePassword123!"}`. L'identifiant est **l'email**, jamais le username. La casse de l'email est normalisée.

Succès (`200`) :

```json
{"success":true,"detail":"Connexion réussie."}
```

Identifiants refusés (`202`) :

```json
{"success":false,"detail":"Email ou mot de passe incorrect."}
```

Champs manquants (`202`), exemple de structure :

```json
{
  "success": false,
  "detail": "Les données de connexion sont invalides.",
  "errors": {
    "email": ["Ce champ est obligatoire."],
    "password": ["Ce champ est obligatoire."]
  }
}
```

Les libellés d'erreur des champs dépendent des traductions DRF ; **les clés JSON et les statuts constituent le contrat**. L'email inexistant et le mauvais mot de passe donnent le **même message générique**, afin de ne pas divulguer l'existence d'un compte. Les critères de complexité appliqués à l'inscription ne sont pas rejoués au login.

## 3. Règles côté frontend

- **Ne pas utiliser `response.ok` comme preuve de réussite métier pour register/login :** `202` est aussi un statut `2xx`, donc `response.ok === true`. Lire le JSON puis tester `data.success === true` ou `false` ; gérer séparément les erreurs techniques / réponses inattendues.
- Pour un refus de registration, afficher les erreurs de `data.errors.username`, `.email`, `.password` ou `.password_confirm`. Pour le login, utiliser `data.detail` ou `data.errors` selon la réponse.
- Un `401` sur une route **protégée** peut déclencher une tentative de refresh ; **ne pas** appliquer automatiquement ce mécanisme au login. Ne pas boucler sur les refresh.
- Au démarrage de l'application, appeler `POST /api/auth/session/` (avec CSRF) pour restaurer l'état Pinia ; `authenticated` est le champ de référence sur cette route, **pas** `success`.

Exemple simplifié (avec un helper `apiFetch` qui retourne une `Response`) :

```ts
const response = await apiFetch('/api/login/', {
  method: 'POST',
  json: { email, password },
});
const data = await response.json();

if (response.status === 200 && data.success === true) {
  // Connexion réussie : mettre à jour l'état UI.
} else if (response.status === 202 && data.success === false) {
  // Refus fonctionnel : afficher data.detail / data.errors.
} else {
  // CSRF, erreur technique ou réponse inattendue.
}
```

## 4. Cookies JWT et CSRF

| Cookie | Rôle | Durée | Configuration |
|---|---|---|---|
| `csrftoken` | Protection CSRF, lisible par JS | Selon Django | Initialisé par `GET /api/csrf/` |
| `access_token` | Authentification des routes protégées | **5 min** | `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/` |
| `refresh_token` | Renouvellement de l'access token | **1 jour** | `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/` |

Les JWT ne sont **jamais** retournés dans le JSON ni lus ni stockés dans Pinia, `localStorage` ou `sessionStorage`. Utiliser des URL relatives `/api/...`, HTTPS et `credentials: 'same-origin'`. Pour les requêtes protégées contre le CSRF, initialiser d'abord `GET /api/csrf/`, puis fournir l'en-tête `X-CSRFToken` avec la valeur du cookie `csrftoken` ; laisser le navigateur gérer l'en-tête `Origin`.

**CSRF actuellement imposé :** `POST /api/login/`, `/api/token/refresh/`, `/api/logout/` et `/api/auth/session/`. L'inscription est publique, sans wrapper CSRF explicite actuellement ; les routes privées non sûres sont également soumises au contrôle CSRF via l'authentification du projet.

La déconnexion blackliste le refresh valide et demande l'expiration des cookies. Un access token copié précédemment peut toutefois rester valide jusqu'à sa propre expiration. Rotation des refresh tokens désactivée.

## 5. Validation et tests

- **Django :** `make test` depuis `app/` — dernier résultat communiqué : **263/263 tests réussis** (16 novembre 2026).
- **HTTP via Nginx :** `scripts/test_auth_cookies.sh` depuis la racine — scénario validé : CSRF `200`, mauvais mot de passe `202` et `success:false`, connexion `200` et `success:true`, cookies JWT, refresh sans CSRF `403`, refresh valide `200`, logout `200`, suppression des cookies, ancien refresh blacklisté `401`, second logout `200`.
- Les réponses `403` (CSRF), `405` (méthode non autorisée) et les éventuelles erreurs serveur restent des **erreurs HTTP réelles**. Le choix de `202` ne garantit pas une console navigateur sans aucune erreur.

**Hors périmètre de cette version :** contrat détaillé de modification de profil/avatar et autres endpoints métier. Les documenter séparément à partir de leurs vues et tests.
