import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { formatErrorResponse, jsonResponse } from '../lib/http';
import { indexRecordToPublicTask } from '../lib/task-keys';
import { listTasks } from '../repository/task-repository';
import { validateListTasksQuery } from '../validation/list-tasks';

export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const requestId = event.requestContext?.requestId ?? 'local';
  try {
    const query = validateListTasksQuery(event.queryStringParameters ?? undefined);
    const result = await listTasks(query);

    return jsonResponse(200, {
      items: result.items.map(indexRecordToPublicTask),
      nextCursor: result.nextCursor,
      limit: result.limit,
    });
  } catch (err) {
    return formatErrorResponse(err, {
      requestId,
      operation: 'listTasks',
      input: event.queryStringParameters,
    });
  }
}
