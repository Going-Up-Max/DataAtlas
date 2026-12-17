import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[40vh] items-center justify-center gap-3 text-muted">
      <Loader2 className="animate-spin" size={20} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="glass-flat flex flex-col items-center gap-2 px-6 py-10 text-center">
      <Inbox className="text-muted" size={28} aria-hidden="true" />
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', children, action }: { title?: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="glass-flat flex flex-col items-center gap-2 border-warm/40 px-6 py-10 text-center">
      <AlertTriangle className="text-warm" size={28} aria-hidden="true" />
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Shown where a dataset is missing instead of a made-up number. */
export function UnavailableState({ what }: { what: string }) {
  return (
    <div className="glass-flat px-4 py-6 text-center text-sm text-muted">
      <strong className="text-ink">Data unavailable.</strong> {what} is not in DataAtlas yet, so nothing is shown rather than guessing.
    </div>
  );
}
