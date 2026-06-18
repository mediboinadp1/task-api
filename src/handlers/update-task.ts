import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { NotFoundError } from '../lib/errors';
import { formatErrorResponse, jsonResponse } from '../lib/http';
import { toPublicTask } from '../lib/task-keys';
import {
  applyTaskPatch,
  getTaskById,
  updateTask,
} from '../repository/task-repository';
import { validatePatchTask } from '../validation/patch-task';
import { validateTaskId } from '../validation/task-id';

export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const requestId = event.requestContext?.requestId ?? 'local';
  try {
    const id = validateTaskId(event.pathParameters?.id);
    const patch = validatePatchTask(event.body);
    const existing = await getTaskById(id);
    if (!existing) {
      throw new NotFoundError();
    }

    const updated = applyTaskPatch(existing, patch);
    await updateTask(updated, existing);
    return jsonResponse(200, toPublicTask(updated));
  } catch (err) {
    return formatErrorResponse(err, {
      requestId,
      operation: 'updateTask',
      input: { id: event.pathParameters?.id, body: event.body },
    });
  }
}
