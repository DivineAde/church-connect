'use client';

import { Button, Field } from '@churchconnect/ui';
import { useDeferredValue, useState } from 'react';
import { useGet } from './kit';

export function MemberPicker({
  label,
  action,
  onPick,
}: {
  label: string;
  action: string;
  onPick: (id: string) => void;
}) {
  const [term, setTerm] = useState('');
  const search = useDeferredValue(term.trim());
  const found = useGet<{ id: string; firstName: string; lastName: string; number: string }[]>(
    `/members/lookup?search=${encodeURIComponent(search)}`,
    search.length > 1,
  );
  return (
    <div className="grid gap-2">
      <Field
        label={label}
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        hint="Type at least two letters"
      />
      {search.length > 1 && found.data && (
        <ul className="divide-y divide-line border border-line bg-bg overflow-hidden rounded-control">
          {found.data.data.length === 0 && <li className="p-3 text-muted">No member matches.</li>}
          {found.data.data.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 p-2 pl-3">
              <span>
                {m.firstName} {m.lastName} <span className="text-muted">{m.number}</span>
              </span>
              <Button
                variant="secondary"
                onClick={() => {
                  onPick(m.id);
                  setTerm('');
                }}
              >
                {action}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
