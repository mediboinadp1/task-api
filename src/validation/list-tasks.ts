import { z } from 'zod';
import { ValidationError, type ErrorDetail } from '../lib/errors';
import type { TaskPriority, TaskStatus } from '../models/task';

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

const listTasksQuerySchema = z.object({
  status: z.enum(['pending', 'in-progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  sort: z.enum(['createdAt', '-createdAt', 'priority', '-priority']).default('-createdAt'),
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be at least 1')
    .max(MAX_LIMIT, `limit must be at most ${MAX_LIMIT}`)
    .default(DEFAULT_LIMIT),
  cursor: z.string().min(1).optional(),
});

export interface ListTasksQuery {
  status?: TaskStatus;
  priority?: TaskPriority;
  sort: 'createdAt' | '-createdAt' | 'priority' | '-priority';
  limit: number;
  cursor?: string;
}

export function validateListTasksQuery(
  queryParams: Record<string, string | undefined> | undefined,
): ListTasksQuery {
  const input = {
    status: queryParams?.status,
    priority: queryParams?.priority,
    sort: queryParams?.sort,
    limit: queryParams?.limit,
    cursor: queryParams?.cursor,
  };

  const result = listTasksQuerySchema.safeParse(input);
  if (!result.success) {
    const details: ErrorDetail[] = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || '(query)',
      issue: issue.message,
    }));
    throw new ValidationError('Query validation failed.', details);
  }

  return result.data;
}

export { DEFAULT_LIMIT, MAX_LIMIT };
