import {
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { ValidationError } from '../lib/errors';
import { decodeListCursor, encodeListCursor, resolveSortConfig } from '../lib/list-cursor';
import { documentClient, TASKS_TABLE_NAME } from '../lib/dynamodb';
import {
  buildTaskItems,
  filterKeysForTask,
  priorityRank,
  resolveFilterKey,
  taskPk,
} from '../lib/task-keys';
import type { TaskIndexRecord, TaskRecord } from '../models/task';
import type { ListTasksQuery } from '../validation/list-tasks';

/**
 * Persist a new task: one canonical item plus four list index items, written
 * atomically (see data-model.md section 8). The canonical item is guarded so a
 * duplicate id cannot overwrite an existing task.
 */
export async function createTask(record: TaskRecord): Promise<void> {
  const { canonical, indexes } = buildTaskItems(record);

  await documentClient.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          Put: {
            TableName: TASKS_TABLE_NAME,
            Item: canonical,
            ConditionExpression: 'attribute_not_exists(pk) AND attribute_not_exists(sk)',
          },
        },
        ...indexes.map((item) => ({
          Put: {
            TableName: TASKS_TABLE_NAME,
            Item: item,
          },
        })),
      ],
    }),
  );
}

export async function getTaskById(id: string): Promise<TaskRecord | null> {
  const result = await documentClient.send(
    new GetCommand({
      TableName: TASKS_TABLE_NAME,
      Key: { pk: taskPk(id), sk: 'META' },
    }),
  );

  if (!result.Item) {
    return null;
  }

  return result.Item as TaskRecord;
}

export async function updateTask(record: TaskRecord, previous: TaskRecord): Promise<void> {
  const { canonical, indexes } = buildTaskItems(record);
  const oldFilterKeys = filterKeysForTask(previous.status, previous.priority);

  await documentClient.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          Put: {
            TableName: TASKS_TABLE_NAME,
            Item: canonical,
            ConditionExpression: 'attribute_exists(pk) AND attribute_exists(sk)',
          },
        },
        ...oldFilterKeys.map((filterKey) => ({
          Delete: {
            TableName: TASKS_TABLE_NAME,
            Key: { pk: record.pk, sk: `IDX#${filterKey}` },
          },
        })),
        ...indexes.map((item) => ({
          Put: {
            TableName: TASKS_TABLE_NAME,
            Item: item,
          },
        })),
      ],
    }),
  );
}

export async function deleteTask(record: TaskRecord): Promise<void> {
  const filterKeys = filterKeysForTask(record.status, record.priority);

  await documentClient.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          Delete: {
            TableName: TASKS_TABLE_NAME,
            Key: { pk: record.pk, sk: 'META' },
            ConditionExpression: 'attribute_exists(pk) AND attribute_exists(sk)',
          },
        },
        ...filterKeys.map((filterKey) => ({
          Delete: {
            TableName: TASKS_TABLE_NAME,
            Key: { pk: record.pk, sk: `IDX#${filterKey}` },
          },
        })),
      ],
    }),
  );
}

export interface ListTasksResult {
  items: TaskIndexRecord[];
  nextCursor: string | null;
  limit: number;
}

export async function listTasks(query: ListTasksQuery): Promise<ListTasksResult> {
  const filterKey = resolveFilterKey(query.status, query.priority);
  const { indexName, scanIndexForward } = resolveSortConfig(query.sort);

  let exclusiveStartKey: Record<string, unknown> | undefined;
  if (query.cursor) {
    const decoded = decodeListCursor(query.cursor);
    if (
      decoded.filterKey !== filterKey ||
      decoded.indexName !== indexName ||
      decoded.sort !== query.sort ||
      decoded.limit !== query.limit
    ) {
      throw new ValidationError('Cursor does not match current query parameters.', [
        { field: 'cursor', issue: 'mismatch' },
      ]);
    }
    exclusiveStartKey = decoded.lastEvaluatedKey;
  }

  const result = await documentClient.send(
    new QueryCommand({
      TableName: TASKS_TABLE_NAME,
      IndexName: indexName,
      KeyConditionExpression: 'filterKey = :fk',
      ExpressionAttributeValues: { ':fk': filterKey },
      ScanIndexForward: scanIndexForward,
      Limit: query.limit,
      ExclusiveStartKey: exclusiveStartKey,
    }),
  );

  const items = (result.Items ?? []) as TaskIndexRecord[];
  const nextCursor = result.LastEvaluatedKey
    ? encodeListCursor({
        lastEvaluatedKey: result.LastEvaluatedKey,
        filterKey,
        indexName,
        sort: query.sort,
        limit: query.limit,
      })
    : null;

  return { items, nextCursor, limit: query.limit };
}

/** Merge a partial patch onto an existing canonical record. */
export function applyTaskPatch(existing: TaskRecord, patch: {
  title?: string;
  description?: string;
  status?: TaskRecord['status'];
  priority?: TaskRecord['priority'];
  dueDate?: string;
}): TaskRecord {
  const priority = patch.priority ?? existing.priority;

  return {
    ...existing,
    title: patch.title ?? existing.title,
    description: patch.description ?? existing.description,
    status: patch.status ?? existing.status,
    priority,
    priorityRank: priorityRank(priority),
    dueDate: patch.dueDate ?? existing.dueDate,
    updatedAt: new Date().toISOString(),
  };
}
