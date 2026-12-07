# Profile and Avatars — Backend / Frontend API Contract

## 1. Summary Table

| Method | Endpoint | Scenario | HTTP | Response |
|---|---|---|---|---|
| `GET` | `/api/me/` | Personal profile | `200` | `success: true`, `user` |
| `PATCH` | `/api/me/` | Successful profile update | `200` | `success: true`, `detail`, `user` |
| `PATCH` | `/api/me/` | Validation failure | `202` | `success: false`, `detail`, field-specific `errors` |
| `PUT` | `/api/me/avatar/` | Successful upload or replacement | `200` | `success: true`, `detail`, `avatar` (relative URL) |
| `PUT` | `/api/me/avatar/` | Missing or invalid file | `202` | `success: false`, `detail`, `errors.avatar` |
| `DELETE` | `/api/me/avatar/` | Deletion, including repeated requests | `200` | `success: true`, `detail` |
| `GET` | `/api/profile/{id}/avatar/` | Existing and accessible avatar | `200` | Image file served by Nginx, **not JSON** |
| `GET` | `/api/profile/{id}/avatar/` | Missing avatar, missing file or rejected path | `404` | No image |
| `GET` | `/api/profile/{id}/` | Accessible public profile | `200` | `id`, `username`, `avatar`, `date_joined` |

**Security:** all endpoints listed in this table require JWT cookie authentication (`401` if authentication is missing). `PATCH`, `PUT` and `DELETE` operations are protected against CSRF (`403` if validation fails). Method restrictions (`405`) and actual server errors are not converted to `202`.

> **Project-specific convention:** `202 + success: false` indicates an application-level validation failure. This is not the standard HTTP meaning of `202 Accepted`. The frontend must therefore check `success`, rather than relying solely on `response.ok`.

## 2. Personal Profile — `/api/me/`

### GET: Data Wrapped in `user`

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

The `avatar` field is `null` when the user has no avatar.
Otherwise, it contains a relative URL for retrieving the image.

Avatar URLs include a `v` query parameter containing the image
filename for cache invalidation when the avatar is updated.

### PATCH: Update `username` and/or `email`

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

**Success — `200`** (updated data is returned under `user`):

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

**Validation failure — `202`:**

```json
{
  "success": false,
  "detail": "Les données du profil sont invalides.",
  "errors": {
    "username": ["Ce nom d'utilisateur est déjà utilisé."]
  }
}
```

The fields contained in `errors` depend on the validation rules that failed.

The PATCH operation is partial: users can update only their
`username`, only their `email`, or both simultaneously.

The `current_password` field is required whenever `username`
or `email` is provided.

**Incorrect password — `202`:**

```json
{
  "success": false,
  "detail": "Les données du profil sont invalides.",
  "errors": {
    "current_password": ["Le mot de passe actuel est incorrect."]
  }
}
```

If the password is missing, the returned message is
`"Le mot de passe actuel est obligatoire."`.

**Validation rules:**

- `username`: **6 to 15 characters**, ASCII letters and digits only; case-insensitive uniqueness, while preserving the original capitalization for display.
- `email`: valid email format; case-insensitive uniqueness; normalized to lowercase before saving.
- `current_password`: required for any username or email update. It must match the user's current password without trimming whitespace.
- The current user account is excluded from duplicate checks: keeping existing values or changing only the capitalization of the username is allowed.
- If validation fails, no profile changes are applied.
- `current_password` is used exclusively for validation: it is neither stored in the database nor returned in the response.
- Sensitive fields (`password`, `is_staff`, `is_superuser`) are not included in the update serializer and cannot be modified through this endpoint.

## 3. Avatar — `/api/me/avatar/`

### PUT: Upload or Replace

Send a **`multipart/form-data`** request containing the `avatar` file field.
Do not send JSON or manually set the `Content-Type` boundary
when making the request from the browser.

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
  // Display application-level or technical errors as appropriate.
}
```

**Success — `200`:**

```json
{
  "success": true,
  "detail": "Avatar mis à jour.",
  "avatar": "/api/profile/1/avatar/?v=550e8400e29b41d4a716446655440000.png"
}
```

**Missing or invalid file — `202`:**

Example response when the file exceeds the maximum allowed size:

```json
{
  "success": false,
  "detail": "Le fichier avatar est invalide.",
  "errors": {
    "avatar": ["L'image ne doit pas dépasser 2 Mo."]
  }
}
```

**Image validation rules:**

- Accepted formats: PNG, JPEG and WebP.
- Maximum file size: 2 MiB (2,097,152 bytes).
- Maximum dimensions: 2048 × 2048 pixels.
- Image format and dimensions are validated using Pillow.
- The file extension is determined from the actual image format.

**File management:**

- Each uploaded avatar is saved under a unique UUID-based filename.
- If validation fails, the previous avatar is preserved.
- The previous avatar is deleted only after the new avatar reference
  has been successfully saved in the database.
- If the database update fails, the backend restores the previous
  avatar reference in memory and attempts to remove the newly uploaded file.
- File deletion is restricted to safe relative paths within the
  `avatars/` directory.
- File cleanup failures are logged.

### DELETE: Remove the Avatar

```http
DELETE /api/me/avatar/
X-CSRFToken: <csrftoken>
```

**Response — `200`**, including when no avatar currently exists:

```json
{"success": true, "detail": "Avatar supprimé."}
```

The avatar reference is cleared in the database before the backend
attempts to delete the associated image file.

If file deletion fails, the error is logged and the avatar remains
removed from the user's profile.

### GET: Display the Image

Use the `avatar` URL returned by the profile or upload endpoint.

The avatar retrieval endpoint returns **image bytes**,
not a JSON response.

Access is protected, and the image is served by Nginx
through `X-Accel-Redirect`.

A missing avatar returns `404`.

## 4. Frontend Integration

- Use relative URLs (`/api/...`), HTTPS and `credentials: 'same-origin'`. JWT cookies are `HttpOnly`: do not attempt to read them or store them in Pinia.
- Initialize CSRF protection through `GET /api/csrf/`, then add the `X-CSRFToken` header to requests that modify data. The browser manages cookies and the `Origin` header.
- For `PATCH` and `PUT`, **do not infer application-level success from `response.ok`**: a `202` validation failure is also considered successful by `fetch`.
- For **GET and PATCH** requests to `/api/me/`, access `data.user.username`, `data.user.email`, etc., **rather than** `data.username`. The public profile endpoint `GET /api/profile/{id}/` returns its fields directly at the root of the JSON response.
- After a successful upload, use `data.avatar` as the image URL. After a DELETE request, update the avatar display state.
- `401` (authentication), `403` (CSRF), `404` (missing resource) and `5xx` (technical error) responses must be handled separately.
- For any username or email update through `PATCH /api/me/`, provide the current password in `current_password`. If validation fails, check `data.errors.current_password` in particular. Do not store the password in Pinia or browser local storage.

## 5. Testing

```bash
# From app/: run the complete backend test suite
make test
```
