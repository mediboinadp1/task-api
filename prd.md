# Product Requirements Document — Task Management API (v1)

> Status: Draft for review
> Last updated: 2026-06-18
> Source: Derived from `requirements-raw.md`

## 0. Assumptions

These were not fully specified in the raw requirements and have been resolved with sensible defaults. Flag any you disagree with.

- **No auth in v1 → single shared task list.** All tasks live in one global collection with no per-user separation. The data model reserves an `ownerId` concept so per-user scoping can be added without a breaking migration when authentication ships.
- **Priority values:** `low`, `medium`, `high`.
- **Status values:** `pending`, `in-progress`, `done`.
- **Core fields plus** an optional `dueDate` and server-managed `createdAt` / `updatedAt` timestamps.
- **Deployment:** single AWS region (`us-east-1`).
- **Performance target** is measured at p95 unless otherwise noted.

---

## 1. Problem Statement

People and small teams managing work today rely on ad-hoc tools (notes apps, spreadsheets, scattered messages) that lack a structured, programmatic way to track tasks and their state. There is no lightweight, fast, API-first backend that other applications (web, mobile, CLI, integrations) can build on to create and track tasks with consistent status and priority semantics.

This API solves that by providing a simple, reliable, low-latency REST backend for creating and managing tasks. It removes the need for each client application to reinvent task storage, state transitions, and filtering, and gives developers a predictable contract to integrate against.

**Primary user (v1):** developers integrating task tracking into their own application or workflow.
**End beneficiary:** anyone tracking tasks/todos through a client built on this API.

---

## 2. Success Criteria

Measurable, testable outcomes for v1:

| # | Criterion | Target | How it's measured |
|---|-----------|--------|-------------------|
| SC-1 | Full CRUD works end to end | 100% of CRUD operations succeed against the deployed API | Automated integration test suite passing in CI |
| SC-2 | Read latency | p95 < 200ms, p99 < 400ms for `GET` endpoints under nominal load | Load test (e.g. k6/Artillery) report |
| SC-3 | Write latency | p95 < 250ms for `POST`/`PUT`/`PATCH`/`DELETE` | Load test report |
| SC-4 | Concurrency | Sustains ≥ 1000 concurrent users with error rate < 1% | Load test at 1000 VUs |
| SC-5 | Filtering correctness | Filtering by status and/or priority returns exactly the matching set | Automated tests covering filter combinations |
| SC-6 | Availability | ≥ 99.9% monthly availability of the API | CloudWatch synthetics / uptime monitor |
| SC-7 | Input validation | 100% of malformed requests rejected with `400` and a descriptive error | Contract/validation test suite |

---

## 3. Functional Requirements

### 3.1 Task entity
- **FR-1** A task has: `id`, `title`, `description`, `status`, `priority`, `dueDate` (optional), `createdAt`, `updatedAt`.
- **FR-2** `title` is required (1–200 chars). `description` is optional (0–2000 chars).
- **FR-3** `status` is one of `pending`, `in-progress`, `done`. Defaults to `pending` on creation.
- **FR-4** `priority` is one of `low`, `medium`, `high`. Defaults to `medium` on creation.
- **FR-5** `dueDate`, if present, is an ISO-8601 date-time string.
- **FR-6** `id`, `createdAt`, `updatedAt` are server-generated and immutable by clients.

### 3.2 Operations
- **FR-7 Create** a task via `POST /tasks`.
- **FR-8 Read one** task via `GET /tasks/{id}`.
- **FR-9 List** tasks via `GET /tasks` with filtering, pagination, and sorting.
- **FR-10 Update** a task via `PUT /tasks/{id}` (full replace) and `PATCH /tasks/{id}` (partial update).
- **FR-11 Delete** a task via `DELETE /tasks/{id}`.

### 3.3 Filtering, sorting, pagination
- **FR-12** List supports filtering by `status` and by `priority` (independently or combined).
- **FR-13** List supports sorting by `createdAt` (default, descending) and `priority`.
- **FR-14** List is paginated using a `limit` (default 25, max 100) and an opaque `cursor` token for the next page.

### 3.4 Validation & errors
- **FR-15** Invalid enum values, missing required fields, or malformed bodies return `400` with a structured error.
- **FR-16** Requests for a non-existent task id return `404`.
- **FR-17** Attempts to set server-managed fields (`id`, timestamps) are ignored or rejected, never silently corrupt state.

---

## 4. Non-Functional Requirements

### 4.1 Performance
- **NFR-1** Read latency p95 < 200ms, p99 < 400ms (SC-2).
- **NFR-2** Write latency p95 < 250ms (SC-3).

### 4.2 Scalability
- **NFR-3** Support ≥ 1000 concurrent users with < 1% error rate (SC-4).
- **NFR-4** Architecture must scale horizontally without manual intervention — serverless auto-scaling (Lambda concurrency + DynamoDB on-demand capacity).

### 4.3 Availability & reliability
- **NFR-5** ≥ 99.9% monthly availability (SC-6).
- **NFR-6** Durable storage with point-in-time recovery enabled on the data store.

### 4.4 Security
- **NFR-7** All traffic over HTTPS/TLS only.
- **NFR-8** Input validation and output encoding to prevent injection / malformed data.
- **NFR-9** Per-client rate limiting / throttling at the API Gateway layer to protect against abuse.
- **NFR-10** No authentication in v1 (explicit decision); design must not preclude adding token-based auth (e.g. Cognito/JWT) and per-user data scoping in v2.
- **NFR-11** Least-privilege IAM: Lambda functions get scoped access only to the specific DynamoDB table/actions they need.

### 4.5 Observability & operability
- **NFR-12** Structured request/response logging (no sensitive data) to CloudWatch.
- **NFR-13** Metrics for latency, error rate, and throughput; alarms on SLO breaches.
- **NFR-14** Infrastructure defined as code (e.g. SAM/CDK/Serverless Framework) for repeatable deploys.

---

## 5. Scope

### 5.1 In scope (v1)
- CRUD for tasks (create, read-one, list, update, delete).
- Filtering by status and priority; sorting by createdAt and priority; cursor pagination.
- Serverless deployment on AWS (API Gateway + Lambda + DynamoDB), single region.
- Input validation, structured errors, logging, metrics, and rate limiting.
- Single shared task collection (no per-user separation).

### 5.2 Out of scope (v1) — explicitly deferred
- **Authentication & authorization** (planned v2).
- **Per-user / multi-tenant data isolation** (enabled by the `ownerId` design, implemented in v2).
- Sub-tasks, dependencies, recurring tasks.
- Tags/labels, attachments, comments, reminders/notifications.
- Bulk operations and full-text search.
- Multi-region / global replication.
- Web or mobile UI (this is an API-only deliverable).

---

## 6. API Contract

Base URL (example): `https://{api-id}.execute-api.us-east-1.amazonaws.com/v1`
Content type: `application/json` for all requests and responses.

### 6.1 Task object
```json
{
  "id": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "status": "in-progress",
  "priority": "high",
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00Z",
  "updatedAt": "2026-06-18T14:02:00Z"
}
```

### 6.2 Endpoints

#### Create — `POST /tasks`
Request:
```json
{
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "priority": "high",
  "dueDate": "2026-06-30T17:00:00Z"
}
```
- `title` required; `status` defaults to `pending`; `priority` defaults to `medium`.
- **201 Created** → returns the full task object.
- **400 Bad Request** → validation error.

#### Get one — `GET /tasks/{id}`
- **200 OK** → task object.
- **404 Not Found** → unknown id.

#### List — `GET /tasks`
Query parameters:

| Param | Type | Description |
|-------|------|-------------|
| `status` | enum | Filter: `pending` \| `in-progress` \| `done` |
| `priority` | enum | Filter: `low` \| `medium` \| `high` |
| `sort` | string | `createdAt` (default) \| `priority`; prefix `-` for descending (default `-createdAt`) |
| `limit` | int | Page size, default 25, max 100 |
| `cursor` | string | Opaque pagination token from a previous response |

Response — **200 OK**:
```json
{
  "items": [ { "id": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d", "title": "Write PRD", "status": "in-progress", "priority": "high", "...": "..." } ],
  "nextCursor": "eyJwayI6...",
  "limit": 25
}
```
`nextCursor` is `null` when there are no more pages.

#### Full update — `PUT /tasks/{id}`
- Replaces all mutable fields. Server-managed fields ignored.
- **200 OK** → updated task. **400** validation. **404** unknown id.

#### Partial update — `PATCH /tasks/{id}`
Request (any subset of mutable fields):
```json
{ "status": "done" }
```
- **200 OK** → updated task. **400** validation. **404** unknown id.

#### Delete — `DELETE /tasks/{id}`
- **204 No Content** on success. **404** unknown id.

### 6.3 Error format
All errors share a consistent shape:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "priority must be one of: low, medium, high",
    "details": [ { "field": "priority", "issue": "invalid_enum_value" } ]
  }
}
```

| HTTP status | `code` examples | When |
|-------------|-----------------|------|
| 400 | `VALIDATION_ERROR` | Malformed body, bad enum, missing required field |
| 404 | `NOT_FOUND` | Task id does not exist |
| 429 | `RATE_LIMITED` | Throttled by API Gateway |
| 500 | `INTERNAL_ERROR` | Unhandled server error |

---

## 7. Open Questions / Follow-ups

- Confirm whether v1 truly needs zero auth, or a minimal API key for basic abuse protection.
- Confirm region and any data-residency constraints.
- Decide whether `priority` sorting should use a fixed order (`high` > `medium` > `low`).
- Confirm retention policy / whether deleted tasks should be soft-deleted for auditability.
