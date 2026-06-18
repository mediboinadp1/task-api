import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { NotFoundError } from '../lib/errors';
import { formatErrorResponse } from '../lib/http';
import { deleteTask, getTaskById } from '../repository/task-repository';
import { validateTaskId } from '../validation/task-id';

export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const requestId = event.requestContext?.requestId ?? 'local';
  try {
    const id = validateTaskId(event.pathParameters?.id);
    const existing = await getTaskById(id);
    if (!existing) {
      throw new NotFoundError();
    }

    await deleteTask(existing);
    return { statusCode: 204, headers: {}, body: undefined };
  } catch (err) {
    return formatErrorResponse(err, {
      requestId,
      operation: 'deleteTask',
      input: event.pathParameters?.id,
    });
  }
}
