import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { handler } from '../../src/handlers/create-task';
import { createTask } from '../../src/repository/task-repository';
import type { Task } from '../../src/models/task';

jest.mock('../../src/repository/task-repository', () => ({
  createTask: jest.fn().mockResolvedValue(undefined),
}));

const createTaskMock = createTask as jest.MockedFunction<typeof createTask>;

function buildEvent(body: unknown): APIGatewayProxyEventV2 {
  return {
    body: body === undefined ? undefined : JSON.stringify(body),
    requestContext: { requestId: 'test-request-id' },
  } as unknown as APIGatewayProxyEventV2;
}

describe('createTask handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 201 with the created task for a valid body', async () => {
    const res = await handler(buildEvent({ title: 'Write PRD', priority: 'high' }));

    expect(res.statusCode).toBe(201);
    expect(createTaskMock).toHaveBeenCalledTimes(1);

    const task = JSON.parse(res.body as string) as Task;
    expect(task.title).toBe('Write PRD');
    expect(task.priority).toBe('high');
    expect(task.status).toBe('pending');
    expect(task.description).toBeNull();
    expect(task.dueDate).toBeNull();
    expect(task.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(task.createdAt).toBe(task.updatedAt);
  });

  it('defaults status to pending and priority to medium when omitted', async () => {
    const res = await handler(buildEvent({ title: 'No status or priority' }));

    expect(res.statusCode).toBe(201);
    const task = JSON.parse(res.body as string) as Task;
    expect(task.status).toBe('pending');
    expect(task.priority).toBe('medium');
  });

  it('returns 400 VALIDATION_ERROR when title is missing', async () => {
    const res = await handler(buildEvent({ priority: 'low' }));

    expect(res.statusCode).toBe(400);
    expect(createTaskMock).not.toHaveBeenCalled();

    const body = JSON.parse(res.body as string) as {
      error: { code: string; details?: { field: string }[] };
    };
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details?.some((d) => d.field === 'title')).toBe(true);
  });

  it('returns 400 when the body is not valid JSON', async () => {
    const event = {
      body: '{not json',
      requestContext: { requestId: 'test-request-id' },
    } as unknown as APIGatewayProxyEventV2;

    const res = await handler(event);

    expect(res.statusCode).toBe(400);
    expect(createTaskMock).not.toHaveBeenCalled();
  });
});
