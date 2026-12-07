# Statistics API

## Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/<id>/stats/` | Individual player statistics |
| GET | `/api/users/<id>/matches/` | Game round history |
| GET | `/api/stats/leaderboard/` | Global leaderboard |

All endpoints require a valid JWT access token cookie.
No CSRF token or request body is required.

Frontend configuration: `credentials: "include"`.

## 1. Individual Player Statistics

**GET `/api/users/<id>/stats/`**

Returns the statistics of the user identified by `id`.

HTTP 200 response:

```json
{
    "user_id": 1,
    "games_played": 10,
    "wins": 6,
    "losses": 2,
    "draws": 2,
    "no_result": 1
}
```

`no_result` represents double AFK situations, which are already
included in `draws`.

## 2. Game Round History

**GET `/api/users/<id>/matches/`**

Returns the user's completed game rounds, sorted by end date
in descending order, then by ID in descending order.

HTTP 200 response:

```json
{
    "user_id": 1,
    "matches": [
        {
            "id": 12,
            "party_id": 4,
            "opponent": {
                "id": 2,
                "username": "Perceval"
            },
            "result": "WIN",
            "game_result": "X_WIN",
            "my_symbol": "X",
            "started_at": "2026-12-01T14:00:00Z",
            "ended_at": "2026-12-01T14:02:00Z"
        }
    ]
}
```

- `result`: `WIN`, `LOSS`, `DRAW` (from the user's perspective).
- `game_result`: `X_WIN`, `O_WIN`, `DRAW`, `FORFEIT`.
- `my_symbol`: `X` or `O`.
- `matches`: empty list if no game rounds have been completed.

## 3. Global Leaderboard

**GET `/api/stats/leaderboard/`**

Returns all users with their statistics, sorted directly
by the backend.

HTTP 200 response:

```json
[
    {
        "user_id": 1,
        "username": "Karadoc",
        "games_played": 10,
        "wins": 6,
        "losses": 2,
        "draws": 2,
        "win_rate": 60.0,
        "rank": 1
    },
    {
        "user_id": 2,
        "username": "Perceval",
        "games_played": 0,
        "wins": 0,
        "losses": 0,
        "draws": 0,
        "win_rate": null,
        "rank": 2
    }
]
```

### Ranking Criteria

1. Number of wins in descending order.
2. Win rate in descending order.
3. User ID in ascending order.

Ranks are unique and consecutive, starting from 1.
Users who have never played are placed at the bottom of the leaderboard.

`win_rate = (wins / games_played) * 100`

The win rate is rounded to two decimal places after sorting.
It is `null` if no game rounds have been played
(display N/A on the frontend).

The complete leaderboard is retrieved through a single HTTP
request and two application-level SQL queries,
excluding authentication queries.

## 4. Counting Rules

- Only `FINISHED` game rounds are counted.
- Each game round is counted individually, including rematches.
- Forfeits are counted as wins or losses.
- Double AFK situations are counted as draws.
- `RUNNING` game rounds are ignored.

## 5. HTTP Status Codes

| Code | Description |
|---|---|
| 200 | Success |
| 202 | User not found (individual statistics and game history only) |
| 401 | Missing, invalid or expired authentication |
| 405 | Method not allowed, provided that authentication and CSRF checks have passed |

HTTP 202 response:

```json
{
    "success": false,
    "detail": "Utilisateur introuvable."
}
```
