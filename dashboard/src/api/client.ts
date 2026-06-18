import type {
  ApiErrorEnvelope,
  CreateTaskInput,
  ListTasksResponse,
  PatchTaskInput,
  Task,
  TaskFilters,
} from '../types/task';
import { ApiError } from '../types/task';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/v1';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const body = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const envelope = (body ?? {
      error: { code: 'INTERNAL_ERROR', message: response.statusText },
    }) as ApiErrorEnvelope;
    throw new ApiError(response.status, envelope);
  }

  return body as T;
}

function buildQuery(filters: TaskFilters, cursor?: string | null): string {
  const params = new URLSearchParams();
  if (filters.status) {
    params.set('status', filters.status);
  }
  if (filters.priority) {
    params.set('priority', filters.priority);
  }
  params.set('sort', filters.sort);
  if (cursor) {
    params.set('cursor', cursor);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function listTasks(
  filters: TaskFilters,
  cursor?: string | null,
): Promise<ListTasksResponse> {
  return request<ListTasksResponse>(`/tasks${buildQuery(filters, cursor)}`);
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  return request<Task>('/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchTask(id: string, input: PatchTaskInput): Promise<Task> {
  return request<Task>(`/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function deleteTask(id: string): Promise<void> {
  await request<void>(`/tasks/${id}`, { method: 'DELETE' });
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}
