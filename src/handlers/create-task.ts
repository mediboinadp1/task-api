import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { randomUUID } from 'node:crypto';
import { formatErrorResponse, jsonResponse } from '../lib/http';
import { priorityRank, taskPk, toPublicTask } from '../lib/task-keys';
import type { TaskRecord } from '../models/task';
import { createTask } from '../repository/task-repository';
import { validateCreateTask, type CreateTaskInput } from '../validation/create-task';

function buildRecord(input: CreateTaskInput): TaskRecord {
  const id = randomUUID();
  const now = new Date().toISOString();

  return {
    pk: taskPk(id),
    sk: 'META',
    entityType: 'TASK',
    id,
    title: input.title,
    description: input.description,
    status: input.status,
    priority: input.priority,
    priorityRank: priorityRank(input.priority),
    dueDate: input.dueDate,
    createdAt: now,
    updatedAt: now,
  };
}

export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const requestId = event.requestContext?.requestId ?? 'local';
  try {
    const input = validateCreateTask(event.body);
    const record = buildRecord(input);
    await createTask(record);
    return jsonResponse(201, toPublicTask(record));
  } catch (err) {
    return formatErrorResponse(err, {
      requestId,
      operation: 'createTask',
      input: event.body,
    });
  }
}
