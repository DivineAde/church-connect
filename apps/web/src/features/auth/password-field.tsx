'use client';

import { cn, controlClass } from '@churchconnect/ui';
import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, useId, useState } from 'react';

export function PasswordField({
  label,
  error,
  hint,
  ...props
}: ComponentProps<'input'> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const note = error ?? hint;
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={shown ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={cn(controlClass(Boolean(error)), 'pr-12')}
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-controls={id}
          className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-muted hover:text-ink"
        >
          <Icon className="size-5" aria-hidden />
        </button>
      </div>
      {note && (
        <p id={`${id}-note`} className={cn('text-sm', error ? 'text-danger' : 'text-muted')}>
          {note}
        </p>
      )}
    </div>
  );
}
