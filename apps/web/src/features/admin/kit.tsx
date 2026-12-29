'use client';

import { ApiError } from '@churchconnect/api-client';
import { Alert, Button, cn, Field, Skeleton } from '@churchconnect/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
      {children}
    </div>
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
      <p className="rounded-xl border border-dashed border-line-strong p-6 text-muted">{empty}</p>
    );
  }
  return <>{children(data)}</>;
}

export const Rows = ({ children }: { children: ReactNode }) => (
  <ul className="divide-y divide-line rounded-xl border border-line bg-bg">{children}</ul>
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
        Previous
      </Button>
      <span>
        Page {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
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
      className="m-auto max-h-[90dvh] w-[min(32rem,calc(100%-2rem))] rounded-2xl bg-bg p-6 text-ink backdrop:bg-ink/60"
    >
      <h2 id={id} className="mb-4 text-2xl font-bold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

export function Confirm({
  label,
  question,
  onConfirm,
  disabled,
}: {
  label: string;
  question: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" disabled={disabled} onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Modal title={label} onClose={() => setOpen(false)}>
          <p className="mb-5">{question}</p>
          <div className="flex gap-2">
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
        const box = cn(
          'w-full rounded-lg border bg-bg px-3',
          message ? 'border-danger' : 'border-line-strong',
        );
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
              <span className="font-medium">{s.label}</span>
              {s.type === 'select' ? (
                <select className={cn(box, 'min-h-11')} aria-invalid={Boolean(message)} {...field}>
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
  variant?: 'primary' | 'secondary';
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
