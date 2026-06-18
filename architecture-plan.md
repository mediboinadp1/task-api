# Architecture Plan — Task Management API (v1)

> Status: Design for review (no code yet)
> Source: [prd.md](prd.md), [user-stories.md](user-stories.md), [data-model.md](data-model.md), and the architecture decisions agreed in chat
> Last updated: 2026-06-18

This plan turns the agreed decisions into a concrete, buildable architecture. It does not include application code. Implementation begins only after sign-off.

---

## 1. System Overview

A serverless, single-region REST API on AWS. Clients call an API Gateway HTTP API, which invokes a single Lambda function (internal router) that validates input, applies task business logic, and reads/writes a DynamoDB `Tasks` table. The table stores one canonical task item plus duplicate list-index items per task so every documented filter/sort path is served by a `Query`, not a `Scan`. WAF provides per-IP abuse protection; CloudWatch provides logs, metrics, and alarms.

Design pillars, traceable to [prd.md](prd.md):
- **Latency (NFR-1/2):** HTTP API + single warm Lambda + single-`Query` DynamoDB access patterns (no scans).
- **Scale & availability (NFR-3/4/5):** Lambda auto-scaling, DynamoDB on-demand, multi-AZ by default.
- **No auth in v1 (NFR-10):** single shared task list; identity-bearing concerns deferred to v2.
- **Consistent contract (PRD 6.3):** all validation and error shaping owned in-Lambda.

```mermaid
flowchart LR
  Client["API Client (web / mobile / CLI)"]
  WAF["AWS WAF (per-IP rate rule)"]
  APIGW["API Gateway HTTP API (stage throttle)"]
  Lambda["Lambda: task-api handler (router + validation + logic)"]
  DDB["DynamoDB: Tasks table"]
  GSI1["GSI_createdAt"]
  GSI2["GSI_priority"]
  CW["CloudWatch (logs / metrics / alarms)"]

  Client -->|HTTPS| WAF
  WAF --> APIGW
  APIGW -->|proxy event| Lambda
  Lambda -->|GetItem / PutItem / UpdateItem / DeleteItem| DDB
  Lambda -->|Query| GSI1
  Lambda -->|Query| GSI2
  DDB -.->|projects to| GSI1
  DDB -.->|projects to| GSI2
  Lambda -->|structured logs / metrics| CW
  APIGW -->|access logs| CW
```

```mermaid
sequenceDiagram
  participant C as Client
  participant G as API Gateway
  participant L as Lambda Handler
  participant V as Validator
  participant S as Task Service
  participant D as DynamoDB

  C->>G: GET /tasks?status=pending&priority=high&sort=-createdAt
  G->>L: proxy event
  L->>V: validate query params
  V-->>L: ok (normalized filter + sort + limit + cursor)
  L->>S: listTasks(filter, sort, page)
  S->>D: Query GSI_createdAt (PK=status#pending#priority#high)
  D-->>S: items + LastEvaluatedKey
  S-->>L: items + nextCursor
  L-->>G: 200 OK { items, nextCursor, limit }
  G-->>C: 200 OK
```

---

## 2. Component Breakdown

Four layers: API, business logic, data, infrastructure.

### 2.1 API Layer
- **AWS WAF** — per-IP rate-based protection in front of the gateway.
- **API Gateway HTTP API** — routing, TLS termination, global stage throttle (rate + burst), access logging.

### 2.2 Business Logic Layer (single Lambda)
- **Router** — maps `{method, path}` to a handler.
- **Validator** — JSON Schema / zod validation of bodies and query params; produces the PRD error envelope.
- **Task Service** — task lifecycle logic (defaults, timestamps, immutable-field enforcement, status/priority rules).
- **Repository** — DynamoDB access: key construction, GSI selection, cursor encode/decode, retry/backoff.
- **Error Mapper** — converts thrown errors into `{ error: { code, message, details } }` + HTTP status.

### 2.3 Data Layer
- **DynamoDB `Tasks` table** — source of truth, plus duplicate `TASK_INDEX` items projected into two GSIs for filter+sort access patterns. Detailed schema lives in [data-model.md](data-model.md).

### 2.4 Infrastructure Layer
- **AWS SAM template** — declares all resources (IaC, NFR-14).
- **IAM roles** — least-privilege Lambda execution role (NFR-11).
- **CloudWatch** — logs, metrics, alarms (NFR-12/13).

---

## 3. Component Detail: Responsibility / Interface / Dependencies

### 3.1 WAF
- **Responsibility:** per-IP rate-based rule for abuse protection (v1 stand-in for "per-client"); block obviously malicious patterns.
- **Interface:** Web ACL associated with the API Gateway stage.
- **Dependencies:** API Gateway stage ARN.

### 3.2 API Gateway HTTP API
- **Responsibility:** TLS, routing to Lambda, stage-level throttling, access logs. Routes: `POST /tasks`, `GET /tasks`, `GET /tasks/{id}`, `PUT /tasks/{id}`, `PATCH /tasks/{id}`, `DELETE /tasks/{id}`.
- **Interface:** HTTPS in; Lambda proxy integration out (payload v2.0).
- **Dependencies:** Lambda function ARN + invoke permission; WAF Web ACL.

### 3.3 Router (in Lambda)
- **Responsibility:** dispatch proxy event to the correct handler; return `405` for unsupported methods on a known path.
- **Interface:** `handler(event) -> response`.
- **Dependencies:** Validator, Task Service, Error Mapper.

### 3.4 Validator
- **Responsibility:** enforce FR-2..FR-6 and list query rules; reject malformed JSON, bad enums, out-of-range `limit`, bad `sort`, `Content-Type` checks.
- **Interface:** `validateCreate/validateUpdate/validatePatch/validateListQuery(input) -> normalized | throws ValidationError`.
- **Dependencies:** schema definitions; UUID/date utilities.

### 3.5 Task Service
- **Responsibility:** apply defaults (`status=pending`, `priority=medium`), generate `id` (UUID v4) + `createdAt`/`updatedAt`, enforce immutable server-managed fields (FR-6/FR-17), define PUT vs PATCH semantics, map sort to a GSI.
- **Interface:** `create`, `getById`, `list`, `replace`, `patch`, `delete`.
- **Dependencies:** Repository, clock, UUID generator (`crypto.randomUUID()`).

### 3.6 Repository
- **Responsibility:** build keys + `filterKey`, choose GSI by sort field, encode/decode cursor (base64 `LastEvaluatedKey`) bound to the query signature, retry on throttling with backoff.
- **Interface:** `putTask`, `getTask`, `queryTasks`, `updateTask`, `deleteTask`.
- **Dependencies:** AWS SDK DynamoDB client; table/index names from env.

### 3.7 Error Mapper
- **Responsibility:** single place that turns domain errors into the PRD envelope + status (`400/404/405/415/429/500`).
- **Interface:** `toHttpResponse(error) -> { statusCode, body }`.
- **Dependencies:** none.

### 3.8 DynamoDB Tasks Table
- **Responsibility:** durable storage; serve all read patterns via single `Query`s.
- **Interface:** key schema below.
- **Dependencies:** none (source of truth).

---

## 4. AWS Services Selected (with rationale)

- **API Gateway HTTP API** — chosen over REST API for ~lower latency and cost to protect p95 < 200ms (NFR-1). Trade-off: no gateway request-validation models or API-key usage plans; we accept this because validation is owned in-Lambda for a consistent error envelope, and there is no client identity in v1 anyway.
- **AWS Lambda (single function, Node.js/TypeScript)** — single monolith handler minimizes cold-start surface (one warm pool) vs many micro-functions; Node has low cold-start latency and fast iteration. Reserved concurrency guards the error-rate SLO; provisioned concurrency is the p99 escape hatch if needed.
- **DynamoDB (on-demand) + 2 GSIs** — single-digit-ms reads, serverless auto-scaling (NFR-3/4), point-in-time recovery (NFR-6). On-demand absorbs spiky load with minimal capacity tuning. Trade-off: write amplification from duplicate index items and possible hot partitions (`ALL`, common status/priority filters), both monitored in v1 and shardable later.
- **AWS WAF** — per-IP rate-based protection, the only meaningful "per-client" limit possible without identity in v1.
- **CloudWatch** — logs/metrics/alarms for latency, error rate, throttling (NFR-12/13).
- **AWS SAM** — smallest-footprint IaC for exactly this Lambda + HTTP API + DynamoDB stack (NFR-14). CDK is overkill at this size; Serverless Framework adds a third-party dependency.
- **IAM (least privilege)** — Lambda role scoped to the specific table + index ARNs and the exact actions used (NFR-11).

### Data model (single-table design)

- **Base table:** `pk = TASK#{id}`, `sk = META` for the canonical item.
- **Index rows:** each task also writes four `TASK_INDEX` items, one each for `ALL`, status-only, priority-only, and status+priority query scopes.
- **`filterKey` attribute:** one of `ALL`, `S#<status>`, `P#<priority>`, `S#<status>#P#<priority>`.
- **`GSI_CreatedAt`:** `PK = filterKey`, `SK = skCreated` (`createdAt#id`). Serves no-filter, status-only, priority-only, and combined filters sorted by `createdAt`.
- **`GSI_Priority`:** `PK = filterKey`, `SK = skPriority` (`priorityRank#createdAt#id`). Serves the same filters sorted by `priority`, with `createdAt#id` as deterministic tie-breaker.

This guarantees every documented read path in [user-stories.md](user-stories.md) is a single `Query` with no scan. See [data-model.md](data-model.md) for the full key schema, attributes, access-pattern mapping, and example items.

---

## 5. API Endpoint Design

Base URL: `https://{api-id}.execute-api.us-east-1.amazonaws.com/v1`. Content type `application/json`.

### Task object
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
Resolution of prior contract gaps: optional absent fields (`dueDate`) are returned as `null` (not omitted) for a stable shape.

### POST /tasks
- **Request:** `{ "title", "description?", "priority?", "status?", "dueDate?" }` (`title` required).
- **201:** full task object. **400:** `VALIDATION_ERROR`. **415:** non-JSON body.

### GET /tasks/{id}
- **200:** task object. **400:** `VALIDATION_ERROR` (malformed id format). **404:** `NOT_FOUND` (valid id, absent).

### GET /tasks
- **Query:** `status`, `priority`, `sort` (`createdAt` default desc, or `priority`; `-` prefix for desc), `limit` (default 25, max 100), `cursor`.
- **200:** `{ "items": [...], "nextCursor": string|null, "limit": number }`.
- **400:** invalid enum/sort/limit/cursor, or cursor whose signature does not match current filter+sort.

### PUT /tasks/{id}
- **Request:** full mutable field set; omitted optional fields are cleared to `null`; unknown or server-managed fields are rejected with `400` (strict body validation).
- **200:** updated task. **400** validation. **404** unknown id.

### PATCH /tasks/{id}
- **Request:** any subset of mutable fields; empty body `{}` -> `400` `VALIDATION_ERROR` (resolves prior either/or ambiguity).
- **200:** updated task. **400** validation. **404** unknown id.

### DELETE /tasks/{id}
- **204:** no content. **404:** unknown id (also for double-delete).

### Method/representation rules
- Unsupported method on a known path -> `405 METHOD_NOT_ALLOWED`.
- Bodies above the configured max size -> `413 PAYLOAD_TOO_LARGE`.
- Write bodies use strict validation: unknown or server-managed fields (`id`, `createdAt`, `updatedAt`) -> `400 VALIDATION_ERROR`.
- Unknown query parameters on `GET /tasks` are ignored; only known params with invalid values -> `400`.
- All field-level validation errors for a request are returned together in `details[]`.

---

## 6. Error Handling Strategy

Single error envelope (PRD 6.3), produced only by the Error Mapper:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "priority must be one of: low, medium, high", "details": [ { "field": "priority", "issue": "invalid_enum_value" } ] } }
```

| HTTP | code | When |
|------|------|------|
| 400 | `VALIDATION_ERROR` | malformed JSON, bad enum, missing/oversized field, bad query param, malformed id, cursor/query mismatch |
| 404 | `NOT_FOUND` | valid id with no matching task |
| 405 | `METHOD_NOT_ALLOWED` | unsupported method on a known path |
| 413 | `PAYLOAD_TOO_LARGE` | body exceeds max size |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | non-JSON `Content-Type` |
| 429 | `RATE_LIMITED` | throttled by stage limit / WAF |
| 500 | `INTERNAL_ERROR` | unhandled error; generic message, no internals (NFR-8) |

Principles:
- Validation collects and returns all field errors in one response (`details[]`).
- DynamoDB throttling (`ProvisionedThroughputExceeded`) is retried with exponential backoff in the Repository before surfacing `500`, to protect the < 1% error rate (SC-4).
- No stack traces, table names, or internal paths in any client-facing error.
- Every `5xx` is logged with a correlation id (request id) for observability (NFR-12/13).

---

## 7. Implementation Order

Build inside-out so each layer is testable before the next depends on it.

1. **IaC skeleton (SAM) + DynamoDB table & GSIs.** Everything else needs the table and deploy pipeline first; locks in key schema early since it is the hardest thing to change later.
2. **Repository + data model.** Core access patterns (CRUD + `Query` per GSI, cursor encode/decode, retry, and duplicate index-row maintenance). Unit-test against DynamoDB Local. De-risks the latency-critical decision before any HTTP wiring.
3. **Task Service.** Defaults, UUID/timestamps, immutable-field enforcement, PUT vs PATCH semantics, sort->GSI mapping. Pure logic, unit-testable.
4. **Validator + Error Mapper.** Lock the request/response contract and the single error envelope; satisfies SC-7 with contract tests.
5. **Router + Lambda handler.** Wire methods/paths to service calls; handle `405/413/415`.
6. **API Gateway HTTP API integration + stage throttle.** End-to-end happy path and error paths via integration tests (SC-1).
7. **WAF + CloudWatch alarms.** Per-IP rate rule, latency/error/throttle metrics and alarms.
8. **Load test (k6/Artillery) at 1000 VUs.** Validate p95 < 200ms reads, p95 < 250ms writes, < 1% error (SC-2/3/4); tune reserved/provisioned concurrency as needed.

Rationale: the data model (steps 1-2) is the only practically irreversible decision and the main latency risk, so it is proven first; the contract layer (3-5) is validated before exposure; non-functional verification (8) closes out the SLOs.

---

## 8. Open Items for v2

- Authentication/identity (Cognito/JWT) and true per-client rate limiting via usage plans.
- Per-user data isolation using `ownerId` as the partition dimension (schema already reserves it).
- Sharding the hot `ALL` partition if write volume grows.
- Soft-delete/retention policy for auditability (PRD open question).
