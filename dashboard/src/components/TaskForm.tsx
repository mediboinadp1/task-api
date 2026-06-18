import { type FormEvent, useState, type ReactElement } from 'react';
import type { CreateTaskInput, TaskPriority, TaskStatus } from '../types/task';

interface TaskFormProps {
  onSubmit: (input: CreateTaskInput) => Promise<void>;
  isSubmitting: boolean;
}

export function TaskForm({ onSubmit, isSubmitting }: TaskFormProps): ReactElement {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const input: CreateTaskInput = {
      title: title.trim(),
      status,
      priority,
    };
    if (description.trim()) {
      input.description = description.trim();
    }
    if (dueDate) {
      input.dueDate = new Date(dueDate).toISOString();
    }
    await onSubmit(input);
    setTitle('');
    setDescription('');
    setStatus('pending');
    setPriority('medium');
    setDueDate('');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
      <h2 className="text-lg font-semibold text-white">Create task</h2>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-slate-400">Title *</span>
        <input
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          placeholder="What needs to be done?"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-slate-400">Description</span>
        <textarea
          maxLength={2000}
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          placeholder="Optional details"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-400">Status</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as TaskStatus)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          >
            <option value="pending">Pending</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-400">Priority</span>
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as TaskPriority)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-400">Due date</span>
          <input
            type="datetime-local"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !title.trim()}
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? 'Creating…' : 'Create task'}
      </button>
    </form>
  );
}
