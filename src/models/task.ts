/** Task status values (see prd.md). */
export type TaskStatus = 'pending' | 'in-progress' | 'done';

/** Task priority values (see prd.md). */
export type TaskPriority = 'low' | 'medium' | 'high';

/** DynamoDB entity types stored in the Tasks table. */
export type EntityType = 'TASK' | 'TASK_INDEX';

/** Canonical task record stored at pk=TASK#{id}, sk=META. */
export interface TaskRecord {
  pk: string;
  sk: 'META';
  entityType: 'TASK';
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  priorityRank: number;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  ownerId?: string;
}

/** Denormalized list index item stored at pk=TASK#{id}, sk=IDX#{filterKey}. */
export interface TaskIndexRecord {
  pk: string;
  sk: string;
  entityType: 'TASK_INDEX';
  taskId: string;
  filterKey: string;
  skCreated: string;
  skPriority: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  priorityRank: number;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

/** Public API task shape returned to clients. */
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}
