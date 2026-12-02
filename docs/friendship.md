# Friendship

L'authentification utilise des cookies JWT HttpOnly. Les requêtes POST et DELETE nécessitent également un token CSRF valide.

## Model

Le modèle `Friendship` contient :

| Champ | Description |
|---|---|
| `id` | Identifiant de la relation |
| `requester` | Utilisateur à l'origine de la demande |
| `addressee` | Destinataire de la demande |
| `status` | Statut de la relation |
| `created_at` | Date de création |
| `updated_at` | Date de modification |

**Statuts :**

- `PENDING` : demande en attente.
- `ACCEPTED` : amitié acceptée.
- `REJECTED` : demande refusée.
- `BLOCKED` : statut prévu, non géré par les endpoints COM02.

Une amitié acceptée est réciproque : une seule relation est enregistrée en base.

## Endpoints API

Toutes les routes sont accessibles sous `/api/`.

| Méthode | Endpoint | Description | Succès |
|---|---|---|---|
| POST | `/friendships/` | Envoyer une demande | 201 |
| GET | `/friendships/received/` | Invitations reçues en attente | 200 |
| GET | `/friendships/sent/` | Invitations envoyées en attente | 200 |
| POST | `/friendships/{id}/accept/` | Accepter une invitation | 200 |
| POST | `/friendships/{id}/reject/` | Refuser une invitation | 200 |
| GET | `/friendships/friends/` | Consulter ses amis et leur statut de connexion | 200 |
| DELETE | `/friendships/{id}/` | Annuler une demande ou supprimer un ami | 204 |

### Envoyer une demande

`POST /api/friendships/`

Le destinataire peut être identifé par son ID ou par son username.

**Demande par ID :**


```json
{
  "addressee": 6
}
```

** Demande par username :**

```json
{
  "addressee_username": "Perceval"
}
```

- Un seul des 2 champs doit être renseigné.
- La recherche par username est insensible à la casse.
- Lesespaces en début et fin de username sont ignorés.
- Les validations métier sont identiques pour les 2 modes.
- Le requester est automatiquement déterminé à partir de l'utilisateur connecté.

Succès : Réponse HTTP 201 :

Le format est idéntique pour les 2 modes d'identification.
```json
{
  "id": 5,
  "addressee": 6,
  "status": "PENDING",
  "created_at": "2026-11-09T09:32:48.625104Z"
}
```

Echec de validation : HTTP 202
Les échecs retournent un http 202 accompagné du champ success: false :

Ex pour un utilisateur inexistant :

```json
{
  "success": false,
  "detail": "La demande d'amitié est invalide.",
  "errors": {
    "addressee_username": [
      "Utilisateur introuvable."
    ]
  }
}
```

Ex pour une demande en doublon :

```json
{
  "success": false,
  "detail": "La demande d'amitié est invalide.",
  "errors": {
    "addressee": [
      "Demande d'ajout déjà faite."
    ]
  }
}
```

Les erreurs concernent :
- Un destinataire inexistant, manquant ou invalide.
- Si les deux modes d'identifications sont utilisés en même temps.
- Une invitation à soi-même
- Une relation déjà existante.
Aucune relation n'est créee en cas d'échec.

Attention côté frontend : un http 202 est considéré comme un success http : response.ok retourne true. Il faut donc vérifier si le champ success vaut explicitement false pour identifier un échec fonctionnel.
Les http 201 conservent leur logique normale et ne contiennent pas de champ success.


### Consulter les relations

Exemple de réponse de `GET /api/friendships/friends/` :

```json
[
  {
    "id": 5,
    "requester": 5,
    "requester_username": "Karadoc",
    "addressee": 6,
    "addressee_username": "Perceval",
    "status": "ACCEPTED",
    "created_at": "2026-11-09T09:32:48.625104Z"
  }
]
```

Les listes reçues et envoyées utilisent le même format, mais retournent uniquement les demandes `PENDING`.

### Accepter ou refuser

`POST /api/friendships/{id}/accept/`

Réponse :

```json
{"detail": "Demande d'amitié acceptée."}
```

`POST /api/friendships/{id}/reject/`

Réponse :

```json
{"detail": "Demande d'amitié refusée."}
```

### Annuler ou supprimer

`DELETE /api/friendships/{id}/`

Retourne **HTTP 204 No Content**, sans corps de réponse.

## Permissions

- Toutes les opérations nécessitent une authentification.
- Un utilisateur ne peut pas s'envoyer de demande à lui-même.
- Les demandes en doublon, y compris inversées, sont refusées par le serializer.
- Seul le destinataire peut accepter ou refuser une demande `PENDING`.
- Seul l'expéditeur peut annuler une demande `PENDING`.
- Les deux utilisateurs peuvent supprimer une relation `ACCEPTED`.
- Les relations `REJECTED` et `BLOCKED` ne peuvent pas être supprimées via le DELETE actuel.
- Les listes ne retournent que les relations de l'utilisateur connecté.

**Principaux codes HTTP :** `200` (succès), `201` (création), `204` (suppression), `400` (validation refusée, json invalide), `401` (non authentifié), `403` (CSRF invalide ou absent), `404` (relation introuvable ou action non autorisée).

## Tests

Tests unitaires et d'intégration réalisés avec Django et DRF :

- Création d'une demande par ID ou par username.
- Recherche du username insensible à la casse.
- Gestion des espaces en début et en fin de username.
- Validation des destinataires inexistants, manquants ou invalides.
- Interdiction d'utiliser simultanément les deux modes d'identification.
- Validation des doublons, demandes inversées et invitations à soi-même.
- Vérification des relations existantes selon leur statut.
- Conservation du format de réponse HTTP 201.
- Vérification des réponses HTTP 202 et du champ `success: false`.
- Permissions selon les utilisateurs et les statuts.
- Authentification JWT et protection CSRF.
- Création, acceptation, refus, annulation et suppression.
- Consultation des invitations et des amis dans les deux sens.


Exécution :

```bash
cd app
make test TEST=core.tests.test_friendship_serializer
make test TEST=core.tests.test_friendship_view
make test
```

## Limites

- Le statut `BLOCKED` est laissé pour le moment en legacy, mais est destiné à disparaitre puisqu'on ne compte plus implémenter le module en question.
- Les relations `REJECTED` sont conservées en base et empêchent actuellement une nouvelle invitation entre les mêmes utilisateurs.