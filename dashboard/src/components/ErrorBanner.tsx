import type { ReactElement } from 'react';
import type { ApiErrorDetail } from '../types/task';

interface ErrorBannerProps {
  message: string;
  details?: ApiErrorDetail[];
  onDismiss: () => void;
}

export function ErrorBanner({ message, details, onDismiss }: ErrorBannerProps): ReactElement {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-red-100"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{message}</p>
          {details && details.length > 0 && (
            <ul className="mt-2 list-inside list-disc text-sm text-red-200/90">
              {details.map((detail) => (
                <li key={`${detail.field}-${detail.issue}`}>
                  {detail.field}: {detail.issue}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded px-2 py-1 text-sm text-red-200 hover:bg-red-900/50"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
