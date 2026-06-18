# User Stories — Task Management API (v1)

> Derived from `prd.md`

---

## Create a new task

**As a** developer integrating task tracking into my application  
**I want** to create a task via `POST /tasks`  
**So that** I can persist new work items with title, description, status, priority, and an optional due date

### Acceptance Criteria

- [ ] `POST /tasks` with a valid JSON body and required `title` returns `201 Created`
- [ ] Response body includes the full task object with server-generated `id`, `createdAt`, and `updatedAt`
- [ ] When `status` is omitted, the task is created with `status: "pending"`
- [ ] When `priority` is omitted, the task is created with `priority: "medium"`
- [ ] Optional fields (`description`, `dueDate`) are persisted when provided; when absent they are returned as `null` in API responses
- [ ] `dueDate` is accepted only as a valid ISO-8601 date-time string

### Edge Cases

- Empty or missing `title` → `400` with `VALIDATION_ERROR` and field-level details
- `title` longer than 200 characters → `400` with `VALIDATION_ERROR`
- `description` longer than 2000 characters → `400` with `VALIDATION_ERROR`
- Invalid `status` or `priority` enum value → `400` with `VALIDATION_ERROR`
- Client sends `id`, `createdAt`, or `updatedAt` (or any unknown field) in the request body → request is rejected with `400 VALIDATION_ERROR` (strict body validation); no state is created

### Size: M

---

## Retrieve a single task

**As a** developer integrating task tracking into my application  
**I want** to fetch one task by id via `GET /tasks/{id}`  
**So that** I can display or process the current state of a specific task

### Acceptance Criteria

- [ ] `GET /tasks/{id}` for an existing task returns `200 OK` with the full task object
- [ ] Response includes all task fields: `id`, `title`, `description`, `status`, `priority`, `dueDate`, `createdAt`, `updatedAt`
- [ ] `GET /tasks/{id}` for a non-existent id returns `404 Not Found` with structured error body (`code: "NOT_FOUND"`)

### Edge Cases

- Malformed task id (not a valid UUID) → `400 VALIDATION_ERROR`
- Well-formed id with no matching task → `404 Not Found` with `NOT_FOUND` error code
- Task exists but has no `dueDate` → `dueDate` is returned as `null` (never omitted)

### Size: S

---

## List tasks with pagination

**As a** developer integrating task tracking into my application  
**I want** to list tasks via `GET /tasks` with cursor-based pagination  
**So that** I can retrieve large task sets without loading everything at once

### Acceptance Criteria

- [ ] `GET /tasks` with no query parameters returns `200 OK` with an `items` array, `limit`, and `nextCursor`
- [ ] Default page size is 25 tasks when `limit` is not specified
- [ ] `limit` accepts values up to 100; values above 100 are rejected with `400`
- [ ] When more results exist, `nextCursor` is a non-null opaque token usable on the next request
- [ ] When no more results exist, `nextCursor` is `null`
- [ ] Passing a valid `cursor` from a previous response returns the next page without duplicates or gaps

### Edge Cases

- Empty task collection → `200 OK` with `items: []` and `nextCursor: null`
- Invalid or expired `cursor` → `400` with `VALIDATION_ERROR`
- `limit` of `0` or negative value → `400` with `VALIDATION_ERROR`

### Size: M

---

## Fully replace a task

**As a** developer integrating task tracking into my application  
**I want** to replace all mutable fields of a task via `PUT /tasks/{id}`  
**So that** I can overwrite a task’s content and metadata in one request

### Acceptance Criteria

- [ ] `PUT /tasks/{id}` with a valid body returns `200 OK` and the updated task object
- [ ] All mutable fields (`title`, `description`, `status`, `priority`, `dueDate`) are replaced by the request payload; optional fields omitted from the body are cleared to `null`
- [ ] `updatedAt` is refreshed on successful update
- [ ] `id` and `createdAt` remain unchanged after a full replace
- [ ] Non-existent task id → `404 Not Found`

### Edge Cases

- Missing required `title` in PUT body → `400` with `VALIDATION_ERROR`
- Invalid enum values or field length violations → `400` with structured error details
- Client attempts to set server-managed fields (`id`, `createdAt`, `updatedAt`) or any unknown field → request is rejected with `400 VALIDATION_ERROR`; stored task is not corrupted

### Size: M

---

## Partially update a task

**As a** developer integrating task tracking into my application  
**I want** to update one or more fields via `PATCH /tasks/{id}`  
**So that** I can change task state (e.g. mark done) without sending the full resource

### Acceptance Criteria

- [ ] `PATCH /tasks/{id}` with a subset of mutable fields returns `200 OK` and the updated task
- [ ] Only fields present in the request body are changed; omitted fields retain their previous values
- [ ] Updating `status` to `done` (or any valid status) succeeds and returns the updated task
- [ ] `updatedAt` is refreshed on successful partial update
- [ ] Non-existent task id → `404 Not Found`

### Edge Cases

- Empty PATCH body `{}` → `400 VALIDATION_ERROR` (at least one mutable field is required)
- Invalid partial field values (e.g. `status: "closed"`) → `400` with `VALIDATION_ERROR`
- PATCH after task was deleted → `404 Not Found`

### Size: M

---

## Delete a task

**As a** developer integrating task tracking into my application  
**I want** to delete a task via `DELETE /tasks/{id}`  
**So that** completed or obsolete tasks can be removed from the shared task list

### Acceptance Criteria

- [ ] `DELETE /tasks/{id}` for an existing task returns `204 No Content`
- [ ] After deletion, `GET /tasks/{id}` returns `404 Not Found`
- [ ] Deleted task no longer appears in `GET /tasks` list results
- [ ] Non-existent task id → `404 Not Found`

### Edge Cases

- Deleting the same task twice → second request returns `404 Not Found`
- Delete followed immediately by update on same id → `404 Not Found` on update

### Size: S

---

## Filter tasks by status

**As a** developer integrating task tracking into my application  
**I want** to filter the task list by `status`  
**So that** I can show only pending, in-progress, or done work

### Acceptance Criteria

- [ ] `GET /tasks?status=pending` returns only tasks with `status: "pending"`
- [ ] `GET /tasks?status=in-progress` returns only tasks with `status: "in-progress"`
- [ ] `GET /tasks?status=done` returns only tasks with `status: "done"`
- [ ] Filter works correctly with pagination (`limit`, `cursor`)
- [ ] Invalid `status` query value → `400` with `VALIDATION_ERROR`

### Edge Cases

- Filter matches zero tasks → `200 OK` with `items: []` and appropriate `nextCursor`
- Unknown status value (e.g. `status=archived`) → `400` with field-level error details

### Size: S

---

## Filter tasks by priority

**As a** developer integrating task tracking into my application  
**I want** to filter the task list by `priority`  
**So that** I can focus on high-priority work first

### Acceptance Criteria

- [ ] `GET /tasks?priority=low` returns only tasks with `priority: "low"`
- [ ] `GET /tasks?priority=medium` returns only tasks with `priority: "medium"`
- [ ] `GET /tasks?priority=high` returns only tasks with `priority: "high"`
- [ ] Filter works correctly with pagination (`limit`, `cursor`)
- [ ] Invalid `priority` query value → `400` with `VALIDATION_ERROR`

### Edge Cases

- Filter matches zero tasks → `200 OK` with empty `items` array
- Case-sensitive enum enforcement (e.g. `High` vs `high`) → invalid values return `400`

### Size: S

---

## Filter tasks by status and priority together

**As a** developer integrating task tracking into my application  
**I want** to combine `status` and `priority` filters on list requests  
**So that** I can query precise subsets such as high-priority pending tasks

### Acceptance Criteria

- [ ] `GET /tasks?status=pending&priority=high` returns only tasks matching both filters
- [ ] Combined filters apply as logical AND (intersection), not OR
- [ ] Combined filters work with sorting and pagination parameters
- [ ] If either `status` or `priority` has an invalid value → `400` with structured validation error

### Edge Cases

- Valid filters but no matching tasks → `200 OK` with `items: []`
- Only one filter param provided → behaves as single-filter query (no error)

### Size: S

---

## Sort task list results

**As a** developer integrating task tracking into my application  
**I want** to sort listed tasks by `createdAt` or `priority`  
**So that** I can present tasks in a predictable order in my client UI

### Acceptance Criteria

- [ ] Default sort when `sort` is omitted is `-createdAt` (newest first)
- [ ] `sort=createdAt` and `sort=-createdAt` order results ascending and descending by creation time
- [ ] `sort=priority` and `sort=-priority` order results by priority using a documented fixed order (`high` > `medium` > `low` when descending)
- [ ] Sorting works together with status/priority filters and pagination

### Edge Cases

- Invalid `sort` field (e.g. `sort=title`) → `400` with `VALIDATION_ERROR`
- Sorting with empty result set → `200 OK` with `items: []`

### Size: M

---

## Receive structured validation errors on write requests

**As a** developer integrating task tracking into my application  
**I want** invalid create/update payloads to return `400` with a consistent error shape  
**So that** my client can display actionable validation feedback to users

### Acceptance Criteria

- [ ] Malformed or invalid POST/PUT/PATCH bodies return `400 Bad Request`
- [ ] Error response matches `{ "error": { "code", "message", "details" } }` format
- [ ] `code` is `VALIDATION_ERROR` for client input problems
- [ ] `details` includes per-field issues (e.g. `field`, `issue`) where applicable
- [ ] All field-level validation failures in one request are returned together in the `details[]` array (not just the first)

### Edge Cases

- Missing required `title` on create → `400` with detail pointing at `title`
- Invalid enum on PATCH → `400` with detail for the offending field
- Non-JSON or unparseable body → `400` with descriptive `VALIDATION_ERROR` message

### Size: M

---

## Receive not-found errors for missing tasks

**As a** developer integrating task tracking into my application  
**I want** requests for non-existent tasks to return `404` with a structured error  
**So that** my client can distinguish missing resources from validation or server failures

### Acceptance Criteria

- [ ] `GET /tasks/{id}`, `PUT /tasks/{id}`, `PATCH /tasks/{id}`, and `DELETE /tasks/{id}` return `404` when the id does not exist
- [ ] Error body uses `code: "NOT_FOUND"` and a clear human-readable `message`
- [ ] `404` responses do not leak internal implementation details

### Edge Cases

- Id format is valid but task was deleted → `404 Not Found`
- Malformed id (not a valid UUID) → `400 VALIDATION_ERROR`, not `404`
- Repeated not-found requests for the same id → consistent `404` behavior

### Size: S

---

## Receive validation errors for invalid list query parameters

**As a** developer integrating task tracking into my application  
**I want** invalid list query parameters to be rejected with `400`  
**So that** my client fails fast instead of silently returning incorrect result sets

### Acceptance Criteria

- [ ] Invalid `status`, `priority`, `sort`, `limit`, or `cursor` values return `400 Bad Request`
- [ ] Error response uses structured format with `code: "VALIDATION_ERROR"`
- [ ] Error message identifies which query parameter failed validation

### Edge Cases

- Unknown query parameter names are ignored (documented behavior); only known parameters with invalid values return `400`
- `limit=101` (above max) → `400` with validation details

### Size: S

---

## Handle rate limiting gracefully

**As a** developer integrating task tracking into my application  
**I want** throttled requests to return `429` with a clear error code  
**So that** my client can back off and retry without treating throttling as a server crash

### Acceptance Criteria

- [ ] When API Gateway rate limits are exceeded, the API returns `429 Too Many Requests`
- [ ] Error body includes `code: "RATE_LIMITED"` and a descriptive `message`
- [ ] Successful requests under the limit are unaffected

### Edge Cases

- Burst traffic above configured threshold → some requests succeed, excess returns `429`
- Client retries after backoff → requests succeed once under the limit again

### Size: S

---

## Receive structured errors for unexpected server failures

**As a** developer integrating task tracking into my application  
**I want** unhandled server errors to return `500` with a generic structured error  
**So that** my client can log failures and show a safe message without exposing internals

### Acceptance Criteria

- [ ] Unhandled internal failures return `500 Internal Server Error`
- [ ] Error body uses `code: "INTERNAL_ERROR"` and a generic, non-sensitive `message`
- [ ] Response does not expose stack traces, internal paths, or database details

### Edge Cases

- Transient downstream failure (e.g. DynamoDB timeout) → `500` with `INTERNAL_ERROR`; retriable by client policy
- Same failing condition on retry → consistent error shape for observability

### Size: S
