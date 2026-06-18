import type { TaskIndexRecord, TaskRecord } from '../../src/models/task';

export const SAMPLE_TASK_ID = '7c3e9b2a-1d4f-4a8b-9c6d-2e5f8a1b3c4d';

export const sampleTaskRecord: TaskRecord = {
  pk: `TASK#${SAMPLE_TASK_ID}`,
  sk: 'META',
  entityType: 'TASK',
  id: SAMPLE_TASK_ID,
  title: 'Write PRD',
  description: 'Draft the v1 product requirements document',
  status: 'pending',
  priority: 'medium',
  priorityRank: 2,
  dueDate: '2026-06-30T17:00:00Z',
  createdAt: '2026-06-18T13:34:00.000Z',
  updatedAt: '2026-06-18T13:34:00.000Z',
};

export const sampleIndexRecord: TaskIndexRecord = {
  pk: `TASK#${SAMPLE_TASK_ID}`,
  sk: 'IDX#ALL',
  entityType: 'TASK_INDEX',
  taskId: SAMPLE_TASK_ID,
  filterKey: 'ALL',
  skCreated: `2026-06-18T13:34:00.000Z#${SAMPLE_TASK_ID}`,
  skPriority: `002#2026-06-18T13:34:00.000Z#${SAMPLE_TASK_ID}`,
  title: sampleTaskRecord.title,
  description: sampleTaskRecord.description,
  status: sampleTaskRecord.status,
  priority: sampleTaskRecord.priority,
  priorityRank: sampleTaskRecord.priorityRank,
  dueDate: sampleTaskRecord.dueDate,
  createdAt: sampleTaskRecord.createdAt,
  updatedAt: sampleTaskRecord.updatedAt,
};
