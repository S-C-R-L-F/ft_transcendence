# General Heartbeat

The general heartbeat is used to determine a user's online status
(ONLINE/OFFLINE) on the website.

It is independent of the heartbeat used by the game module
and is not involved in game management or AFK player handling.

Authentication uses HttpOnly JWT cookies.
POST requests also require a valid CSRF token.

## Model

The `User` model contains an additional field:

| Field | Type | Description |
|---|---|---|
| `last_seen` | DateTimeField | Timestamp of the last received heartbeat |

The field accepts NULL values and is initialized to NULL
for newly registered users.

The `is_online` property of the `User` model dynamically
calculates the user's online status.

This status is not stored in the database.

## How It Works

The frontend sends a heartbeat every 10 seconds
as long as the user is authenticated.

Whenever a heartbeat is received, the backend updates
the authenticated user's `last_seen` field with the current timestamp.

The online status is determined as follows:

- ONLINE: the last heartbeat was received less than 30 seconds ago.
- OFFLINE: the last heartbeat was received 30 seconds ago or more.
- OFFLINE: no heartbeat has been received yet (`last_seen` is NULL).

The presence timeout is configurable in Django settings:

```python
USER_STATUS_TIMEOUT = 30
```

The status is recalculated each time the `is_online` property is accessed.

No cleanup service is required to change a user's status to OFFLINE.

## API Endpoint

| Method | Endpoint | Description | Success |
|---|---|---|---|
| POST | `/api/heartbeat/` | Update the authenticated user's presence | 204 |

### Send a Heartbeat

`POST /api/heartbeat/`

No parameters or request body are required.

The user is automatically identified through their JWT cookie.

Success: **HTTP 204 No Content**, without a response body.

**Frontend warning:** the response does not contain JSON.
Do not call `response.json()` on a 204 response.

### HTTP Status Codes

| Code | Description |
|---|---|
| 204 | Heartbeat received, presence updated |
| 401 | Missing, invalid or expired authentication |
| 403 | Missing or invalid CSRF token |
| 405 | HTTP method not allowed |

## Frontend Integration

The general heartbeat must be managed globally,
regardless of the page currently accessed by the user.

Expected behavior:

- Send an initial heartbeat as soon as the user is authenticated.
- Send subsequent heartbeats every 10 seconds.
- Maintain the heartbeat loop while navigating through the website.
- Avoid creating multiple heartbeat loops within the same browser tab.
- Stop the heartbeat loop upon logout.
- Use the existing access token refresh mechanism.

The heartbeat requires:

- Sending JWT cookies (`credentials: "include"`).
- The `X-CSRFToken` header containing a valid CSRF token.

There is no need to provide a user ID, an online status
or a party ID.

### Friend List

Friends' online status is accessible through:

`GET /api/friendships/friends/`

Each accepted relationship contains an additional field:

```json
{
  "is_online": true
}
```

This field always refers to the other user in the relationship.

The frontend uses this boolean directly to display
the friend's ONLINE/OFFLINE status.

The friend list must be refreshed periodically
to keep the displayed statuses up to date.

See [Friendship](friendship.md) for the complete response format.

## Distinction Between the Two Heartbeats

The two endpoints have different responsibilities.

| | General Heartbeat | Game Heartbeat |
|---|---|---|
| Endpoint | `/api/heartbeat/` | `/api/parties/{id}/heartbeat/` |
| Purpose | Website presence | In-game presence |
| Associated model | User | Party |
| Frequency | Every 10 seconds | Game-specific frequency |
| Execution | Throughout the authenticated session | Only during a game or while in a lobby |
| AFK management | No | Yes |
| Cleanup service | Not involved | Involved |

When a user joins a game, both heartbeats operate in parallel.

The general heartbeat does not replace the game heartbeat.

In-game presence management, AFK handling and the cleanup
service remain unchanged.

A user can therefore be ONLINE on the website while being
considered absent from their game.

## Permissions

- The heartbeat requires authentication.
- The heartbeat requires a valid CSRF token.
- Users can only update their own presence.
- Any user ID provided in the request body is ignored.
- Online status is exposed in the friend list only
  for `ACCEPTED` relationships.
- The `last_seen` field is not exposed in the friend list.

## Performance

The general heartbeat performs a single application-level SQL
query to update the `last_seen` field, excluding authentication queries.

The update is performed using `QuerySet.update()`,
which avoids modifying the `updated_at` field of the `User` model.

Calculating the `is_online` property does not require any
additional SQL queries when the user has already been loaded.

Friend list retrieval uses `select_related()` to load
the users associated with each relationship.

Adding online status therefore does not introduce N+1 queries
when retrieving the friend list.

## Testing

Unit and integration tests are implemented using Django and DRF.

The test suite covers:

- Handling of a NULL `last_seen` field.
- ONLINE/OFFLINE status calculation.
- Verification of presence timeout boundary conditions.
- Compliance with the configurable timeout in Django settings.
- Initialization and update of the `last_seen` field.
- Preservation of the `updated_at` field.
- User isolation during presence updates.
- Verification of allowed HTTP methods.
- JWT authentication and CSRF protection.
- Rejection of expired access tokens.
- Retrieval of online status in the friend list.
- Online status privacy for pending friendship requests.
- Verification that no N+1 queries occur.
- Independence of the general heartbeat from the game lobby.
- Complete OFFLINE, ONLINE, OFFLINE, ONLINE presence cycle.

Run the tests:

```bash
cd app
make test TEST=core.tests.test_user_presence
make test TEST=core.tests.test_user_presence_api
make test TEST=core.tests.test_friendship_serializer
make test TEST=core.tests.test_friendship_view
make test
```

## Limitations

- ONLINE status indicates recently confirmed presence
  on the website, rather than actual user activity.
- Logging out, closing the browser or losing the connection
  does not immediately change the user's status to OFFLINE.
  The presence timeout must expire.
- Browsers may throttle JavaScript timers
  when a tab is running in the background.
- Multiple open browser tabs may simultaneously send
  heartbeats for the same user.
- Online status is not transmitted in real time.
  It is recalculated each time the friend list is retrieved.