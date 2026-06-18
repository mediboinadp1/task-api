# DynamoDB Data Model — Task Management API (v1)

> Source: [prd.md](prd.md), [user-stories.md](user-stories.md), and [architecture-plan.md](architecture-plan.md)
> Status: Design for review

This document defines the DynamoDB table, attributes, indexes, and access patterns for the serverless Task Management API.

## 1. Design Goals

- Serve all documented list/filter/sort paths with DynamoDB `Query`, not `Scan`.
- Keep `GET /tasks/{id}` as a direct point read.
- Support cursor pagination with deterministic ordering. Task ids are UUID v4 (not time-sortable), so list ordering is driven by `createdAt` with `id` only as a stable tie-breaker in the sort keys.
- Preserve p95 read latency goals by avoiding post-query filtering for `status` and `priority`.
- Keep v1 single-tenant while leaving room for `ownerId` in v2.

## 2. Table Overview

| Property | Value |
|---|---|
| Table name | `Tasks` |
| Billing mode | On-demand |
| Region | `us-east-1` |
| Point-in-time recovery | Enabled |
| Table style | Single table with canonical task items plus denormalized list index items |

## 3. Data Shape Overview

Each task is stored as:

- **1 canonical task item** for point reads/writes.
- **4 lightweight index items** for list queries:
  - all tasks
  - status-only filter
  - priority-only filter
  - status + priority combined filter

This duplication is intentional. A single DynamoDB item can only project one GSI partition key value per GSI, so duplicate `TASK_INDEX` items are required to support every documented filter combination without scans.

```mermaid
flowchart LR
  Task["Logical Task"]
  Meta["Canonical Item: TASK#id / META"]
  AllIdx["Index Item: IDX#ALL"]
  StatusIdx["Index Item: IDX#S#status"]
  PriorityIdx["Index Item: IDX#P#priority"]
  CombinedIdx["Index Item: IDX#S#status#P#priority"]
  GSI_created["GSI_CreatedAt"]
  GSI_priority["GSI_Priority"]

  Task --> Meta
  Task --> AllIdx
  Task --> StatusIdx
  Task --> PriorityIdx
  Task --> CombinedIdx
  AllIdx --> GSI_created
  StatusIdx --> GSI_created
  PriorityIdx --> GSI_created
  CombinedIdx --> GSI_created
  AllIdx --> GSI_priority
  StatusIdx --> GSI_priority
  PriorityIdx --> GSI_priority
  CombinedIdx --> GSI_priority
```

## 4. Base Table Key Schema

| Key | Attribute | Type | Value format |
|---|---|---|---|
| Partition key | `pk` | String | `TASK#{id}` |
| Sort key | `sk` | String | `META` or `IDX#{filterKey}` |

### Entity Types

| Entity type | `pk` | `sk` | Purpose |
|---|---|---|---|
| `TASK` | `TASK#{id}` | `META` | Canonical task record |
| `TASK_INDEX` | `TASK#{id}` | `IDX#{filterKey}` | Denormalized list-query projection |

## 5. Attributes

### Canonical Task Item

| Attribute | Type | Required | Notes |
|---|---|---|---|
| `pk` | String | Yes | `TASK#{id}` |
| `sk` | String | Yes | `META` |
| `entityType` | String | Yes | `TASK` |
| `id` | String | Yes | UUID v4 (`crypto.randomUUID()`) |
| `title` | String | Yes | 1-200 characters |
| `description` | String | No | 0-2000 characters |
| `status` | String | Yes | `pending`, `in-progress`, `done` |
| `priority` | String | Yes | `low`, `medium`, `high` |
| `priorityRank` | Number | Yes | `1` = low, `2` = medium, `3` = high |
| `dueDate` | String | No | ISO-8601 UTC timestamp; returned as `null` by API when absent |
| `createdAt` | String | Yes | ISO-8601 UTC timestamp |
| `updatedAt` | String | Yes | ISO-8601 UTC timestamp |
| `ownerId` | String | No | Reserved for v2 |

### Task Index Item

| Attribute | Type | Required | Notes |
|---|---|---|---|
| `pk` | String | Yes | `TASK#{id}` |
| `sk` | String | Yes | `IDX#{filterKey}` |
| `entityType` | String | Yes | `TASK_INDEX` |
| `taskId` | String | Yes | Same logical value as `id` |
| `filterKey` | String | Yes | GSI partition key |
| `skCreated` | String | Yes | `{createdAt}#{taskId}` |
| `skPriority` | String | Yes | `{priorityRankPadded}#{createdAt}#{taskId}` |
| `title` | String | Yes | Denormalized list response field |
| `description` | String | No | Denormalized list response field |
| `status` | String | Yes | Denormalized list response field |
| `priority` | String | Yes | Denormalized list response field |
| `priorityRank` | Number | Yes | Denormalized sort support |
| `dueDate` | String | No | Denormalized list response field |
| `createdAt` | String | Yes | Denormalized list response field |
| `updatedAt` | String | Yes | Denormalized list response field |

## 6. Filter Keys

| Query shape | `filterKey` |
|---|---|
| No filter | `ALL` |
| `status=pending` | `S#pending` |
| `status=in-progress` | `S#in-progress` |
| `status=done` | `S#done` |
| `priority=low` | `P#low` |
| `priority=medium` | `P#medium` |
| `priority=high` | `P#high` |
| `status=pending&priority=high` | `S#pending#P#high` |

The application derives the combined filter key from the request query parameters.

```text
if status and priority: S#{status}#P#{priority}
if status only:         S#{status}
if priority only:       P#{priority}
otherwise:              ALL
```

## 7. Global Secondary Indexes

### GSI_CreatedAt

| Property | Value |
|---|---|
| Partition key | `filterKey` |
| Sort key | `skCreated` |
| Projection | Include list response fields |
| Used for | `sort=createdAt`, `sort=-createdAt`, and default list sorting |

`skCreated` format:

```text
2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d
```

### GSI_Priority

| Property | Value |
|---|---|
| Partition key | `filterKey` |
| Sort key | `skPriority` |
| Projection | Include list response fields |
| Used for | `sort=priority`, `sort=-priority` |

`skPriority` format:

```text
003#2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d
```

Priority rank order:

| Priority | Rank |
|---|---|
| `high` | `003` |
| `medium` | `002` |
| `low` | `001` |

For descending priority order, query `GSI_Priority` with `ScanIndexForward=false`.

## 8. Access Patterns

| API | Access pattern | DynamoDB operation |
|---|---|---|
| `POST /tasks` | Create task | `TransactWriteItems`: put 1 canonical item + 4 index items |
| `GET /tasks/{id}` | Read one task | `GetItem` with `pk=TASK#{id}`, `sk=META` |
| `GET /tasks` | List all tasks | `Query GSI_CreatedAt` with `filterKey=ALL` |
| `GET /tasks?status=pending` | List by status | `Query GSI_CreatedAt` with `filterKey=S#pending` |
| `GET /tasks?priority=high` | List by priority | `Query GSI_CreatedAt` with `filterKey=P#high` |
| `GET /tasks?status=pending&priority=high` | List by status and priority | `Query GSI_CreatedAt` with `filterKey=S#pending#P#high` |
| `GET /tasks?sort=-priority` | List sorted by priority | `Query GSI_Priority` with selected `filterKey` |
| `GET /tasks?...&cursor=...` | Continue page | Same `Query` with `ExclusiveStartKey` from decoded cursor |
| `PUT /tasks/{id}` | Full replace | Read old canonical item, then `TransactWriteItems` to update canonical item and replace index items |
| `PATCH /tasks/{id}` | Partial update | Read old canonical item, then `TransactWriteItems` to update canonical item and replace index items |
| `DELETE /tasks/{id}` | Delete task | Read old canonical item, then `TransactWriteItems` to delete canonical item and all current index items |

No list access pattern uses `Scan` or post-query `FilterExpression`.

## 9. Cursor Design

The list cursor is an opaque base64-encoded JSON payload containing:

- DynamoDB `LastEvaluatedKey`
- `filterKey`
- selected index name
- sort field
- sort direction
- `limit`

If a client reuses a cursor with different filter/sort parameters, the API returns `400 VALIDATION_ERROR`.

## 10. Example Items

### Canonical Item

```json
{
  "pk": "TASK#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "sk": "META",
  "entityType": "TASK",
  "id": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "status": "in-progress",
  "priority": "high",
  "priorityRank": 3,
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T14:02:00.456Z"
}
```

### Index Item: All Tasks

```json
{
  "pk": "TASK#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "sk": "IDX#ALL",
  "entityType": "TASK_INDEX",
  "taskId": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "filterKey": "ALL",
  "skCreated": "2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "skPriority": "003#2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "description": "Draft the v1 product requirements document",
  "status": "in-progress",
  "priority": "high",
  "priorityRank": 3,
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T14:02:00.456Z"
}
```

### Index Item: Status Filter

```json
{
  "pk": "TASK#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "sk": "IDX#S#in-progress",
  "entityType": "TASK_INDEX",
  "taskId": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "filterKey": "S#in-progress",
  "skCreated": "2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "skPriority": "003#2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "status": "in-progress",
  "priority": "high",
  "priorityRank": 3,
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T14:02:00.456Z"
}
```

### Index Item: Priority Filter

```json
{
  "pk": "TASK#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "sk": "IDX#P#high",
  "entityType": "TASK_INDEX",
  "taskId": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "filterKey": "P#high",
  "skCreated": "2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "skPriority": "003#2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "status": "in-progress",
  "priority": "high",
  "priorityRank": 3,
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T14:02:00.456Z"
}
```

### Index Item: Combined Filter

```json
{
  "pk": "TASK#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "sk": "IDX#S#in-progress#P#high",
  "entityType": "TASK_INDEX",
  "taskId": "7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "filterKey": "S#in-progress#P#high",
  "skCreated": "2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "skPriority": "003#2026-06-18T13:34:00.123Z#7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d",
  "title": "Write PRD",
  "status": "in-progress",
  "priority": "high",
  "priorityRank": 3,
  "dueDate": "2026-06-30T17:00:00Z",
  "createdAt": "2026-06-18T13:34:00.123Z",
  "updatedAt": "2026-06-18T14:02:00.456Z"
}
```

## 11. Hot Partition Notes

The `ALL` and high-cardinality filter partitions (`S#pending`, `P#high`) can become hot if most traffic targets the same list view.

V1 mitigation:

- Use `limit` defaults and maximums to bound per-request work.
- Monitor GSI throttling and latency via CloudWatch.
- Load test unfiltered and common filtered list endpoints before release.

V2 mitigation if needed:

- Shard hot `filterKey` values, e.g. `ALL#00` through `ALL#31`.
- Query shards in parallel and merge-sort in Lambda.

## 12. Update and Delete Maintenance

Updates and deletes must first read the old canonical item to know the current `status` and `priority`; those values determine which old index rows must be removed.

For `PUT` and `PATCH`:

1. `GetItem` canonical item.
2. Compute old filter keys from old `status` and `priority`.
3. Compute new filter keys from new `status` and `priority`.
4. `TransactWriteItems`:
   - update canonical item
   - delete old index rows
   - put new index rows

For `DELETE`:

1. `GetItem` canonical item.
2. Compute current filter keys.
3. `TransactWriteItems`:
   - delete canonical item
   - delete current index rows

This keeps list projections consistent with the canonical task item.
