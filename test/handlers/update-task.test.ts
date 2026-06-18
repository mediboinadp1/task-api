import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { handler } from '../../src/handlers/update-task';
import { getTaskById, updateTask } from '../../src/repository/task-repository';
import { SAMPLE_TASK_ID, sampleTaskRecord } from '../fixtures/task-fixtures';

jest.mock('../../src/repository/task-repository', () => {
  const actual = jest.requireActual('../../src/repository/task-repository') as Record<string, unknown>;
  return {
    ...actual,
    getTaskById: jest.fn(),
    updateTask: jest.fn().mockResolvedValue(undefined),
  };
});

const getTaskByIdMock = getTaskById as jest.MockedFunction<typeof getTaskById>;
const updateTaskMock = updateTask as jest.MockedFunction<typeof updateTask>;

function buildEvent(id: string, body: unknown): APIGatewayProxyEventV2 {
  return {
    pathParameters: { id },
    body: JSON.stringify(body),
    requestContext: { requestId: 'test-request-id' },
  } as unknown as APIGatewayProxyEventV2;
}

describe('updateTask handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getTaskByIdMock.mockResolvedValue(sampleTaskRecord);
  });

  it('returns 200 with the updated task for a partial patch', async () => {
    const res = await handler(buildEvent(SAMPLE_TASK_ID, { status: 'done' }));

    expect(res.statusCode).toBe(200);
    expect(updateTaskMock).toHaveBeenCalledTimes(1);

    const body = JSON.parse(res.body as string) as { status: string; title: string };
    expect(body.status).toBe('done');
    expect(body.title).toBe('Write PRD');
  });

  it('returns 404 NOT_FOUND when the task does not exist', async () => {
    getTaskByIdMock.mockResolvedValue(null);

    const res = await handler(buildEvent(SAMPLE_TASK_ID, { status: 'done' }));

    expect(res.statusCode).toBe(404);
    expect(updateTaskMock).not.toHaveBeenCalled();
    const body = JSON.parse(res.body as string) as { error: { code: string } };
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 VALIDATION_ERROR for an empty patch body', async () => {
    const res = await handler(buildEvent(SAMPLE_TASK_ID, {}));

    expect(res.statusCode).toBe(400);
    expect(updateTaskMock).not.toHaveBeenCalled();
    const body = JSON.parse(res.body as string) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });
});
