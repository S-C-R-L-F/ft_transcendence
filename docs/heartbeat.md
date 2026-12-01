# Heartbeat général

Le heartbeat général permet de déterminer le statut de connexion
(ONLINE/OFFLINE) d'un utilisateur sur le site.

Il est indépendant du heartbeat utilisé dans le module de jeu
et ne participe pas à la gestion des parties ou des joueurs AFK.

L'authentification utilise des cookies JWT HttpOnly.
Les requêtes POST nécessitent également un token CSRF valide.

## Model

Le modèle `User` contient un champ supplémentaire :

| Champ | Type | Description |
|---|---|---|
| `last_seen` | DateTimeField | Date du dernier heartbeat reçu |

Le champ accepte les valeurs NULL et est initialisé à NULL
pour les nouveaux utilisateurs.

La propriété `is_online` du modèle `User` permet de calculer
dynamiquement le statut de connexion.

Ce statut n'est pas stocké en base de données.

## Fonctionnement

Le frontend envoie un heartbeat toutes les 10 secondes
tant que l'utilisateur est authentifié.

A chaque heartbeat reçu, le backend actualise le champ
`last_seen` de l'utilisateur connecté avec la date courante.

Le statut de connexion est déterminé de la façon suivante :

- ONLINE : le dernier heartbeat remonte à moins de 30 secondes.
- OFFLINE : le dernier heartbeat remonte à 30 secondes ou plus.
- OFFLINE : aucun heartbeat n'a encore été reçu (`last_seen` à NULL).

Le délai d'expiration est configurable dans les settings Django :

```python
USER_STATUS_TIMEOUT = 30
```

Le statut est recalculé à chaque accès à la propriété `is_online`.

Aucun service de nettoyage n'est nécessaire pour faire passer
un utilisateur au statut OFFLINE.

## Endpoint API

| Méthode | Endpoint | Description | Succès |
|---|---|---|---|
| POST | `/api/heartbeat/` | Actualiser la présence de l'utilisateur connecté | 204 |

### Envoyer un heartbeat

`POST /api/heartbeat/`

Aucun paramètre ni corps de requête n'est nécessaire.

L'utilisateur est automatiquement identifié à partir de
son cookie JWT.

Succès : **HTTP 204 No Content**, sans corps de réponse.

Attention côté frontend : la réponse ne contient pas de JSON.
Il ne faut donc pas appeler `response.json()` sur une réponse 204.

### Codes HTTP

| Code | Description |
|---|---|
| 204 | Heartbeat reçu, présence actualisée |
| 401 | Authentification absente, invalide ou expirée |
| 403 | Token CSRF absent ou invalide |
| 405 | Méthode HTTP non autorisée |

## Intégration frontend

Le heartbeat général doit être géré de manière globale,
indépendamment de la page consultée par l'utilisateur.

Comportement attendu :

- Envoyer un premier heartbeat dès que l'utilisateur est authentifié.
- Envoyer ensuite un heartbeat toutes les 10 secondes.
- Maintenir cette boucle pendant la navigation sur le site.
- Eviter de créer plusieurs boucles dans un même onglet.
- Arrêter la boucle lors de la déconnexion.
- Utiliser la logique existante de renouvellement des access tokens.

Le heartbeat nécessite :

- L'envoi des cookies JWT (`credentials: "include"`).
- Le header `X-CSRFToken` contenant un token CSRF valide.

Il n'est pas nécessaire de transmettre un identifiant utilisateur,
un statut de connexion ou un identifiant de partie.

### Friendlist

Le statut de connexion des amis est accessible via :

`GET /api/friendships/friends/`

Chaque relation acceptée contient un champ supplémentaire :

```json
{
  "is_online": true
}
```

Ce champ concerne toujours l'autre utilisateur de la relation.

Le frontend utilise directement ce booléen pour afficher
le statut ONLINE/OFFLINE de l'ami.

La liste d'amis doit être rafraîchie périodiquement pour
actualiser les statuts affichés.

Voir [Friendship](friendship.md) pour le format complet
de la réponse.

## Distinction entre les deux heartbeats

Les deux endpoints ont des responsabilités différentes.

| | Heartbeat général | Heartbeat du jeu |
|---|---|---|
| Endpoint | `/api/heartbeat/` | `/api/parties/{id}/heartbeat/` |
| Objectif | Présence sur le site | Présence dans une partie |
| Modèle concerné | User | Party |
| Fréquence | Toutes les 10 secondes | Fréquence propre au jeu |
| Exécution | Toute la session authentifiée | Uniquement pendant une partie ou dans un lobby |
| Gestion AFK | Non | Oui |
| Service cleanup | Non concerné | Concerné |

Lorsqu'un utilisateur rejoint une partie, les deux heartbeats
fonctionnent en parallèle.

Le heartbeat général ne remplace pas le heartbeat du jeu.

La logique de présence dans les parties, la gestion AFK
et le service cleanup restent inchangés.

Un utilisateur peut donc être ONLINE sur le site tout en étant
considéré comme absent de sa partie.

## Permissions

- Le heartbeat nécessite une authentification.
- Le heartbeat nécessite un token CSRF valide.
- Un utilisateur peut uniquement actualiser sa propre présence.
- Un identifiant utilisateur transmis dans le corps de la requête
  est ignoré.
- Le statut de connexion est exposé dans la friendlist uniquement
  pour les relations `ACCEPTED`.
- Le champ `last_seen` n'est pas exposé dans la friendlist.

## Performances

Le heartbeat général effectue une seule requête SQL métier
pour actualiser le champ `last_seen`, hors authentification.

La mise à jour est réalisée avec `QuerySet.update()`,
ce qui permet de ne pas modifier le champ `updated_at`
du modèle `User`.

Le calcul de la propriété `is_online` ne nécessite aucune
requête SQL supplémentaire lorsque l'utilisateur est déjà chargé.

La récupération de la liste d'amis utilise `select_related()`
pour charger les utilisateurs associés aux relations.

L'ajout du statut de connexion ne génère donc pas de
requêtes N+1 lors de la récupération de la friendlist.

## Tests

Tests unitaires et d'intégration réalisés avec Django et DRF :

- Gestion d'un champ `last_seen` à NULL.
- Calcul du statut ONLINE/OFFLINE.
- Vérification des limites du délai d'expiration.
- Respect du délai configurable dans les settings Django.
- Initialisation et actualisation du champ `last_seen`.
- Conservation du champ `updated_at`.
- Isolation des utilisateurs lors de la mise à jour de la présence.
- Vérification des méthodes HTTP autorisées.
- Authentification JWT et protection CSRF.
- Rejet des access tokens expirés.
- Récupération du statut de connexion dans la friendlist.
- Confidentialité du statut pour les invitations en attente.
- Vérification de l'absence de requêtes N+1.
- Indépendance du heartbeat général vis-à-vis du lobby de jeu.
- Cycle complet OFFLINE, ONLINE, OFFLINE, ONLINE.

Exécution :

```bash
cd app
make test TEST=core.tests.test_user_presence
make test TEST=core.tests.test_user_presence_api
make test TEST=core.tests.test_friendship_serializer
make test TEST=core.tests.test_friendship_view
make test
```

## Limites

- Le statut ONLINE indique une présence récemment confirmée
  sur le site, et non une activité effective de l'utilisateur.
- Une déconnexion, une fermeture du navigateur ou une perte
  de connexion ne provoque pas un passage immédiat au statut
  OFFLINE. Le délai de présence doit expirer.
- Les navigateurs peuvent ralentir les timers JavaScript
  lorsqu'un onglet est en arrière-plan.
- Plusieurs onglets ouverts peuvent envoyer simultanément
  des heartbeats pour un même utilisateur.
- Le statut de connexion n'est pas transmis en temps réel.
  Il est recalculé à chaque récupération de la liste d'amis.