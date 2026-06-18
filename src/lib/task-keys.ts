import type { Task, TaskIndexRecord, TaskPriority, TaskRecord } from '../models/task';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

export function priorityRank(priority: TaskPriority): number {
  return PRIORITY_RANK[priority];
}

export function taskPk(id: string): string {
  return `TASK#${id}`;
}

export function paddedRank(priority: TaskPriority): string {
  return String(priorityRank(priority)).padStart(3, '0');
}

/** All filterKey values a single task must be indexed under (see data-model.md section 6). */
export function filterKeysForTask(status: TaskRecord['status'], priority: TaskPriority): string[] {
  return ['ALL', `S#${status}`, `P#${priority}`, `S#${status}#P#${priority}`];
}

/** Build the canonical task item and its four list index items. */
export function buildTaskItems(record: TaskRecord): {
  canonical: TaskRecord;
  indexes: TaskIndexRecord[];
} {
  const skCreated = `${record.createdAt}#${record.id}`;
  const skPriority = `${paddedRank(record.priority)}#${record.createdAt}#${record.id}`;

  const indexes: TaskIndexRecord[] = filterKeysForTask(record.status, record.priority).map(
    (filterKey) => ({
      pk: record.pk,
      sk: `IDX#${filterKey}`,
      entityType: 'TASK_INDEX',
      taskId: record.id,
      filterKey,
      skCreated,
      skPriority,
      title: record.title,
      description: record.description,
      status: record.status,
      priority: record.priority,
      priorityRank: record.priorityRank,
      dueDate: record.dueDate,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }),
  );

  return { canonical: record, indexes };
}

/** Derive the GSI partition key for a list query (see data-model.md section 6). */
export function resolveFilterKey(
  status?: TaskRecord['status'],
  priority?: TaskPriority,
): string {
  if (status && priority) {
    return `S#${status}#P#${priority}`;
  }
  if (status) {
    return `S#${status}`;
  }
  if (priority) {
    return `P#${priority}`;
  }
  return 'ALL';
}

/** Map a list index item to the public API task shape. */
export function indexRecordToPublicTask(record: TaskIndexRecord): Task {
  return {
    id: record.taskId,
    title: record.title,
    description: record.description ?? null,
    status: record.status,
    priority: record.priority,
    dueDate: record.dueDate ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/** Map a stored canonical record to the public API task shape. */
export function toPublicTask(record: TaskRecord): Task {
  return {
    id: record.id,
    title: record.title,
    description: record.description ?? null,
    status: record.status,
    priority: record.priority,
    dueDate: record.dueDate ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
