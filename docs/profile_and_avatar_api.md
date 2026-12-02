# Profil et avatars — contrat API backend / frontend

## 1. Tableau récapitulatif

| Méthode | Route | Cas | HTTP | Réponse |
|---|---|---|---|---|
| `GET` | `/api/me/` | Profil personnel | `200` | `success: true`, `user` |
| `PATCH` | `/api/me/` | Modification réussie | `200` | `success: true`, `detail`, `user` |
| `PATCH` | `/api/me/` | Validation refusée | `202` | `success: false`, `detail`, `errors` par champ |
| `PUT` | `/api/me/avatar/` | Upload/remplacement réussi | `200` | `success: true`, `detail`, `avatar` (URL relative) |
| `PUT` | `/api/me/avatar/` | Fichier absent ou invalide | `202` | `success: false`, `detail`, `errors.avatar` |
| `DELETE` | `/api/me/avatar/` | Suppression, même répétée | `200` | `success: true`, `detail` |
| `GET` | `/api/profile/{id}/avatar/` | Avatar existant et accessible | `200` | Fichier image servi par Nginx, **pas du JSON** |
| `GET` | `/api/profile/{id}/avatar/` | Avatar absent, fichier manquant ou chemin refusé | `404` | Pas d'image |
| `GET` | `/api/profile/{id}/` | Profil public accessible | `200` | `id`, `username`, `avatar`, `date_joined` |

**Sécurité :** les routes de ce tableau exigent une authentification par cookie JWT (`401` si elle manque). Les opérations `PATCH`, `PUT` et `DELETE` sont protégées contre le CSRF (`403` si la vérification échoue). Les refus de méthode (`405`) et les véritables erreurs serveur ne sont pas convertis en `202`.

> **Convention du projet :** `202 + success: false` désigne ici un refus de validation métier. Ce n'est pas la signification standard de `202 Accepted` dans HTTP ; le frontend doit donc impérativement vérifier `success`, et pas seulement `response.ok`.

## 2. Profil personnel — `/api/me/`

### GET : données enveloppées sous `user`

```json
{
  "success": true,
  "user": {
    "id": 1,
    "username": "TestUser",
    "avatar": null,
    "date_joined": "2026-11-16T10:00:00Z",
    "email": "test@example.com"
  }
}
```

`avatar` vaut `null` lorsque l'utilisateur n'a pas d'avatar ; sinon, il contient une URL relative de consultation.

### PATCH : modifier `username` et/ou `email`

```http
PATCH /api/me/
Content-Type: application/json
X-CSRFToken: <csrftoken>
```

```json
{
    "username": "Nouveau123", 
    "email": "NOUVEAU@example.com",
    "current_password": "Password123!"
}
```

**Succès — `200`** (les données mises à jour sont sous `user`) :

```json
{
  "success": true,
  "detail": "Profil mis à jour.",
  "user": {
    "id": 1,
    "username": "Nouveau123",
    "avatar": null,
    "date_joined": "2026-11-16T10:00:00Z",
    "email": "nouveau@example.com"
  }
}
```

**Validation refusée — `202`** :

```json
{
  "success": false,
  "detail": "Les données du profil sont invalides.",
  "errors": {
    "username": ["Ce nom d'utilisateur est déjà utilisé."]
  }
}
```

Les champs de `errors` dépendent de la validation échouée. Le PATCH est partiel : on peut modifier uniquement `username`, uniquement `email`, ou les deux en même temps. Dans tous les cas le champ current_password est obligatoire.

Mot de passe incorrect - 202 :
```json
{
  "success": false,
  "detail": "Les données du profil sont invalides.",
  "errors": {
    "current_password": ["Le mot de passe actuel est incorrect."]
  }
}
```
Si le mot de passe est absent, le message retourné est "Le mot de passe actuel est obligatoire.".


**Règles de validation :**

- `username` : **6 à 15 caractères**, lettres ASCII et chiffres uniquement ; unique sans tenir compte de la casse, mais casse saisie conservée pour l'affichage.
- `email` : format email valide ; unique sans tenir compte de la casse ; normalisé en minuscules avant enregistrement.
- `current_password` : obligatoire pour toute modification du username ou de l'email. Doit correspondre au mot de passe actuel de l'utilisateur, sans suppression des espaces.
- Le compte en cours est exclu des contrôles de doublon : conserver ses valeurs ou changer uniquement la casse de son pseudo est autorisé.
- En cas d'échec de validation, aucune modification du profil n'est effectuée.
- `current_password` sert uniquement à la validation : il n'est ni enregistré en base ni retourné dans la réponse.
- Les champs sensibles (`password`, `is_staff`, `is_superuser`) ne font pas partie du serializer de modification et ne sont pas modifiables par cet endpoint.


## 3. Avatar — `/api/me/avatar/`

### PUT : téléverser ou remplacer

Requête **`multipart/form-data`** avec le champ fichier `avatar` ; ne pas envoyer du JSON ni fixer manuellement la frontière `Content-Type` depuis le navigateur.

```ts
const form = new FormData();
form.append('avatar', file);

const response = await fetch('/api/me/avatar/', {
  method: 'PUT',
  credentials: 'same-origin',
  headers: { 'X-CSRFToken': csrfToken },
  body: form,
});
const data = await response.json();
if (!response.ok || data.success !== true) {
  // Afficher les erreurs métier ou techniques selon le cas.
}
```

**Succès — `200` :**

```json
{
  "success": true,
  "detail": "Avatar mis à jour.",
  "avatar": "/api/profile/1/avatar/"
}
```

**Fichier absent ou invalide — `202` :**

```json
{
  "success": false,
  "detail": "Le fichier avatar est invalide.",
  "errors": { "avatar": ["Message de validation du fichier."] }
}
```

Les images acceptées par le traitement de l'upload sont PNG, JPEG et WebP, selon les contraintes supplémentaires définies dans `AvatarUploadSerializer`. Le fichier est enregistré sous un nom unique ; l'ancien avatar est supprimé après réussite de l'enregistrement du nouveau. En cas de validation refusée, l'ancien avatar est conservé.

### DELETE : supprimer l'avatar

```http
DELETE /api/me/avatar/
X-CSRFToken: <csrftoken>
```

**Réponse — `200`**, y compris si aucun avatar n'existe déjà :

```json
{"success": true, "detail": "Avatar supprimé."}
```

### GET : afficher l'image

Utiliser l'URL `avatar` renvoyée par le profil ou l'upload. L'endpoint de lecture renvoie des **octets d'image**, pas une réponse JSON. L'accès est protégé et servi par Nginx via `X-Accel-Redirect`. Un avatar absent renvoie `404`.

## 4. Intégration frontend

- Utiliser des URLs relatives `/api/...`, HTTPS et `credentials: 'same-origin'`. Les cookies JWT sont `HttpOnly` : ne pas les lire ni les stocker dans Pinia.
- Initialiser le CSRF avec `GET /api/csrf/`, puis ajouter `X-CSRFToken` aux requêtes de modification ; le navigateur gère les cookies et l'en-tête `Origin`.
- Pour `PATCH` et `PUT`, **ne pas déduire le succès de `response.ok`** : un refus métier `202` est aussi considéré comme `ok` par `fetch`.
- Pour **GET et PATCH** sur `/api/me/`, lire `data.user.username`, `data.user.email`, etc. **et non** `data.username`. Le profil public `GET /api/profile/{id}/` conserve ses champs à la racine.
- Après un upload réussi : utiliser `data.avatar` pour l'URL de l'image ; après un DELETE, mettre à jour l'état d'affichage de l'avatar.
- Les `401` (authentification), `403` (CSRF), `404` (ressource absente) et `5xx` (erreur technique) gardent leur propre traitement.
- Pour toute modification du username ou de l'email via `PATCH /api/me/`, transmettre le mot de passe actuel dans `current_password`. En cas de refus, consulter notamment `data.errors.current_password`. Ne pas conserver le mot de passe dans Pinia ni dans le stockage local du navigateur.

## 5. Vérifications

```bash
# Depuis app/ : tests backend complets
make test
