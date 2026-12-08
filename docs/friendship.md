# Friendship

Authentication uses HttpOnly JWT cookies. POST and DELETE requests also require a valid CSRF token.

## Model

The `Friendship` model contains:

| Field | Description |
|---|---|
| `id` | Relationship identifier |
| `requester` | User initiating the friendship request |
| `addressee` | User receiving the friendship request |
| `status` | Relationship status |
| `created_at` | Creation timestamp |
| `updated_at` | Last update timestamp |

**Statuses:**

- `PENDING`: pending friendship request.
- `ACCEPTED`: accepted friendship.
- `REJECTED`: rejected friendship request.
- `BLOCKED`: predefined status, not handled by the COM02 endpoints.

An accepted friendship is mutual: only one relationship is stored in the database.

## API Endpoints

All endpoints are accessible under `/api/`.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| POST | `/friendships/` | Send a friendship request | 201 |
| GET | `/friendships/received/` | Retrieve pending incoming requests | 200 |
| GET | `/friendships/sent/` | Retrieve pending outgoing requests | 200 |
| POST | `/friendships/{id}/accept/` | Accept a friendship request | 200 |
| POST | `/friendships/{id}/reject/` | Reject a friendship request | 200 |
| GET | `/friendships/friends/` | Retrieve friends and their online status | 200 |
| DELETE | `/friendships/{id}/` | Cancel a request or remove a friend | 204 |

### Send a Friendship Request

`POST /api/friendships/`

The recipient can be identified by either their ID or their username.

**Request by ID:**

```json
{
  "addressee": 6
}
```

**Request by username:**

```json
{
  "addressee_username": "Perceval"
}
```

- Exactly one of the two fields must be provided.
- Username lookup is case-insensitive.
- Leading and trailing whitespace in usernames is ignored.
- The same business validation rules apply to both identification methods.
- The requester is automatically determined from the authenticated user.

**Success: HTTP 201**

The response format is identical for both identification methods.

```json
{
  "id": 5,
  "addressee": 6,
  "status": "PENDING",
  "created_at": "2026-11-09T09:32:48.625104Z"
}
```

**Validation failure: HTTP 202**

Validation failures return an HTTP 202 response containing the `success: false` field.

Example for a nonexistent user:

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

Example for a duplicate friendship request:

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

Validation errors include:

- A nonexistent, missing or invalid recipient.
- Both identification methods being used simultaneously.
- A friendship request addressed to oneself.
- An existing relationship.

No relationship is created when validation fails.

**Frontend warning:** HTTP 202 is considered a successful HTTP response: `response.ok` returns `true`. The frontend must therefore check whether the `success` field is explicitly set to `false` to identify an application-level failure.

HTTP 201 responses retain their standard behavior and do not contain a `success` field.

### Retrieve Relationships

Example response from `GET /api/friendships/friends/`:

```json
[
  {
    "id": 5,
    "requester": 5,
    "requester_username": "Karadoc",
    "addressee": 6,
    "addressee_username": "Perceval",
    "status": "ACCEPTED",
    "created_at": "2026-11-09T09:32:48.625104Z",
    "is_online": true
  }
]
```

The `is_online` field is a boolean indicating the friend's
online status:

- `true`: user is ONLINE.
- `false`: user is OFFLINE.

The returned status always corresponds to the other user
in the relationship, regardless of whether the authenticated
user is the requester or the addressee.

The backend calculates this status using the `last_seen`
field of the `User` model, which is updated by the general
heartbeat (`POST /api/heartbeat/`).

A user is considered OFFLINE if:

- They have never sent a heartbeat (`last_seen` is NULL).
- Their last heartbeat was received 30 seconds ago or more.

The timeout is configurable in Django settings through
`USER_STATUS_TIMEOUT`.

The `last_seen` field is not exposed in the API response.
The frontend does not need to perform any presence calculations
and uses the `is_online` boolean directly.

The status is recalculated each time the friend list is retrieved.
The frontend must therefore refresh this list periodically
to keep the displayed status up to date.

Incoming and outgoing request lists use the same response format,
except for the `is_online` field, and only return `PENDING`
friendship requests.

Online status is only accessible for `ACCEPTED` relationships.

See [General Heartbeat](heartbeat.md) for details on
user presence management.

### Accept or Reject a Friendship Request

`POST /api/friendships/{id}/accept/`

**Success: HTTP 200**

```json
{"detail": "Demande d'amitié acceptée."}
```

`POST /api/friendships/{id}/reject/`

**Success: HTTP 200**

```json
{"detail": "Demande d'amitié refusée."}
```

**Application-level failure: HTTP 202**

Both endpoints return HTTP 202 when:

- The friendship request does not exist.
- The request has been cancelled by its sender.
- The request is no longer in the `PENDING` state.
- The authenticated user is not the recipient of the request.

```json
{
  "success": false,
  "detail": "Cette invitation n'est plus disponible."
}
```

The same response is returned for unavailable and inaccessible requests
to preserve the confidentiality of friendship relationships.

No relationship is created or modified when the decision fails.

**Frontend warning:** HTTP 202 does not indicate a successful
friendship decision. The frontend must check whether the `success`
field is explicitly set to `false` and refresh the relevant
friendship lists accordingly.

HTTP 200 responses retain their existing format and do not contain
a `success` field.

**Backend implementation:**

The decision is performed using a conditional database update
that filters on the relationship ID, the authenticated recipient
and the `PENDING` status.

The relationship status and its `updated_at` timestamp are updated
in a single SQL query, without retrieving the relationship beforehand.

If no row is updated, the API returns HTTP 202.

This prevents concurrent acceptance or rejection attempts from
processing the same pending invitation more than once.

### Cancel a Request or Remove a Friend

`DELETE /api/friendships/{id}/`

Returns **HTTP 204 No Content**, without a response body.

## Permissions

- All operations require authentication.
- Users cannot send friendship requests to themselves.
- Duplicate requests, including reverse requests, are rejected by the serializer.
- Only the recipient can accept or reject a `PENDING` request.
- Only the requester can cancel a `PENDING` request.
- Both users can remove an `ACCEPTED` relationship.
- `REJECTED` and `BLOCKED` relationships cannot be deleted through the current DELETE endpoint.
- Lists only return relationships involving the authenticated user.
- Online status is only accessible to friends whose relationship
  is `ACCEPTED`.
- Incoming and outgoing requests expose neither `is_online`
  nor `last_seen`.

**Main HTTP status codes:**

- `200`: Success.
- `201`: Created.
- `202`: Application-level failure, `success: false`
  (invalid friendship request creation or unavailable friendship decision).
- `204`: Deletion successful, no content.
- `400`: Invalid request.
- `401`: Unauthenticated.
- `403`: Missing or invalid CSRF token.
- `404`: Relationship not found or deletion not permitted
  on the DELETE endpoint.

## Testing

Unit and integration tests are implemented using Django and DRF.

The test suite covers:

- Creation of friendship requests by ID or username.
- Case-insensitive username lookup.
- Handling of leading and trailing whitespace in usernames.
- Validation of nonexistent, missing or invalid recipients.
- Prevention of simultaneous use of both identification methods.
- Validation of duplicate requests, reverse requests and self-invitations.
- Validation of existing relationships according to their status.
- Preservation of the HTTP 201 response format.
- Verification of HTTP 202 responses and the `success: false` field.
- Permissions based on users and relationship statuses.
- JWT authentication and CSRF protection.
- Creation, acceptance, rejection, cancellation and deletion.
- Handling of acceptance and rejection attempts on cancelled,
  nonexistent or already processed friendship requests.
- Verification of HTTP 202 responses for unavailable or
  inaccessible friendship decisions.
- Prevention of repeated or contradictory friendship decisions.
- Preservation of relationship status when a decision fails.
- Verification that cancelled requests are not recreated.
- Verification that successful decisions update `updated_at`.
- Preservation of `updated_at` when a decision fails.
- Authentication and CSRF protection for both friendship
  decision endpoints.
- Retrieval of friendship requests and friends in both relationship directions.
- Retrieval of friends' ONLINE/OFFLINE status.
- Identification of the friend regardless of the relationship direction.
- Handling of users who have never sent a heartbeat.
- Preservation of the friendship request response format.
- Online status privacy for `PENDING` relationships.
- Verification that no additional SQL queries are performed
  when serializing preloaded relationships.
- Verification that no N+1 queries occur when retrieving
  the friend list.

Run the tests:

```bash
cd app
make test TEST=core.tests.test_friendship_serializer
make test TEST=core.tests.test_friendship_view
make test
```

## Limitations

- The `BLOCKED` status is currently retained as a legacy value
  but is intended to be removed, as the corresponding module
  is no longer planned for implementation.
- `REJECTED` relationships remain stored in the database and
  currently prevent new friendship requests between the same users.
- ONLINE/OFFLINE status is not transmitted in real time:
  it is recalculated each time the friend list is retrieved.
- Closing the browser or losing the connection does not
  immediately change the user's status to OFFLINE.
  The backend waits for the presence timeout to expire.
- ONLINE status indicates recently confirmed presence
  on the website, rather than actual user activity
  or participation in a game.