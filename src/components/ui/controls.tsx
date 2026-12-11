import { Loader2, type LucideIcon } from 'lucide-react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { Link } from 'react-router-dom';

type ButtonVariant = 'primary' | 'outline' | 'danger';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] font-semibold hover:opacity-90',
  outline:
    'border border-[var(--color-border)] bg-[var(--color-surface)] font-medium hover:bg-[var(--color-background)]',
  danger:
    'border border-[var(--color-error)]/50 text-[var(--color-error)] font-medium hover:bg-[var(--color-error)]/10',
};

function buttonClass(variant: ButtonVariant, small?: boolean): string {
  return `inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    small ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
  } ${BUTTON_VARIANTS[variant]}`;
}

export function Button({
  variant = 'outline',
  small,
  icon: Icon,
  loading,
  disabled,
  children,
  type = 'button',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  small?: boolean;
  icon?: LucideIcon;
  loading?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${buttonClass(variant, small)} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : Icon ? (
        <Icon className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      ) : null}
      {children}
    </button>
  );
}

export function LinkButton({
  to,
  variant = 'outline',
  small,
  icon: Icon,
  children,
}: {
  to: string;
  variant?: ButtonVariant;
  small?: boolean;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Link to={to} className={buttonClass(variant, small)}>
      {Icon ? <Icon className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} /> : null}
      {children}
    </Link>
  );
}

export function IconButton({
  icon: Icon,
  label,
  danger,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`rounded p-1.5 hover:bg-[var(--color-background)] disabled:opacity-40 ${
        danger
          ? 'text-[var(--color-error)]'
          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
      }`}
      {...rest}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

const CONTROL =
  'w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm text-[var(--color-text)] disabled:opacity-60';

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="text" className={`${CONTROL} ${className}`} {...rest} />;
}

export function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} className={`${CONTROL} ${className}`} {...rest} />;
}

export interface Option {
  value: string;
  label: string;
}

export function Select({
  options,
  className = '',
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { options: Option[] }) {
  return (
    <select className={`${CONTROL} ${className}`} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Field({
  label,
  hint,
  className = '',
  children,
}: {
  label: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint ? (
        <span className="mt-1 block text-xs text-[var(--color-text-muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

export function Checkbox({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm">
      <input
        type="checkbox"
        className="mt-1"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {label}
        {hint ? (
          <span className="block text-xs text-[var(--color-text-muted)]">{hint}</span>
        ) : null}
      </span>
    </label>
  );
}
