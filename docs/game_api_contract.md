# Contrat API — Game / Morpion

> Préfixe commun : `/api/`.

## Conventions

- **Authentification** : requise sur toutes les routes (`IsAuthenticated`, JWT transmis par cookies HttpOnly).
- **CSRF** : jeton CSRF requis pour les requêtes qui modifient des données (`POST`, `DELETE`), selon le mécanisme d'authentification du projet.
- **`200 OK`** : succès avec un objet `PartySerializer` directement à la racine du JSON, **sans enveloppe `success: true`**.
- **`204 No Content`** : succès sans corps de réponse ; ne pas appeler `response.json()`.
- **`202 Accepted`** : **convention propre au projet** pour un refus fonctionnel, avec `success: false` et `detail`, parfois `errors` ; ce code n'indique pas ici un traitement asynchrone.
- **`401 Unauthorized`** : authentification absente ou invalide ; **`403 Forbidden`** : action non autorisée ou refus CSRF ; **`404 Not Found`** : ressource inexistante ou inaccessible selon la route.

## Endpoints

| Méthode | Route | Succès | Refus / erreurs prévus |
|---|---|---|---|
| `POST` | `/api/matchmaking/join/` | `200` + `PartySerializer` (lobby créé ou rejoint) | `202` déjà dans un lobby actif ; `503` matchmaking occupé |
| `DELETE` | `/api/matchmaking/<id>/cancel/` | `204` sans corps | `202` matchmaking déjà terminé ; `403` annulation non autorisée ; `404` lobby introuvable ; `503` matchmaking occupé |
| `GET` | `/api/parties/<id>/` | `200` + `PartySerializer` | `404` lobby inexistant ou non accessible au joueur |
| `POST` | `/api/sessions/<id>/move/` | `200` + `PartySerializer` actualisé | `202` position invalide, mauvais tour, case occupée ou manche inactive ; `404` session inexistante ou inaccessible |
| `POST` | `/api/parties/<id>/leave/` | `200` + `PartySerializer` | `202` lobby en attente ou fermé ; `403` joueur extérieur ; `404` lobby introuvable |
| `POST` | `/api/parties/<id>/heartbeat/` | `204` sans corps | `202` lobby fermé ; `403` joueur extérieur ; `404` lobby introuvable |
| `POST` | `/api/parties/<id>/rematch/` | `200` + `PartySerializer actualsé | `202` lobby non éligible ; `403` joueur extérieur ; `404` lobby introuvable |

Les réponses d'authentification et de CSRF (`401` / `403`) s'appliquent aussi à ces routes, même lorsqu'elles ne sont pas répétées dans le tableau.


## Format des réponses `200` : `PartySerializer`

Les endpoints `join`, détail de lobby, coup valide et abandon renvoient directement cet objet à la racine de la réponse :

| Champ | Type | Signification |
|---|---|---|
| `id` | entier | Identifiant du lobby (`party.id`) |
| `player_1` | objet | Premier joueur : `{ "id": entier, "username": chaîne }` |
| `player_2` | objet ou `null` | Deuxième joueur ; `null` tant que personne n'a rejoint le lobby |
| `status` | chaîne | État du lobby (valeur du modèle `Party.status`) |
| `session` | objet ou `null` | **Dernière manche du lobby**, ou `null` s'il n'existe aucune manche |
| `player_1_wants_rematch` | boolean | True si le joueur 1 a demandé une revanche |
| `player_2_wants_rematch` | boolean | True si le joueur 2 a demandé une revanche |
| `created_at` | chaîne date/heure | Date de création du lobby, sérialisée par DRF |

Lorsque `session` est présente :

| Champ `session` | Type | Signification |
|---|---|---|
| `id` | entier | Identifiant de la manche, à utiliser pour `/api/sessions/<id>/move/` |
| `status` | chaîne | État de la manche |
| `board` | chaîne | Plateau de 9 caractères (`X`, `O`, `.`) ; `.` signifie une case vide |
| `current_turn` | chaîne | Symbole dont c'est le tour (`X` ou `O`) |
| `x_player_slot` | entier | Numéro du joueur (`1` ou `2`) qui joue les `X` |
| `winner_slot` | entier ou `null` | Numéro du joueur gagnant, ou `null` sans gagnant |
| `result` | chaîne (`X_WIN`, `O_WIN`, `DRAW`, `FORFEIT`) ou `""` | Résultat de la manche, ou `""` tant qu'aucun résultat n'est enregistré |

**Exemple illustratif : lobby en attente, sans manche** (identifiants et date fictifs) :

```json
{
  "id": 12,
  "player_1": { "id": 3, "username": "Karadoc" },
  "player_2": null,
  "status": "WAITING",
  "session": null,
  "player_1_wants_rematch": false,
  "player_2_wants_rematch": false,
  "created_at": "2026-11-18T19:00:00Z"
}
```

**Exemple illustratif : lobby avec une manche en cours** (identifiants et date fictifs) :

```json
{
  "id": 12,
  "player_1": { "id": 3, "username": "Karadoc" },
  "player_2": { "id": 4, "username": "Perceval" },
  "status": "PLAYING",
  "session": {
    "id": 27,
    "status": "RUNNING",
    "board": "XO..X.O..",
    "current_turn": "X",
    "x_player_slot": 1,
    "winner_slot": null,
    "result": null
  },
  "player_1_wants_rematch": false,
  "player_2_wants_rematch": false,
  "created_at": "2026-11-18T19:00:00Z"
}
```

**À retenir pour le frontend :**

- `session` n'est **pas une liste** : seule la manche ayant le plus grand `id` est exposée. Les anciennes manches ne figurent pas dans cette réponse.
- `player_1` et `player_2` sont des objets `{ id, username }`, pas des identifiants seuls.
- Le symbole (`X`/`O`) d'un joueur se déduit de `x_player_slot` et de sa place (`player_1` ou `player_2`).
- Les valeurs exactes des choix de `status` et `result` proviennent des modèles ; les exemples ci-dessus illustrent des états connus du service et ne remplacent pas la définition des énumérations.
- `PartySerializer` n'expose pas les champs de présence (`*_last_seen_at`), ni l'historique des manches.


### Jouer un coup

`POST /api/sessions/<id>/move/`

```json
{
  "position": 4
}
```

- `position` est un **entier JSON strict** compris entre **0 et 8** ; chaînes et booléens sont refusés.
- Les positions du plateau sont numérotées de gauche à droite, puis de haut en bas :

```text
0 | 1 | 2
--+---+--
3 | 4 | 5
--+---+--
6 | 7 | 8
```

## Exemples de refus fonctionnels (`202`)

**Refus métier** (ex. mauvais tour) :

```json
{
  "success": false,
  "detail": "Ce n'est pas votre tour."
}
```

**Validation de la position** :

```json
{
  "success": false,
  "detail": "La position envoyée est invalide.",
  "errors": {
    "position": ["Message de validation du serializer"]
  }
}
```

Messages de refus mis en place :

- Matchmaking : `Vous participez déjà à un lobby actif.` ; `Le matchmaking est déjà terminé.`
- Coup : `Ce n'est pas votre tour.` ; `Coup invalide` ; `La partie n'est pas en cours.`
- Abandon : `Annuler d'abord le matchmaking.` ; `Ce lobby est déjà fermé.`
- Heartbeat : `Ce lobby est fermé.`

## Consignes frontend

1. Pour `200`, utiliser directement les données de `PartySerializer`.
2. Pour `202`, lire `success === false`, afficher `detail` et, si présent, utiliser `errors` pour les erreurs de formulaire.
3. Pour `204`, traiter la requête comme réussie **sans lire de JSON**.
4. Pour `401`, gérer la session/authentification ; pour `403`, distinguer refus d'autorisation et problème CSRF ; pour `503`, proposer de réessayer.
5. Pour annuler un matchmaking, appeler **`DELETE /api/matchmaking/<id>/cancel/`**.
