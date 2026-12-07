# Analytics API

## Purpose

The Analytics API allows authenticated users to access their login history and retrieve a daily breakdown of their activity over a specified period.

Game statistics and game history remain accessible through the existing endpoints.

## Activity Recording

Each successful login through `POST /api/login/` generates a `LoginActivity` event containing:

- The associated user.
- The login date and time.

The following events do not generate login activity:

- Failed login attempts.
- Account registration.
- JWT token refresh.
- Session verification or restoration.
- Heartbeat.
- Logout.
- Analytics retrieval.

Events are automatically deleted when the associated user account is deleted.

Login history is recorded from the deployment of this feature onwards. Previous login events are not reconstructed.

## Activity Retrieval

### Endpoint

`GET /api/analytics/activity/`

### Authentication

- JWT authentication is required through an HttpOnly cookie.
- No CSRF token is required for this GET request.
- No user ID needs to be provided.
- Only data belonging to the authenticated user is returned.

### Parameters

| Parameter | Type | Required | Default value |
|---|---|---|---|
| `from` | YYYY-MM-DD | No | Account creation date |
| `to` | YYYY-MM-DD | No | Current date |

Both date boundaries are inclusive. Days are calculated in UTC.

### Request Examples

Complete login history:

`GET /api/analytics/activity/`

Custom date range:

`GET /api/analytics/activity/?from=2026-11-28&to=2026-12-01`

From a specific date:

`GET /api/analytics/activity/?from=2026-11-28`

Until a specific date:

`GET /api/analytics/activity/?to=2026-12-01`

Activity for a single day:

`GET /api/analytics/activity/?from=2026-11-28&to=2026-11-28`

## Responses

### HTTP 200 — Success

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

| Field | Description |
|---|---|
| `success` | Indicates whether the request was successful |
| `summary.total_logins` | Total number of logins during the specified period |
| `summary.active_days` | Number of days with at least one login |
| `activity_over_time` | Chronological list of days within the specified period |
| `date` | Date in YYYY-MM-DD format |
| `logins` | Number of logins for that day |

Days without any login activity are always included with a value of `0`.

### HTTP 200 — No Activity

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

### HTTP 202 — Invalid Parameters

An HTTP 202 response is returned in the following cases:

- Invalid date format.
- Nonexistent calendar date.
- Start date later than the end date.
- Start date earlier than the account creation date.
- End date later than the current date.

Example response for an invalid date range:

```json
{
    "success": false,
    "detail": "La période sélectionnée est invalide."
}
```

When an error is detected by the serializer, the response also includes an `errors` dictionary containing detailed validation errors.

The internal validation fields are named `from_date` and `to_date`. General validation errors may be returned under `non_field_errors`.

**Warning:** HTTP 202 is considered a successful response by `response.ok`. The frontend must therefore also check the `success` field before processing the returned data.

### HTTP 401 — Unauthenticated User

Returned when no valid JWT authentication is available.

## HTTP Status Summary

| Status | Description |
|---|---|
| 200 OK | Activity successfully retrieved |
| 202 Accepted | Invalid parameters, `success: false` |
| 401 Unauthorized | Authentication required |

## Backend Implementation

- Model: `core/models/login_activity.py`
- Serializer: `core/serializers/analytics.py`
- View: `core/views_analytics.py`
- Login activity recording: `CookieTokenObtainPairView`
- Django URL name: `analytics-activity`
- Migration: `0009_loginactivity`

A composite index on the `user` and `created_at` fields optimizes queries by user and date range.

Daily aggregation is performed directly in the database.

## Testing

The feature is covered by 22 backend tests in `core/tests/test_analytics.py`.

Run the targeted tests from `app/`:

```bash
make test TEST=core.tests.test_analytics
```

Run the tests after modifying the source code:

```bash
make retest TEST=core.tests.test_analytics
```