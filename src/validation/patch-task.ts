import { z } from 'zod';
import { ValidationError, type ErrorDetail } from '../lib/errors';
import type { TaskPriority, TaskStatus } from '../models/task';

const patchTaskSchema = z
  .object({
    title: z
      .string()
      .min(1, 'title is required')
      .max(200, 'title must be at most 200 characters')
      .optional(),
    description: z
      .string()
      .max(2000, 'description must be at most 2000 characters')
      .optional(),
    status: z.enum(['pending', 'in-progress', 'done']).optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    dueDate: z
      .string()
      .datetime({ message: 'dueDate must be an ISO-8601 date-time string' })
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one mutable field is required.',
  });

export interface PatchTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
}

export function validatePatchTask(rawBody: string | undefined): PatchTaskInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody ?? '');
  } catch {
    throw new ValidationError('Request body must be valid JSON.');
  }

  const result = patchTaskSchema.safeParse(parsed);
  if (!result.success) {
    const details: ErrorDetail[] = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || '(body)',
      issue: issue.message,
    }));
    throw new ValidationError('Request validation failed.', details);
  }

  return result.data;
}
