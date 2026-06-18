import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { handler } from '../../src/handlers/list-tasks';
import { listTasks } from '../../src/repository/task-repository';
import { SAMPLE_TASK_ID, sampleIndexRecord } from '../fixtures/task-fixtures';

jest.mock('../../src/repository/task-repository', () => ({
  listTasks: jest.fn(),
}));

const listTasksMock = listTasks as jest.MockedFunction<typeof listTasks>;

function buildEvent(query: Record<string, string | undefined>): APIGatewayProxyEventV2 {
  return {
    queryStringParameters: query,
    requestContext: { requestId: 'test-request-id' },
  } as unknown as APIGatewayProxyEventV2;
}

describe('listTasks handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listTasksMock.mockResolvedValue({
      items: [sampleIndexRecord],
      nextCursor: null,
      limit: 25,
    });
  });

  it('returns 200 with items, nextCursor, and limit', async () => {
    const res = await handler(buildEvent({}));

    expect(res.statusCode).toBe(200);
    expect(listTasksMock).toHaveBeenCalledWith(
      expect.objectContaining({ sort: '-createdAt', limit: 25 }),
    );

    const body = JSON.parse(res.body as string) as {
      items: { id: string }[];
      nextCursor: string | null;
      limit: number;
    };
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe(SAMPLE_TASK_ID);
    expect(body.nextCursor).toBeNull();
    expect(body.limit).toBe(25);
  });

  it('passes status and priority filters to the repository', async () => {
    await handler(buildEvent({ status: 'pending', priority: 'high' }));

    expect(listTasksMock).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'pending', priority: 'high' }),
    );
  });

  it('returns 400 VALIDATION_ERROR for an invalid status filter', async () => {
    const res = await handler(buildEvent({ status: 'archived' }));

    expect(res.statusCode).toBe(400);
    expect(listTasksMock).not.toHaveBeenCalled();
    const body = JSON.parse(res.body as string) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });
});
