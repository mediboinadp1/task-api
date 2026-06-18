# Task Management API — Documentation

> Generated from handler implementations in `src/handlers/`
> Content type: `application/json` for all request and response bodies

## Base URL

```
https://{api-id}.execute-api.us-east-1.amazonaws.com/v1
```

Replace `{api-id}` with your deployed API Gateway HTTP API id. Examples below use `$BASE_URL` as a placeholder.

---

## Common Types

### Task object

All successful single-task responses return this shape:

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | UUID v4, server-generated |
| `title` | string | 1–200 characters |
| `description` | string \| null | 0–2000 characters; `null` when absent |
| `status` | enum | `pending` \| `in-progress` \| `done` |
| `priority` | enum | `low` \| `medium` \| `high` |
| `dueDate` | string \| null | ISO-8601 UTC date-time; `null` when absent |
| `createdAt` | string | ISO-8601 UTC timestamp, server-generated |
| `updatedAt` | string | ISO-8601 UTC timestamp, server-generated |

```json
{
  "id": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "status": "in-progress",
  "priority": "high",
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T14:02:00.456Z"
}
```

### Error envelope

All error responses use this structure. The HTTP status code is carried by the response status line, not the body.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      { "field": "title", "issue": "title is required" }
    ]
  }
}
```

| `code` | HTTP status | When |
|--------|-------------|------|
| `VALIDATION_ERROR` | 400 | Invalid body, query params, or malformed task id |
| `NOT_FOUND` | 404 | Valid task id with no matching task |
| `INTERNAL_ERROR` | 500 | Unhandled server error |

The `details` array is present for validation errors and omitted for simple errors like `NOT_FOUND`.

---

## Endpoints

### Create Task

**`POST /tasks`**

Create a new task. Server generates `id`, `createdAt`, and `updatedAt`.

#### Request body

| Field | Type | Required | Default | Constraints |
|-------|------|----------|---------|-------------|
| `title` | string | yes | — | 1–200 characters |
| `description` | string | no | — | max 2000 characters |
| `status` | enum | no | `pending` | `pending` \| `in-progress` \| `done` |
| `priority` | enum | no | `medium` | `low` \| `medium` \| `high` |
| `dueDate` | string | no | — | ISO-8601 date-time |

Unknown fields are rejected (strict validation). Do not send `id`, `createdAt`, or `updatedAt`.

**Example request:**

```json
{
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "priority": "high",
  "dueDate": "2026-06-30T17:00:00Z"
}
```

#### Responses

| Status | Description |
|--------|-------------|
| **201 Created** | Task created; body is the full task object |
| **400 Bad Request** | Invalid or missing fields, malformed JSON, or unknown fields |

**Example 201 response:**

```json
{
  "id": "a1b2c3d4-e5f6-4789-a012-3456789abcde",
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "status": "pending",
  "priority": "high",
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T13:34:00.123Z"
}
```

**Example 400 response:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      { "field": "title", "issue": "title is required" }
    ]
  }
}
```

#### curl

```bash
curl -s -X POST "$BASE_URL/tasks" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Write PRD",
    "description": "Draft the v1 product requirements document",
    "priority": "high",
    "dueDate": "2026-06-30T17:00:00Z"
  }'
```

---

### Get Task by ID

**`GET /tasks/{id}`**

Retrieve a single task by its id.

#### Path parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | UUID v4 |

#### Responses

| Status | Description |
|--------|-------------|
| **200 OK** | Task found; body is the full task object |
| **400 Bad Request** | Malformed id (not a valid UUID v4) |
| **404 Not Found** | Valid id format but no matching task |

**Example 400 response:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Task id must be a valid UUID v4.",
    "details": [
      { "field": "id", "issue": "invalid_format" }
    ]
  }
}
```

**Example 404 response:**

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Task not found."
  }
}
```

#### curl

```bash
curl -s "$BASE_URL/tasks/7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d"
```

---

### Update Task (Partial)

**`PATCH /tasks/{id}`**

Partially update one or more mutable fields. Omitted fields retain their previous values. At least one field must be present in the body.

#### Path parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | UUID v4 |

#### Request body

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| `title` | string | no* | 1–200 characters |
| `description` | string | no* | max 2000 characters |
| `status` | enum | no* | `pending` \| `in-progress` \| `done` |
| `priority` | enum | no* | `low` \| `medium` \| `high` |
| `dueDate` | string | no* | ISO-8601 date-time |

\*At least one field is required per request. Unknown fields are rejected.

**Example request:**

```json
{
  "status": "done"
}
```

#### Responses

| Status | Description |
|--------|-------------|
| **200 OK** | Task updated; body is the full updated task object |
| **400 Bad Request** | Empty body `{}`, invalid fields, malformed JSON, malformed id, or unknown fields |
| **404 Not Found** | Valid id format but no matching task |

**Example 200 response:**

```json
{
  "id": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "status": "done",
  "priority": "high",
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T15:00:00.789Z"
}
```

#### curl

```bash
curl -s -X PATCH "$BASE_URL/tasks/7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d" \
  -H "Content-Type: application/json" \
  -d '{ "status": "done" }'
```

---

### Delete Task

**`DELETE /tasks/{id}`**

Permanently delete a task and its list index entries.

#### Path parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | UUID v4 |

#### Responses

| Status | Description |
|--------|-------------|
| **204 No Content** | Task deleted successfully; no response body |
| **400 Bad Request** | Malformed id |
| **404 Not Found** | Valid id format but no matching task (also returned on double-delete) |

#### curl

```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  -X DELETE "$BASE_URL/tasks/7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d"
```

Expected output: `204`

---

### List / Filter Tasks

**`GET /tasks`**

List tasks with optional filtering, sorting, and cursor-based pagination.

#### Query parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `status` | enum | no | — | Filter: `pending` \| `in-progress` \| `done` |
| `priority` | enum | no | — | Filter: `low` \| `medium` \| `high` |
| `sort` | string | no | `-createdAt` | `createdAt`, `-createdAt`, `priority`, `-priority` |
| `limit` | integer | no | `25` | Page size, 1–100 |
| `cursor` | string | no | — | Opaque token from a previous response's `nextCursor` |

Filters combine with logical AND when both `status` and `priority` are provided. Unknown query parameter names are ignored.

#### Responses

| Status | Description |
|--------|-------------|
| **200 OK** | Paginated list of tasks |
| **400 Bad Request** | Invalid enum, sort, limit, cursor format, or cursor/query mismatch |

**Example 200 response:**

```json
{
  "items": [
    {
      "id": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
      "title": "Write PRD",
      "description": "Draft the v1 product requirements document",
      "status": "pending",
      "priority": "high",
      "dueDate": "2026-06-30T17:00:00Z",
      "createdAt": "2026-06-18T13:34:00.123Z",
      "updatedAt": "2026-06-18T13:34:00.123Z"
    }
  ],
  "nextCursor": "eyJmaWx0ZXJLZXkiOi...",
  "limit": 25
}
```

`nextCursor` is `null` when there are no more pages.

**Example 400 response (invalid filter):**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Query validation failed.",
    "details": [
      { "field": "status", "issue": "Invalid enum value..." }
    ]
  }
}
```

#### curl examples

List all tasks (default sort: newest first):

```bash
curl -s "$BASE_URL/tasks"
```

Filter by status:

```bash
curl -s "$BASE_URL/tasks?status=pending"
```

Filter by status and priority:

```bash
curl -s "$BASE_URL/tasks?status=pending&priority=high&sort=-createdAt&limit=10"
```

Fetch the next page using a cursor:

```bash
curl -s "$BASE_URL/tasks?cursor=eyJmaWx0ZXJLZXkiOi..."
```

---

## Handler Reference

| Method | Path | Handler |
|--------|------|---------|
| `POST` | `/tasks` | `src/handlers/create-task.ts` |
| `GET` | `/tasks/{id}` | `src/handlers/get-task.ts` |
| `PATCH` | `/tasks/{id}` | `src/handlers/update-task.ts` |
| `DELETE` | `/tasks/{id}` | `src/handlers/delete-task.ts` |
| `GET` | `/tasks` | `src/handlers/list-tasks.ts` |

---

## Notes

- **Authentication:** Not required in v1. All tasks share a single global list.
- **Strict write bodies:** `POST` and `PATCH` reject unknown fields and server-managed fields (`id`, `createdAt`, `updatedAt`).
- **Id format:** Task ids must be UUID v4. Malformed ids return `400`, not `404`.
- **Optional fields:** Absent optional fields are returned as `null` in responses (`description`, `dueDate`).
