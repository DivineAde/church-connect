'use client';

import { ApiError } from '@churchconnect/api-client';
import { Alert, Badge, Button, cn, controlClass, Field, Skeleton } from '@churchconnect/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronLeft, ChevronRight, Inbox, Search, X } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export function useGet<T>(path: string, enabled = true) {
  return useQuery({
    queryKey: ['api', path],
    enabled,
    queryFn: ({ signal }) => api.request<T>(path, { signal }),
  });
}

interface Call {
  method: 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
}

/** Writes wait for the server, then refresh whatever is on screen. */
export function useAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, ...init }: Call) => api.request<unknown>(path, init),
    onSuccess: (r) => toast.success(r.message),
    onError: (e) => toast.error(e.message, { id: 'action' }),
    onSettled: () => client.invalidateQueries({ queryKey: ['api'] }),
  });
}

export function Page({
  title,
  description,
  actions,
  back,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: [string, string];
  children: ReactNode;
}) {
  return (
    <div className="enter grid grid-cols-1 gap-5">
      <header className="grid gap-2">
        {back && (
          <Link
            href={back[0]}
            className="inline-flex min-h-11 items-center gap-2 justify-self-start text-sm font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {back[1]}
          </Link>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid min-w-0 gap-2">
            <h1 className="text-3xl font-bold break-words">{title}</h1>
            {description && <div className="max-w-prose text-muted">{description}</div>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </header>
      {children}
    </div>
  );
}

/** A titled white block: the unit every screen is made of. */
export function Panel({
  title,
  description,
  action,
  flush,
  className,
  level: Heading = 'h2',
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  flush?: boolean;
  className?: string;
  level?: 'h2' | 'h3';
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'grid min-w-0 grid-cols-1 content-start rounded-card border border-line bg-bg',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="min-w-0">
          <Heading id={id} className="text-lg font-bold">
            {title}
          </Heading>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn(flush ? 'border-t border-line' : 'px-5 pb-5')}>{children}</div>
    </section>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</div>;
}

export function Stat({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: typeof Inbox;
}) {
  return (
    <div className="grid min-w-0 content-start gap-1 border border-line bg-bg p-4 sm:p-5 rounded-card">
      <p className="flex items-start justify-between gap-2 text-sm font-medium">
        {label}
        {Icon && <Icon className="size-4 shrink-0 text-muted" aria-hidden />}
      </p>
      <p className="text-3xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-px border border-line bg-line sm:grid-cols-2 overflow-hidden rounded-card">
      {items.map(([term, detail]) => (
        <div key={term} className="min-w-0 bg-bg p-4 last:odd:sm:col-span-2">
          <dt className="text-sm text-muted">{term}</dt>
          <dd className="font-medium break-words">{detail || 'Not recorded'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-10 shrink-0 place-items-center bg-chart text-sm font-bold text-white rounded-full',
        className,
      )}
    >
      {initials}
    </span>
  );
}

const TONES = {
  ok: [
    'ACTIVE',
    'APPROVED',
    'PUBLISHED',
    'SENT',
    'SCHEDULED',
    'COMPLETED',
    'FULFILLED',
    'ATTENDED',
    'CONVERTED',
    'IN_PROGRESS',
    'PRAYING',
  ],
  warn: ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'DRAFT', 'QUEUED', 'CONTACT_PENDING', 'NEW'],
  danger: ['FAILED', 'REJECTED', 'DECLINED', 'CANCELLED'],
};

/** A status as a label, coloured by what it means. The words carry the meaning on their own. */
export function Status({ value, label }: { value: string; label?: string }) {
  const key = value.toUpperCase().replaceAll(' ', '_');
  const tone = (Object.keys(TONES) as (keyof typeof TONES)[]).find((t) => TONES[t].includes(key));
  return <Badge tone={tone ?? 'plain'}>{label ?? words(value)}</Badge>;
}

/** A table on wide screens; each row becomes a short record on a phone. */
export function Table({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: { key: string; cells: ReactNode[] }[];
}) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-bg">
      <table className="stack-table w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface">
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className="px-4 py-3 font-medium text-muted">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.key} className="hover:bg-surface/70">
              {row.cells.map((cell, i) => (
                <td
                  key={columns[i]}
                  data-label={i === 0 ? '' : columns[i]}
                  className="px-4 py-3 align-middle break-words"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs<T extends string>({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: [T, string][];
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex max-w-full justify-self-start overflow-x-auto border border-line bg-surface p-1 rounded-control"
    >
      {items.map(([item, text]) => (
        <button
          key={item}
          type="button"
          aria-pressed={value === item}
          onClick={() => onChange(item)}
          className="min-h-11 shrink-0 cursor-pointer px-4 text-sm rounded-tile font-medium text-muted hover:text-ink aria-pressed:bg-bg aria-pressed:text-ink aria-pressed:shadow-soft"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">{label}</span>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <input
        type="search"
        className={cn(controlClass(), 'pl-9')}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Select({
  label,
  value,
  onChange,
  children,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('grid min-w-0 content-start gap-1.5', className)}>
      <span className="text-sm font-medium">{label}</span>
      <select className={controlClass()} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  );
}

interface Query<T> {
  data?: { data: T };
  isPending: boolean;
  error: Error | null;
  refetch: () => unknown;
}

/** Skeleton, error and empty states for every list and detail view. */
export function Loaded<T>({
  query,
  empty,
  children,
}: {
  query: Query<T>;
  empty?: string;
  children: (data: T) => ReactNode;
}) {
  if (query.error) {
    return (
      <div className="grid justify-items-start gap-3">
        <Alert>{query.error.message}</Alert>
        <Button onClick={() => void query.refetch()}>Try again</Button>
      </div>
    );
  }
  if (query.isPending || !query.data) {
    return (
      <div className="grid gap-3">
        <span role="status" className="sr-only">
          Loading
        </span>
        {[1, 2, 3].map((n) => (
          <Skeleton key={n} className="h-16" />
        ))}
      </div>
    );
  }
  const data = query.data.data;
  if (empty && Array.isArray(data) && data.length === 0) {
    return (
      <div className="grid justify-items-center gap-3 border border-dashed border-line-strong bg-bg p-8 text-center rounded-card">
        <Inbox className="size-8 text-muted" strokeWidth={1.5} aria-hidden />
        <p className="text-muted">{empty}</p>
      </div>
    );
  }
  return <>{children(data)}</>;
}

export const Rows = ({ children }: { children: ReactNode }) => (
  <ul className="divide-y divide-line border border-line bg-bg overflow-hidden rounded-card">
    {children}
  </ul>
);
export const Row = ({ children }: { children: ReactNode }) => (
  <li className="flex flex-wrap items-center justify-between gap-3 p-4">{children}</li>
);

export function Pager({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages?: number;
  onPage: (page: number) => void;
}) {
  if (!pages || pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft className="size-4" aria-hidden />
        Previous
      </Button>
      <span className="text-sm text-muted">
        Page {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
        <ChevronRight className="size-4" aria-hidden />
      </Button>
    </nav>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      className="m-auto max-h-[90dvh] rounded-card max-sm:rounded-b-none w-[min(34rem,calc(100%-2rem))] bg-bg text-ink shadow-lift backdrop:bg-[#07080b]/65 backdrop:backdrop-blur-sm max-sm:mb-0 max-sm:w-full max-sm:max-w-full"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-bg py-2 pr-2 pl-5">
        <h2 id={id} className="text-xl font-bold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => ref.current?.close()}
          className="grid size-11 shrink-0 cursor-pointer place-items-center hover:bg-surface rounded-tile"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="enter p-5">{children}</div>
    </dialog>
  );
}

export function Confirm({
  label,
  question,
  onConfirm,
  disabled,
  variant = 'secondary',
}: {
  label: string;
  question: string;
  onConfirm: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} disabled={disabled} onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Modal title={label} onClose={() => setOpen(false)}>
          <p className="mb-6 text-muted">{question}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              onClick={() => {
                setOpen(false);
                onConfirm();
              }}
            >
              {label}
            </Button>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep as it is
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

export interface Spec {
  name: string;
  label: string;
  type?:
    | 'text'
    | 'email'
    | 'tel'
    | 'date'
    | 'datetime-local'
    | 'number'
    | 'textarea'
    | 'select'
    | 'checkbox';
  options?: [string, string][];
  required?: boolean;
}

type Values = Record<string, unknown>;

/** Turns stored ISO timestamps into the values date inputs expect, in local time. */
function initial(specs: Spec[], values: Values) {
  return Object.fromEntries(
    specs.map((s) => {
      const v = values[s.name];
      if (s.type === 'checkbox') return [s.name, Boolean(v)];
      if (!v) return [s.name, ''];
      if (s.type === 'date') return [s.name, String(v).slice(0, 10)];
      if (s.type === 'datetime-local') {
        const d = new Date(String(v));
        return [
          s.name,
          new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16),
        ];
      }
      return [s.name, String(v)];
    }),
  );
}

export function RecordForm({
  specs,
  values = {},
  action,
  submit,
}: {
  specs: Spec[];
  values?: Values;
  action: string;
  submit: (body: Values) => Promise<unknown>;
}) {
  const form = useForm<Values>({ defaultValues: initial(specs, values) });
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (raw: Values) =>
      submit(
        Object.fromEntries(
          specs.map((s) => {
            const v = raw[s.name];
            if (s.type === 'checkbox') return [s.name, Boolean(v)];
            if (s.type === 'datetime-local')
              return [s.name, v ? new Date(String(v)).toISOString() : ''];
            if (s.type === 'number') return [s.name, v ? Number(v) : null];
            // An untouched optional choice must be omitted, not sent as "".
            if (s.type === 'select') return [s.name, v || null];
            return [s.name, v];
          }),
        ),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: ['api'] }),
    onError: (error) => {
      if (error instanceof ApiError)
        for (const e of error.errors) form.setError(e.field, { message: e.message });
    },
  });
  const errors = form.formState.errors;

  return (
    <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-4">
      {save.error && <Alert>{save.error.message}</Alert>}
      {specs.map((s) => {
        const message = errors[s.name]?.message as string | undefined;
        const field = form.register(s.name, { required: s.required && `${s.label} is required` });
        const box = controlClass(Boolean(message));
        if (s.type === 'checkbox') {
          return (
            <label key={s.name} className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-5 shrink-0 accent-brand" {...field} />
              <span>
                {s.label}
                {message && <span className="block text-sm text-danger">{message}</span>}
              </span>
            </label>
          );
        }
        if (s.type === 'select' || s.type === 'textarea') {
          return (
            <label key={s.name} className="grid gap-1.5">
              <span className="text-sm font-medium">{s.label}</span>
              {s.type === 'select' ? (
                <select className={box} aria-invalid={Boolean(message)} {...field}>
                  <option value="">Choose</option>
                  {s.options?.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : (
                <textarea
                  className={cn(box, 'py-2')}
                  rows={4}
                  aria-invalid={Boolean(message)}
                  {...field}
                />
              )}
              {message && <span className="text-sm text-danger">{message}</span>}
            </label>
          );
        }
        return (
          <Field key={s.name} label={s.label} type={s.type ?? 'text'} error={message} {...field} />
        );
      })}
      <Button type="submit" disabled={save.isPending}>
        {save.isPending ? 'Saving' : action}
      </Button>
    </form>
  );
}

/** A button that opens a form in a dialog and closes it once saved. */
export function FormButton({
  label,
  title = label,
  specs,
  values,
  action = 'Save',
  request,
  variant,
}: {
  label: string;
  title?: string;
  specs: Spec[];
  values?: Values;
  action?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  request: (body: Values) => { method: 'POST' | 'PATCH'; path: string; body: unknown };
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Modal title={title} onClose={() => setOpen(false)}>
          <RecordForm
            specs={specs}
            values={values}
            action={action}
            submit={async (body) => {
              const { path, ...init } = request(body);
              const result = await api.request(path, init);
              toast.success(result.message);
              setOpen(false);
            }}
          />
          <Button variant="secondary" className="mt-2 w-full" onClick={() => setOpen(false)}>
            Close
          </Button>
        </Modal>
      )}
    </>
  );
}

export const words = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ');
export const options = (...values: string[]) =>
  values.map((v) => [v, words(v)] as [string, string]);
export const day = (value: string) =>
  new Date(value).toLocaleDateString('en-NG', { dateStyle: 'medium' });

/** A checkbox drawn as an on/off switch. */
export function Switch({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2 text-sm font-medium">
      {label}
      <input
        type="checkbox"
        role="switch"
        className="relative h-6 w-11 shrink-0 cursor-pointer appearance-none bg-line-strong transition-colors rounded-full before:rounded-full before:absolute before:top-0.5 before:left-0.5 before:size-5 before:bg-white before:transition-transform checked:bg-chart checked:before:translate-x-5 disabled:opacity-60"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

/** Two columns on wide screens: the record on the left, what you can do with it on the right. */
export function Split({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid min-w-0 grid-cols-1 gap-4">{children}</div>
      <div className="grid min-w-0 grid-cols-1 gap-4">{aside}</div>
    </div>
  );
}

export const rowLink =
  'inline-flex min-h-11 items-center gap-3 font-bold underline-offset-4 hover:underline';
