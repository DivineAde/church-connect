import type { ComponentProps, ReactNode } from 'react';
import { useId } from 'react';

export const cn = (...classes: (string | false | null | undefined)[]) =>
  classes.filter(Boolean).join(' ');

const variants = {
  primary: 'btn-ink',
  secondary: 'border border-line bg-bg text-ink shadow-soft hover:bg-surface',
  ghost: 'text-ink hover:bg-surface',
  danger: 'border border-danger bg-bg text-danger hover:bg-danger-soft',
  light: 'bg-white text-ink shadow-lift hover:bg-surface',
};

export function buttonClass(variant: keyof typeof variants = 'primary', className?: string) {
  return cn(
    'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 px-5 text-[0.9375rem] font-medium rounded-btn',
    'transition active:translate-y-px disabled:cursor-default disabled:opacity-55',
    variants[variant],
    className,
  );
}

export function Button({
  variant,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

/** The look shared by every text box, list box and text area. */
export const controlClass = (invalid?: boolean) =>
  cn(
    'min-h-11 w-full border bg-bg px-3 text-ink placeholder:text-muted rounded-control',
    invalid ? 'border-danger' : 'border-line-strong',
  );

export function Field({
  label,
  error,
  hint,
  className,
  ...props
}: ComponentProps<'input'> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        className={cn(controlClass(Boolean(error)), className)}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={cn('text-sm', error ? 'text-danger' : 'text-muted')}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('border border-line bg-bg p-5 sm:p-6 rounded-card', className)} {...props} />
  );
}

const tones = {
  plain: 'border-line bg-surface text-muted',
  ok: 'border-ok/20 bg-ok-soft text-ok',
  warn: 'border-warn/25 bg-warn-soft text-warn',
  danger: 'border-danger/20 bg-danger-soft text-danger',
};

export function Badge({
  children,
  tone = 'plain',
}: {
  children: ReactNode;
  tone?: keyof typeof tones;
}) {
  return (
    <span
      className={cn(
        'inline-block border px-2 py-0.5 text-xs font-medium whitespace-nowrap rounded-full',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse bg-line motion-reduce:animate-none rounded-control', className)}
    />
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="border border-danger/25 bg-danger-soft p-3 text-danger rounded-control"
    >
      {children}
    </div>
  );
}
