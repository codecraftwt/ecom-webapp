import type { LucideIcon } from 'lucide-react';
import { X } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Button, IconButton } from './controls';

export type Tone = 'primary' | 'success' | 'warning' | 'error' | 'accent' | 'neutral';

const TONES: Record<Tone, string> = {
  primary: 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]',
  success: 'bg-[var(--color-success)]/12 text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning)]/12 text-[var(--color-warning)]',
  error: 'bg-[var(--color-error)]/12 text-[var(--color-error)]',
  accent: 'bg-[var(--color-accent)]/12 text-[var(--color-accent)]',
  neutral: 'bg-[var(--color-text-muted)]/12 text-[var(--color-text-muted)]',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description ? (
          <p className="text-sm text-[var(--color-text-muted)]">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Card({
  title,
  action,
  className = '',
  children,
}: {
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 ${className}`}
    >
      {title || action ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = 'primary',
  to,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  to?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--color-text-muted)]">{label}</span>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] ${TONES[tone]}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight">{value}</div>
      {sub ? <div className="mt-1 text-xs text-[var(--color-text-muted)]">{sub}</div> : null}
    </>
  );
  const className =
    'block rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4';
  return to ? (
    <Link to={to} className={`${className} transition-colors hover:border-[var(--color-primary)]`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string; count?: number }>;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-[var(--color-border)]" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
            o.value === value
              ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          {o.label}
          {o.count !== undefined ? <span className="ml-1.5 text-xs">{o.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  onSubmit,
  submitLabel = 'Save',
  submitting,
  submitDisabled,
  danger,
  wide,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Without it the dialog only has a Close button. */
  onSubmit?: () => void;
  submitLabel?: string;
  submitting?: boolean;
  submitDisabled?: boolean;
  danger?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // With one dialog on top of another, Escape only closes the top one.
      const isTop = [...document.querySelectorAll('[role="dialog"]')].at(-1) === formRef.current;
      if (e.key === 'Escape' && isTop) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // React passes the event on to the page's own form, even out of the portal.
    e.stopPropagation();
    onSubmit?.();
  }

  return createPortal(
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black/50 p-4">
      <div className="flex min-h-full items-center justify-center">
        <form
          ref={formRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onSubmit={handleSubmit}
          className={`w-full space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 ${
            wide ? 'max-w-3xl' : 'max-w-md'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-bold">{title}</h2>
            <IconButton icon={X} label="Close" onClick={onClose} />
          </div>
          {children}
          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={onClose}>{onSubmit ? 'Cancel' : 'Close'}</Button>
            {onSubmit ? (
              <Button
                type="submit"
                variant={danger ? 'danger' : 'primary'}
                loading={submitting}
                disabled={submitDisabled}
              >
                {submitLabel}
              </Button>
            ) : null}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

export function LoadState({
  error,
  onRetry,
}: {
  error?: string | null;
  onRetry?: () => void;
}) {
  return (
    <div className="py-16 text-center text-sm text-[var(--color-text-muted)]">
      {error ? (
        <div className="space-y-3">
          <p className="text-[var(--color-error)]">{error}</p>
          {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
        </div>
      ) : (
        'Loading...'
      )}
    </div>
  );
}
