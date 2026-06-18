import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { handler } from '../../src/handlers/get-task';
import { getTaskById } from '../../src/repository/task-repository';
import { SAMPLE_TASK_ID, sampleTaskRecord } from '../fixtures/task-fixtures';

jest.mock('../../src/repository/task-repository', () => ({
  getTaskById: jest.fn(),
}));

const getTaskByIdMock = getTaskById as jest.MockedFunction<typeof getTaskById>;

function buildEvent(id: string | undefined): APIGatewayProxyEventV2 {
  return {
    pathParameters: id === undefined ? undefined : { id },
    requestContext: { requestId: 'test-request-id' },
  } as unknown as APIGatewayProxyEventV2;
}

describe('getTask handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 200 with the task when found', async () => {
    getTaskByIdMock.mockResolvedValue(sampleTaskRecord);

    const res = await handler(buildEvent(SAMPLE_TASK_ID));

    expect(res.statusCode).toBe(200);
    expect(getTaskByIdMock).toHaveBeenCalledWith(SAMPLE_TASK_ID);
    const body = JSON.parse(res.body as string) as { id: string; title: string };
    expect(body.id).toBe(SAMPLE_TASK_ID);
    expect(body.title).toBe('Write PRD');
  });

  it('returns 404 NOT_FOUND when the task does not exist', async () => {
    getTaskByIdMock.mockResolvedValue(null);

    const res = await handler(buildEvent(SAMPLE_TASK_ID));

    expect(res.statusCode).toBe(404);
    const body = JSON.parse(res.body as string) as { error: { code: string } };
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 VALIDATION_ERROR for a malformed id', async () => {
    const res = await handler(buildEvent('not-a-uuid'));

    expect(res.statusCode).toBe(400);
    expect(getTaskByIdMock).not.toHaveBeenCalled();
    const body = JSON.parse(res.body as string) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });
});
