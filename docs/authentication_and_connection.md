# Authentication — Backend / Frontend API Contract

## 1. Summary Table

| Method and endpoint | Scenario | HTTP | JSON body / effect |
|---|---|---:|---|
| `GET /api/csrf/` | Initialization | `200` | `{"detail":"CSRF cookie initialisé."}` + `csrftoken` cookie |
| `POST /api/register/` | Successful registration | `201` | `success: true`, `detail`, `id`, `username`, `email` |
| `POST /api/register/` | Validation failure (duplicate, invalid input, etc.) | `202` | `success: false`, `detail`, `errors` (per field) |
| `POST /api/login/` | Valid credentials | `200` | `success: true`, `detail` + JWT cookies |
| `POST /api/login/` | Invalid credentials / unauthorized account | `202` | `success: false`, generic `detail` |
| `POST /api/login/` | Missing or empty fields | `202` | `success: false`, `detail`, `errors` (per field) |
| `POST /api/login/` | Missing or invalid CSRF token | `403` | Request rejected before authentication |
| `POST /api/auth/session/` | Valid or restorable session | `200` | `authenticated: true`, `user`; may set the access cookie again |
| `POST /api/auth/session/` | No restorable session | `200` | `{"authenticated":false,"user":null}` |
| `POST /api/auth/session/` | Missing or invalid CSRF token | `403` | Request rejected |
| `POST /api/token/refresh/` | Valid refresh token | `200` | `{"detail":"Token renouvelé."}` + new access cookie |
| `POST /api/token/refresh/` | Missing refresh token | `400` | `{"detail":"Refresh token manquant."}` |
| `POST /api/token/refresh/` | Invalid, expired or blacklisted refresh token | `401` | Token error |
| `POST /api/logout/` | Logout, including repeated requests or requests without a valid refresh token | `200` | `{"detail":"Déconnexion réussie"}`; JWT cookies removed |
| `POST /api/token/refresh/` or `/api/logout/` | Missing or invalid CSRF token | `403` | Request rejected |
| `GET /api/register/` or `/api/login/` | Method not allowed | `405` | Standard DRF response |

**Project-specific convention:** `202 Accepted` is used here to indicate a *form submission rejected at the application level*, returned with `success: false`. This is **not** the standard HTTP meaning of `202` (request accepted for processing). Security errors (`403`), token errors (`400/401` on refresh) and technical errors (`5xx`) are **not** converted to `202`.

## 2. Registration / Login Formats

### Registration — `POST /api/register/`

Request:

```json
{
  "username": "Toto123",
  "email": "toto@example.com",
  "password": "ExamplePassword123!",
  "password_confirm": "ExamplePassword123!"
}
```

Success (`201`):

```json
{
  "success": true,
  "detail": "Inscription réussie.",
  "id": 42,
  "username": "Toto123",
  "email": "toto@example.com"
}
```

Rejection (`202`), example of an email address already in use:

```json
{
  "success": false,
  "detail": "Les données d'inscription sont invalides.",
  "errors": {
    "email": ["Cette adresse email est déjà utilisée."]
  }
}
```

Main validation rules: alphanumeric username between **6 and 15 characters**, **case-insensitive** uniqueness of usernames and email addresses, password confirmation and Django password validation. Email addresses are normalized to lowercase.

Registration **does not** automatically authenticate the user.

The `errors` dictionary may contain multiple fields but is not guaranteed to report all possible errors simultaneously, as the serializer performs field-level validation before object-level validation.

### Login — `POST /api/login/`

Request: `{"email":"toto@example.com","password":"ExamplePassword123!"}`. The authentication identifier is always the **email address**, never the username. Email addresses are normalized to lowercase.

Success (`200`):

```json
{"success":true,"detail":"Connexion réussie."}
```

Invalid credentials (`202`):

```json
{"success":false,"detail":"Email ou mot de passe incorrect."}
```

Missing fields (`202`), example response structure:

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

Field error messages depend on DRF translations; **JSON keys and HTTP status codes constitute the API contract**.

A nonexistent email address and an incorrect password return the **same generic message** to avoid disclosing whether an account exists.

Password complexity requirements enforced during registration are not reapplied during login.

## 3. Frontend Rules

- **Do not use `response.ok` as proof of application-level success for registration or login:** `202` is also a `2xx` status code, meaning that `response.ok === true`. Parse the JSON response and check whether `data.success === true` or `false`. Handle technical errors and unexpected responses separately.
- For a rejected registration, display errors from `data.errors.username`, `.email`, `.password` or `.password_confirm`. For login, use `data.detail` or `data.errors`, depending on the response.
- A `401` response on a **protected** endpoint may trigger a token refresh attempt. Do **not** automatically apply this mechanism to the login endpoint. Avoid refresh loops.
- On application startup, call `POST /api/auth/session/` (with CSRF protection) to restore the Pinia state. The reference field for this endpoint is `authenticated`, **not** `success`.

Simplified example (using an `apiFetch` helper that returns a `Response`):

```ts
const response = await apiFetch('/api/login/', {
  method: 'POST',
  json: { email, password },
});
const data = await response.json();

if (response.status === 200 && data.success === true) {
  // Successful login: update the UI state.
} else if (response.status === 202 && data.success === false) {
  // Application-level rejection: display data.detail / data.errors.
} else {
  // CSRF error, technical error or unexpected response.
}
```

## 4. JWT Cookies and CSRF

| Cookie | Purpose | Lifetime | Configuration |
|---|---|---|---|
| `csrftoken` | CSRF protection, readable by JavaScript | According to Django settings | Initialized through `GET /api/csrf/` |
| `access_token` | Authentication on protected endpoints | **5 min** | `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/` |
| `refresh_token` | Access token renewal | **1 day** | `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/` |

JWTs are **never** returned in JSON responses, read by or stored in Pinia, `localStorage` or `sessionStorage`.

Use relative URLs (`/api/...`), HTTPS and `credentials: 'same-origin'`.

For CSRF-protected requests, first initialize the CSRF cookie through `GET /api/csrf/`, then provide the `X-CSRFToken` header containing the value of the `csrftoken` cookie. Let the browser manage the `Origin` header.

**CSRF protection is currently enforced on:** `POST /api/login/`, `/api/token/refresh/`, `/api/logout/` and `/api/auth/session/`.

Registration is public and currently has no explicit CSRF protection wrapper. Unsafe requests to protected endpoints are also subject to CSRF validation through the project's authentication mechanism.

Logout blacklists the valid refresh token and instructs the browser to expire the cookies. However, a previously copied access token may remain valid until its own expiration.

Refresh token rotation is disabled.
