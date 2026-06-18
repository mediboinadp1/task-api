import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { createTask, deleteTask, getApiBaseUrl, listTasks, patchTask } from './api/client';
import { ErrorBanner } from './components/ErrorBanner';
import { TaskFiltersBar } from './components/TaskFiltersBar';
import { TaskForm } from './components/TaskForm';
import { TaskList } from './components/TaskList';
import type { ApiErrorDetail, CreateTaskInput, Task, TaskFilters, TaskStatus } from './types/task';
import { ApiError } from './types/task';

const DEFAULT_FILTERS: TaskFilters = { sort: '-createdAt' };

export function App(): ReactElement {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<ApiErrorDetail[] | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleApiError = useCallback((err: unknown): void => {
    if (err instanceof ApiError) {
      setErrorMessage(err.message);
      setErrorDetails(err.details);
      return;
    }
    setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred.');
    setErrorDetails(undefined);
  }, []);

  const loadTasks = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);
    setErrorDetails(undefined);
    try {
      const response = await listTasks(filters);
      setTasks(response.items);
      setNextCursor(response.nextCursor);
    } catch (err) {
      handleApiError(err);
      setTasks([]);
      setNextCursor(null);
    } finally {
      setIsLoading(false);
    }
  }, [filters, handleApiError]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  async function handleCreate(input: CreateTaskInput): Promise<void> {
    setIsSubmitting(true);
    setErrorMessage(null);
    setErrorDetails(undefined);
    try {
      await createTask(input);
      await loadTasks();
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLoadMore(): Promise<void> {
    if (!nextCursor) {
      return;
    }
    setIsLoadingMore(true);
    try {
      const response = await listTasks(filters, nextCursor);
      setTasks((current) => [...current, ...response.items]);
      setNextCursor(response.nextCursor);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function handleStatusChange(id: string, status: TaskStatus): Promise<void> {
    setUpdatingId(id);
    setErrorMessage(null);
    setErrorDetails(undefined);
    try {
      const updated = await patchTask(id, { status });
      setTasks((current) => current.map((task) => (task.id === id ? updated : task)));
    } catch (err) {
      handleApiError(err);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(id: string): Promise<void> {
    setUpdatingId(id);
    setErrorMessage(null);
    setErrorDetails(undefined);
    try {
      await deleteTask(id);
      setTasks((current) => current.filter((task) => task.id !== id));
    } catch (err) {
      handleApiError(err);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold tracking-tight text-white">Task Management Dashboard</h1>
          <p className="text-sm text-slate-400">
            API: <code className="text-slate-300">{getApiBaseUrl()}</code>
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[340px_1fr]">
        <aside className="space-y-6">
          <TaskForm onSubmit={handleCreate} isSubmitting={isSubmitting} />
        </aside>

        <section className="space-y-6">
          {errorMessage && (
            <ErrorBanner
              message={errorMessage}
              details={errorDetails}
              onDismiss={() => {
                setErrorMessage(null);
                setErrorDetails(undefined);
              }}
            />
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <TaskFiltersBar filters={filters} onChange={setFilters} />
          </div>

          <TaskList
            tasks={tasks}
            isLoading={isLoading}
            nextCursor={nextCursor}
            onLoadMore={handleLoadMore}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            updatingId={updatingId}
            isLoadingMore={isLoadingMore}
          />
        </section>
      </main>
    </div>
  );
}
