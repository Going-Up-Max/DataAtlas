import type { ReactNode } from 'react';

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="container-x pb-6 pt-10 sm:pt-14">
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] sm:text-5xl" tabIndex={-1} data-page-heading>
          {title}
        </h1>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children && <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{children}</p>}
    </header>
  );
}

/** Reminder used wherever a calculation is hypothetical. */
export function HypotheticalNotice({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="rounded-xl border border-warm/40 bg-warm/10 px-4 py-3 text-sm text-ink">
      <strong className="text-warm">Hypothetical arithmetic, not a forecast.</strong> {children}
    </div>
  );
}
