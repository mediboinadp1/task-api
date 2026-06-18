import { z } from 'zod';
import { ValidationError, type ErrorDetail } from '../lib/errors';
import type { TaskPriority, TaskStatus } from '../models/task';

const createTaskSchema = z
  .object({
    title: z.string().min(1, 'title is required').max(200, 'title must be at most 200 characters'),
    description: z.string().max(2000, 'description must be at most 2000 characters').optional(),
    status: z.enum(['pending', 'in-progress', 'done']).default('pending'),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    dueDate: z.string().datetime({ message: 'dueDate must be an ISO-8601 date-time string' }).optional(),
  })
  .strict();

export interface CreateTaskInput {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
}

export function validateCreateTask(rawBody: string | undefined): CreateTaskInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody ?? '');
  } catch {
    throw new ValidationError('Request body must be valid JSON.');
  }

  const result = createTaskSchema.safeParse(parsed);
  if (!result.success) {
    const details: ErrorDetail[] = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || '(body)',
      issue: issue.message,
    }));
    throw new ValidationError('Request validation failed.', details);
  }

  return result.data;
}
