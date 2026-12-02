# Statistics API

## Endpoints

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/users/<id>/stats/` | Statistiques individuelles |
| GET | `/api/users/<id>/matches/` | Historique des manches |
| GET | `/api/stats/leaderboard/` | Classement global |

Tous les endpoints nécessitent un cookie JWT access valide.
Aucun token CSRF ni body nécessaire.

Côté frontend : `credentials: "include"`.

## 1. Statistiques individuelles

**GET `/api/users/<id>/stats/`**

Retourne les statistiques de l'utilisateur identifié par `id`.

Réponse HTTP 200 :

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

`no_result` représente les doubles AFK, déjà comptabilisés dans `draws`.

## 2. Historique des manches

**GET `/api/users/<id>/matches/`**

Retourne les manches terminées de l'utilisateur, triées par date de fin décroissante, puis par ID décroissant.

Réponse HTTP 200 :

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

- `result` : `WIN`, `LOSS`, `DRAW` (du point de vue de l'utilisateur).
- `game_result` : `X_WIN`, `O_WIN`, `DRAW`, `FORFEIT`.
- `my_symbol` : `X` ou `O`.
- `matches` : liste vide si aucune manche terminée.

## 3. Classement global

**GET `/api/stats/leaderboard/`**

Retourne tous les utilisateurs avec leurs statistiques, directement triés par le backend.

Réponse HTTP 200 :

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

### Critères de classement

1. Nombre de victoires décroissant.
2. Winrate décroissant.
3. ID utilisateur croissant.

Les rangs sont uniques et successifs, à partir de 1.
Les utilisateurs n'ayant jamais joué sont placés en fin de classement.

`win_rate = (wins / games_played) * 100`

Le winrate est arrondi à deux décimales après le tri. Il vaut `null` si aucune manche n'a été jouée (afficher N/A côté frontend).

Le classement complet est récupéré en une seule requête HTTP et deux requêtes SQL métier, hors authentification.

## 4. Règles de comptabilisation

- Seules les manches `FINISHED` sont comptabilisées.
- Chaque manche est comptabilisée individuellement, rematches inclus.
- Les forfaits sont comptabilisés comme victoires ou défaites.
- Les doubles AFK sont comptabilisés comme matchs nuls.
- Les manches `RUNNING` sont ignorées.

## 5. Codes HTTP

| Code | Description |
|---|---|
| 200 | Succès |
| 202 | Utilisateur introuvable (statistiques et historique uniquement) |
| 401 | Authentification absente, invalide ou expirée |
| 405 | Méthode non autorisée, si les contrôles d'authentification et CSRF sont satisfaits |

Réponse HTTP 202 :

```json
{
    "success": false,
    "detail": "Utilisateur introuvable."
}
```