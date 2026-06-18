import type { ReactElement } from 'react';
import type { TaskFilters, TaskPriority, TaskStatus } from '../types/task';

interface TaskFiltersBarProps {
  filters: TaskFilters;
  onChange: (filters: TaskFilters) => void;
}

const STATUS_OPTIONS: { label: string; value: TaskStatus | '' }[] = [
  { label: 'All statuses', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'In progress', value: 'in-progress' },
  { label: 'Done', value: 'done' },
];

const PRIORITY_OPTIONS: { label: string; value: TaskPriority | '' }[] = [
  { label: 'All priorities', value: '' },
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
];

const SORT_OPTIONS: { label: string; value: TaskFilters['sort'] }[] = [
  { label: 'Newest first', value: '-createdAt' },
  { label: 'Oldest first', value: 'createdAt' },
  { label: 'Priority (high first)', value: '-priority' },
  { label: 'Priority (low first)', value: 'priority' },
];

export function TaskFiltersBar({ filters, onChange }: TaskFiltersBarProps): ReactElement {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-slate-400">Status</span>
        <select
          value={filters.status ?? ''}
          onChange={(event) =>
            onChange({
              ...filters,
              status: (event.target.value || undefined) as TaskStatus | undefined,
            })
          }
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-slate-400">Priority</span>
        <select
          value={filters.priority ?? ''}
          onChange={(event) =>
            onChange({
              ...filters,
              priority: (event.target.value || undefined) as TaskPriority | undefined,
            })
          }
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
        >
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-slate-400">Sort</span>
        <select
          value={filters.sort}
          onChange={(event) =>
            onChange({ ...filters, sort: event.target.value as TaskFilters['sort'] })
          }
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
