'use client';

import { ApiError } from '@churchconnect/api-client';
import { Alert, Button, Field } from '@churchconnect/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { PasswordField } from './password-field';
import { resetCsrf } from '@/lib/api';

interface FieldSpec {
  name: string;
  label: string;
  type: string;
  autoComplete: string;
  hint?: string;
}

interface Props {
  schema: z.ZodType<Record<string, string>, Record<string, string>>;
  fields: FieldSpec[];
  submit: (values: Record<string, string>) => Promise<string>;
  action: string;
  pending: string;
  onDone?: (message: string) => void;
}

/** One form pattern for every account screen: validation, server errors, busy state. */
export function AuthForm({ schema, fields, submit, action, pending, onDone }: Props) {
  const form = useForm<Record<string, string>>({ resolver: zodResolver(schema) });
  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: (message) => {
      form.reset();
      onDone?.(message);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      if (error.status === 403) resetCsrf();
      for (const e of error.errors) form.setError(e.field, { message: e.message });
    },
  });
  const error = mutation.error;

  return (
    <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="grid gap-4">
      {error && (
        <Alert>
          {error instanceof ApiError
            ? error.status === 429
              ? 'Too many attempts. Wait a minute and try again.'
              : error.message
            : 'The server cannot be reached. Check your connection and try again.'}
        </Alert>
      )}
      {mutation.isSuccess && !onDone && (
        <p role="status" className="border border-ok/25 bg-ok-soft p-3 text-ok rounded-control">
          {mutation.data}
        </p>
      )}
      {fields.map((f) => {
        const Input = f.type === 'password' ? PasswordField : Field;
        return (
          <Input
            key={f.name}
            {...f}
            {...form.register(f.name)}
            error={form.formState.errors[f.name]?.message}
          />
        );
      })}
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? pending : action}
      </Button>
    </form>
  );
}
