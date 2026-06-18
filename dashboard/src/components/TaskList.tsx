import type { ReactElement } from 'react';
import type { Task, TaskStatus } from '../types/task';
import { TaskCard } from './TaskCard';

interface TaskListProps {
  tasks: Task[];
  isLoading: boolean;
  nextCursor: string | null;
  onLoadMore: () => Promise<void>;
  onStatusChange: (id: string, status: TaskStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  updatingId: string | null;
  isLoadingMore: boolean;
}

export function TaskList({
  tasks,
  isLoading,
  nextCursor,
  onLoadMore,
  onStatusChange,
  onDelete,
  updatingId,
  isLoadingMore,
}: TaskListProps): ReactElement {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-8 text-center text-slate-400">
        Loading tasks…
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/20 p-8 text-center text-slate-400">
        No tasks match the current filters.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Tasks ({tasks.length})</h2>
      </div>

      <ul className="space-y-3">
        {tasks.map((task) => (
          <li key={task.id}>
            <TaskCard
              task={task}
              onStatusChange={onStatusChange}
              onDelete={onDelete}
              isUpdating={updatingId === task.id}
            />
          </li>
        ))}
      </ul>

      {nextCursor && (
        <button
          type="button"
          disabled={isLoadingMore}
          onClick={() => void onLoadMore()}
          className="w-full rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-900 disabled:opacity-50"
        >
          {isLoadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  );
}
