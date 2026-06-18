import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { handler } from '../../src/handlers/delete-task';
import { deleteTask, getTaskById } from '../../src/repository/task-repository';
import { SAMPLE_TASK_ID, sampleTaskRecord } from '../fixtures/task-fixtures';

jest.mock('../../src/repository/task-repository', () => ({
  getTaskById: jest.fn(),
  deleteTask: jest.fn().mockResolvedValue(undefined),
}));

const getTaskByIdMock = getTaskById as jest.MockedFunction<typeof getTaskById>;
const deleteTaskMock = deleteTask as jest.MockedFunction<typeof deleteTask>;

function buildEvent(id: string): APIGatewayProxyEventV2 {
  return {
    pathParameters: { id },
    requestContext: { requestId: 'test-request-id' },
  } as unknown as APIGatewayProxyEventV2;
}

describe('deleteTask handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 204 when the task is deleted', async () => {
    getTaskByIdMock.mockResolvedValue(sampleTaskRecord);

    const res = await handler(buildEvent(SAMPLE_TASK_ID));

    expect(res.statusCode).toBe(204);
    expect(deleteTaskMock).toHaveBeenCalledWith(sampleTaskRecord);
    expect(res.body).toBeUndefined();
  });

  it('returns 404 NOT_FOUND when the task does not exist', async () => {
    getTaskByIdMock.mockResolvedValue(null);

    const res = await handler(buildEvent(SAMPLE_TASK_ID));

    expect(res.statusCode).toBe(404);
    expect(deleteTaskMock).not.toHaveBeenCalled();
    const body = JSON.parse(res.body as string) as { error: { code: string } };
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
