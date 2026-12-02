# Analytics API

## Objectif

L'API analytics permet à un utilisateur authentifié de consulter son historique de connexion et d'obtenir une répartition quotidienne de son activité sur une période donnée.

Les statistiques de jeu et l'historique des parties restent accessibles via les endpoints existants.

## Enregistrement de l'activité

Chaque connexion réussie via `POST /api/login/` génère un événement `LoginActivity` contenant :

- L'utilisateur associé.
- La date et l'heure de connexion.

Les événements suivants ne génèrent pas d'activité de connexion :

- Échec de connexion.
- Inscription.
- Renouvellement des tokens JWT.
- Vérification ou restauration de session.
- Heartbeat.
- Déconnexion.
- Consultation des analytics.

Les événements sont automatiquement supprimés lors de la suppression du compte utilisateur.

L'historique des connexions commence à partir du déploiement de cette fonctionnalité. Les connexions antérieures ne sont pas reconstituées.

## Consultation de l'activité

### Endpoint

`GET /api/analytics/activity/`

### Authentification

- Authentification JWT obligatoire via le cookie HttpOnly.
- Aucun token CSRF nécessaire pour cette requête GET.
- Aucun identifiant utilisateur à fournir.
- Seules les données de l'utilisateur authentifié sont retournées.

### Paramètres

| Paramètre | Type | Obligatoire | Valeur par défaut |
|---|---|---|---|
| `from` | YYYY-MM-DD | Non | Date de création du compte |
| `to` | YYYY-MM-DD | Non | Date du jour |

Les deux bornes sont incluses. Les journées sont calculées en UTC.

### Exemples de requêtes

Historique complet :

`GET /api/analytics/activity/`

Période personnalisée :

`GET /api/analytics/activity/?from=2026-11-28&to=2026-12-01`

Depuis une date donnée :

`GET /api/analytics/activity/?from=2026-11-28`

Jusqu'à une date donnée :

`GET /api/analytics/activity/?to=2026-12-01`

Activité sur une seule journée :

`GET /api/analytics/activity/?from=2026-11-28&to=2026-11-28`

## Réponses

### HTTP 200 — Succès

```json
{
    "success": true,
    "summary": {
        "total_logins": 4,
        "active_days": 3
    },
    "activity_over_time": [
        {
            "date": "2026-11-28",
            "logins": 2
        },
        {
            "date": "2026-11-29",
            "logins": 1
        },
        {
            "date": "2026-11-30",
            "logins": 0
        },
        {
            "date": "2026-12-01",
            "logins": 1
        }
    ]
}
```

| Champ | Description |
|---|---|
| `success` | Indique le succès de la requête |
| `summary.total_logins` | Nombre total de connexions sur la période |
| `summary.active_days` | Nombre de journées comportant au moins une connexion |
| `activity_over_time` | Liste chronologique des journées de la période |
| `date` | Date au format YYYY-MM-DD |
| `logins` | Nombre de connexions pour cette journée |

Les journées sans connexion sont systématiquement incluses avec une valeur de `0`.

### HTTP 200 — Absence d'activité

```json
{
    "success": true,
    "summary": {
        "total_logins": 0,
        "active_days": 0
    },
    "activity_over_time": [
        {
            "date": "2026-11-28",
            "logins": 0
        },
        {
            "date": "2026-11-29",
            "logins": 0
        }
    ]
}
```

### HTTP 202 — Paramètres invalides

Une réponse HTTP 202 est retournée dans les cas suivants :

- Format de date invalide.
- Date inexistante.
- Date de début postérieure à la date de fin.
- Date de début antérieure à la création du compte.
- Date de fin postérieure à la date du jour.

Exemple de réponse pour une période invalide :

```json
{
    "success": false,
    "detail": "La période sélectionnée est invalide."
}
```

Lorsqu'une erreur est détectée par le serializer, la réponse contient également un dictionnaire `errors` détaillant les erreurs de validation.

Les champs de validation internes sont nommés `from_date` et `to_date`. Les erreurs générales de validation peuvent être retournées dans `non_field_errors`.

**Attention :** HTTP 202 est considéré comme un succès par `response.ok`. Le frontend doit donc également vérifier le champ `success` avant d'exploiter les données retournées.

### HTTP 401 — Utilisateur non authentifié

Retourné lorsqu'aucune authentification JWT valide n'est disponible.

## Récapitulatif des statuts HTTP

| Statut | Description |
|---|---|
| 200 OK | Activité récupérée avec succès |
| 202 Accepted | Paramètres invalides, `success: false` |
| 401 Unauthorized | Authentification requise |

## Implémentation backend

- Modèle : `core/models/login_activity.py`
- Serializer : `core/serializers/analytics.py`
- Vue : `core/views_analytics.py`
- Enregistrement des connexions : `CookieTokenObtainPairView`
- Nom de la route Django : `analytics-activity`
- Migration : `0009_loginactivity`

Un index composite sur les champs `user` et `created_at` permet d'optimiser les recherches par utilisateur et par période.

L'agrégation quotidienne est réalisée directement en base de données.

## Tests

La fonctionnalité est couverte par 22 tests backend dans `core/tests/test_analytics.py`.

Exécution des tests ciblés depuis `app/` :

```bash
make test TEST=core.tests.test_analytics
```

Exécution après modification du code :

```bash
make retest TEST=core.tests.test_analytics
```