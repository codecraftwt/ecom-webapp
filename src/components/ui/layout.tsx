import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight, X } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Button, IconButton } from './controls';

export type Tone = 'primary' | 'success' | 'warning' | 'error' | 'accent' | 'neutral';

const TONE_VAR: Record<Tone, string> = {
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
  accent: 'var(--color-accent)',
  neutral: 'var(--color-text-muted)',
};

/** Soft tinted background with the colour itself for text and icons. */
function toneStyle(tone: Tone) {
  const color = TONE_VAR[tone];
  return {
    color,
    backgroundColor: `color-mix(in oklab, ${color} 12%, transparent)`,
  };
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      style={toneStyle(tone)}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-px text-[11px] leading-4 font-semibold"
    >
      <span className="h-1 w-1 rounded-full bg-current" aria-hidden />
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
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl leading-tight font-bold tracking-tight">{title}</h1>
        {description ? (
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export const CARD =
  'rounded-[min(var(--radius-lg),12px)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]';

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
    <section className={`${CARD} p-4 ${className}`}>
      {title || action ? (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export interface Trend {
  text: string;
  /** Up is good for most figures, so it shows in green. */
  direction: 'up' | 'down' | 'flat';
}

export function StatCard({
  label,
  value,
  sub,
  trend,
  icon: Icon,
  tone = 'primary',
  to,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  trend?: Trend;
  icon: LucideIcon;
  tone?: Tone;
  to?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-[var(--color-text-muted)]">{label}</span>
        <span
          style={toneStyle(tone)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="mt-0.5 text-xl leading-tight font-bold tracking-tight tabular-nums">
        {value}
      </div>
      {trend ? (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
          <span
            style={toneStyle(
              trend.direction === 'up' ? 'success' : trend.direction === 'down' ? 'error' : 'neutral',
            )}
            className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold"
          >
            {trend.direction === 'up' ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : trend.direction === 'down' ? (
              <ArrowDownRight className="h-3 w-3" />
            ) : null}
            {trend.text}
          </span>
          <span className="text-[var(--color-text-muted)]">vs. period before</span>
        </div>
      ) : null}
      {sub ? <div className="mt-1.5 text-xs text-[var(--color-text-muted)]">{sub}</div> : null}
    </>
  );
  const className = `${CARD} block px-4 py-3.5`;
  return to ? (
    <Link
      to={to}
      className={`${className} transition-all duration-200 hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--color-primary)_35%,var(--color-line))] hover:shadow-[var(--shadow-pop)]`}
    >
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
    <div className="max-w-full overflow-x-auto">
      <div
        className="inline-flex gap-0.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] p-0.5 shadow-[var(--shadow-xs)]"
        role="tablist"
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(o.value)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-[var(--shadow-primary)]'
                  : 'text-[var(--color-text-muted)] hover:bg-[var(--color-fill)] hover:text-[var(--color-text)]'
              }`}
            >
              {o.label}
              {o.count !== undefined ? (
                <span
                  className={`rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
                    active ? 'bg-white/20' : 'bg-[var(--color-fill-strong)]'
                  }`}
                >
                  {o.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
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
    <div className="animate-fade-in fixed inset-0 z-40 overflow-y-auto bg-[#0a0e1c]/55 p-4 backdrop-blur-sm">
      <div className="flex min-h-full items-center justify-center">
        <form
          ref={formRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onSubmit={handleSubmit}
          className={`animate-pop-in w-full overflow-hidden rounded-[min(var(--radius-lg),12px)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[var(--shadow-pop)] ${
            wide ? 'max-w-3xl' : 'max-w-md'
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--color-line)] px-5 py-3">
            <h2 className="text-base font-semibold tracking-tight">{title}</h2>
            <IconButton icon={X} label="Close" onClick={onClose} />
          </div>
          <div className="space-y-3 px-5 py-4">{children}</div>
          <div className="flex justify-end gap-2 border-t border-[var(--color-line)] bg-[var(--color-fill)] px-5 py-2.5">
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
    <div className="py-12 text-center text-sm text-[var(--color-text-muted)]">
      {error ? (
        <div className="space-y-3">
          <p className="text-[var(--color-error)]">{error}</p>
          {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-fill-strong)] border-t-[var(--color-primary)]" />
          Loading...
        </div>
      )}
    </div>
  );
}
