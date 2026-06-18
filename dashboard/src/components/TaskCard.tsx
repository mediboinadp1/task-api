import type { ReactElement } from 'react';
import type { Task, TaskStatus } from '../types/task';

interface TaskCardProps {
  task: Task;
  onStatusChange: (id: string, status: TaskStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isUpdating: boolean;
}

const STATUS_STYLES: Record<Task['status'], string> = {
  pending: 'bg-amber-500/20 text-amber-200 ring-amber-500/30',
  'in-progress': 'bg-sky-500/20 text-sky-200 ring-sky-500/30',
  done: 'bg-emerald-500/20 text-emerald-200 ring-emerald-500/30',
};

const PRIORITY_STYLES: Record<Task['priority'], string> = {
  low: 'text-slate-400',
  medium: 'text-yellow-300',
  high: 'text-red-300',
};

function formatDate(value: string | null): string {
  if (!value) {
    return '—';
  }
  return new Date(value).toLocaleString();
}

export function TaskCard({
  task,
  onStatusChange,
  onDelete,
  isUpdating,
}: TaskCardProps): ReactElement {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-white">{task.title}</h3>
          {task.description && (
            <p className="mt-1 text-sm text-slate-400">{task.description}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[task.status]}`}
          >
            {task.status}
          </span>
          <span className={`text-xs font-medium uppercase ${PRIORITY_STYLES[task.priority]}`}>
            {task.priority}
          </span>
        </div>
      </div>

      <dl className="mt-3 grid gap-1 text-xs text-slate-500 sm:grid-cols-2">
        <div>
          <dt className="inline">Due: </dt>
          <dd className="inline text-slate-300">{formatDate(task.dueDate)}</dd>
        </div>
        <div>
          <dt className="inline">Updated: </dt>
          <dd className="inline text-slate-300">{formatDate(task.updatedAt)}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-slate-400">
          Status
          <select
            disabled={isUpdating}
            value={task.status}
            onChange={(event) => void onStatusChange(task.id, event.target.value as TaskStatus)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
          >
            <option value="pending">Pending</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => void onDelete(task.id)}
          className="ml-auto rounded border border-red-800/60 px-3 py-1 text-sm text-red-300 hover:bg-red-950/40 disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    </article>
  );
}
