# API Contract — Game / Tic-Tac-Toe

> Common prefix: `/api/`.

## Conventions

- **Authentication:** required on all endpoints (`IsAuthenticated`, JWT transmitted through HttpOnly cookies).
- **CSRF:** a valid CSRF token is required for requests that modify data (`POST`, `DELETE`), according to the project's authentication mechanism.
- **`200 OK`:** successful response containing a `PartySerializer` object directly at the root of the JSON response, **without a `success: true` wrapper**.
- **`204 No Content`:** successful response without a response body; do not call `response.json()`.
- **`202 Accepted`:** **project-specific convention** for an application-level rejection, with `success: false` and `detail`, sometimes accompanied by `errors`. This status code does not indicate asynchronous processing in this context.
- **`401 Unauthorized`:** missing or invalid authentication; **`403 Forbidden`:** unauthorized action or CSRF rejection; **`404 Not Found`:** nonexistent or inaccessible resource, depending on the endpoint.

## Endpoints

| Method | Endpoint | Success | Expected rejections / errors |
|---|---|---|---|
| `POST` | `/api/matchmaking/join/` | `200` + `PartySerializer` (lobby created or joined) | `202` already participating in an active lobby; `503` matchmaking busy |
| `DELETE` | `/api/matchmaking/<id>/cancel/` | `204` without response body | `202` matchmaking already completed; `403` cancellation not authorized; `404` lobby not found; `503` matchmaking busy |
| `GET` | `/api/parties/<id>/` | `200` + `PartySerializer` | `404` lobby does not exist or is inaccessible to the player |
| `POST` | `/api/sessions/<id>/move/` | `200` + updated `PartySerializer` | `202` invalid position, incorrect turn, occupied cell or inactive game round; `404` session does not exist or is inaccessible |
| `POST` | `/api/parties/<id>/leave/` | `200` + `PartySerializer` | `202` lobby waiting or closed; `403` player does not belong to the lobby; `404` lobby not found |
| `POST` | `/api/parties/<id>/heartbeat/` | `204` without response body | `202` lobby closed; `403` player does not belong to the lobby; `404` lobby not found |
| `POST` | `/api/parties/<id>/rematch/` | `200` + updated `PartySerializer` | `202` lobby not eligible for a rematch; `403` player does not belong to the lobby; `404` lobby not found |

Authentication and CSRF responses (`401` / `403`) also apply to these endpoints, even when they are not explicitly repeated in the table.

## `200` Response Format: `PartySerializer`

The matchmaking join, lobby details, valid move, forfeit and rematch endpoints return this object directly at the root of the JSON response:

| Field | Type | Description |
|---|---|---|
| `id` | Integer | Lobby identifier (`party.id`) |
| `player_1` | Object | First player: `{ "id": integer, "username": string, "avatar": string or null }` |
| `player_2` | Object or `null` | Second player, using the same structure as `player_1`; `null` until another player joins the lobby |
| `status` | String | Lobby status (value from the `Party.status` model field) |
| `session` | Object or `null` | **Latest game round within the lobby**, or `null` if no game round exists |
| `player_1_wants_rematch` | Boolean | True if player 1 has requested a rematch |
| `player_2_wants_rematch` | Boolean | True if player 2 has requested a rematch |
| `created_at` | Date/time string | Lobby creation timestamp, serialized by DRF |

When `session` is present:

| `session` field | Type | Description |
|---|---|---|
| `id` | Integer | Game round identifier, used for `/api/sessions/<id>/move/` |
| `status` | String | Game round status |
| `board` | String | Nine-character board representation (`X`, `O`, `.`); `.` represents an empty cell |
| `current_turn` | String | Symbol whose turn it is (`X` or `O`) |
| `x_player_slot` | Integer | Player slot (`1` or `2`) assigned to symbol `X` |
| `winner_slot` | Integer or `null` | Winning player slot, or `null` if there is no winner |
| `result` | String (`X_WIN`, `O_WIN`, `DRAW`, `FORFEIT`) or `""` | Game round result, or `""` while no result has been recorded |

**Illustrative example: waiting lobby without a game round** (fictional identifiers and timestamp):

```json
{
  "id": 12,
  "player_1": {
    "id": 3,
    "username": "Karadoc",
    "avatar": null
  },
  "player_2": null,
  "status": "WAITING",
  "session": null,
  "player_1_wants_rematch": false,
  "player_2_wants_rematch": false,
  "created_at": "2026-11-18T19:00:00Z"
}
```

**Illustrative example: lobby with an ongoing game round** (fictional identifiers and timestamp):

```json
{
  "id": 12,
  "player_1": {
    "id": 3,
    "username": "Karadoc",
    "avatar": null
  },
  "player_2": {
    "id": 4,
    "username": "Perceval",
    "avatar": null
  },
  "status": "PLAYING",
  "session": {
    "id": 27,
    "status": "RUNNING",
    "board": "XO..X.O..",
    "current_turn": "X",
    "x_player_slot": 1,
    "winner_slot": null,
    "result": ""
  },
  "player_1_wants_rematch": false,
  "player_2_wants_rematch": false,
  "created_at": "2026-11-18T19:00:00Z"
}
```

**Important frontend considerations:**

- `session` is **not a list**: only the game round with the highest `id` is exposed. Previous game rounds are not included in this response.
- `player_1` and `player_2` are `{ id, username, avatar }` objects, not standalone identifiers. `player_2` may be `null`.
- The `avatar` field contains a relative URL or `null` if the user has no custom avatar.
- Avatar URLs include a `v` query parameter containing the image filename for cache invalidation when the avatar is updated.
- A player's symbol (`X`/`O`) is determined from `x_player_slot` and their position in the lobby (`player_1` or `player_2`).
- The exact available values for `status` and `result` are defined by the models. The examples above illustrate known application states and do not replace the enumeration definitions.
- `PartySerializer` does not expose presence fields (`*_last_seen_at`) or game round history.

### Make a Move

`POST /api/sessions/<id>/move/`

```json
{
  "position": 4
}
```

- `position` must be a **strict JSON integer** between **0 and 8**. Strings and booleans are rejected.
- Board positions are numbered from left to right, then from top to bottom:

```text
0 | 1 | 2
--+---+--
3 | 4 | 5
--+---+--
6 | 7 | 8
```

## Examples of Application-Level Rejections (`202`)

**Business rule rejection** (e.g. incorrect turn):

```json
{
  "success": false,
  "detail": "Ce n'est pas votre tour."
}
```

**Position validation failure:**

```json
{
  "success": false,
  "detail": "La position envoyée est invalide.",
  "errors": {
    "position": ["La position doit être un entier."]
  }
}
```

Implemented rejection messages:

- Matchmaking: `Vous participez déjà à un lobby actif.`; `Le matchmaking est déjà terminé.`
- Move: `Ce n'est pas votre tour.`; `Coup invalide`; `La partie n'est pas en cours.`
- Forfeit: `Annuler d'abord le matchmaking.`; `Ce lobby est déjà fermé.`
- Heartbeat: `Ce lobby est fermé.`

## Frontend Guidelines

1. For `200`, use the `PartySerializer` data directly.
2. For `202`, check `success === false`, display `detail` and, when available, use `errors` to display form validation errors.
3. For `204`, treat the request as successful **without parsing JSON**.
4. For `401`, handle session and authentication state; for `403`, distinguish authorization failures from CSRF errors; for `503`, offer the user the option to retry.
5. To cancel matchmaking, call **`DELETE /api/matchmaking/<id>/cancel/`**.