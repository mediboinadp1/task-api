import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { NotFoundError } from '../lib/errors';
import { formatErrorResponse, jsonResponse } from '../lib/http';
import { toPublicTask } from '../lib/task-keys';
import { getTaskById } from '../repository/task-repository';
import { validateTaskId } from '../validation/task-id';

export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const requestId = event.requestContext?.requestId ?? 'local';
  try {
    const id = validateTaskId(event.pathParameters?.id);
    const record = await getTaskById(id);
    if (!record) {
      throw new NotFoundError();
    }
    return jsonResponse(200, toPublicTask(record));
  } catch (err) {
    return formatErrorResponse(err, {
      requestId,
      operation: 'getTask',
      input: event.pathParameters?.id,
    });
  }
}
