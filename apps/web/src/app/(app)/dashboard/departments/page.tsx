'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Avatar, FormButton, Loaded, Page, useGet } from '@/features/admin/kit';
import { useMe } from '@/features/auth/use-me';
import { departmentSpecs } from './specs';

interface Department {
  id: string;
  name: string;
  description: string | null;
  memberCount: number;
  canManage: boolean;
}

export default function DepartmentsPage() {
  const { data: me } = useMe();
  const departments = useGet<Department[]>('/departments');
  const manage = me?.permissions.includes('departments.manage');
  return (
    <Page
      title="Departments"
      description="The teams that serve, and who leads them."
      actions={
        manage && (
          <FormButton
            label="Add department"
            specs={departmentSpecs}
            request={(body) => ({ method: 'POST', path: '/departments', body })}
          />
        )
      }
    >
      <Loaded
        query={departments}
        empty={manage ? 'Create your first department.' : 'You are not in a department yet.'}
      >
        {(list) => (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((d) => (
              <li
                key={d.id}
                data-reveal
                className="flex flex-col border border-line bg-bg overflow-hidden rounded-card"
              >
                <div className="flex items-start justify-between gap-3 p-5">
                  <Avatar name={d.name} className="size-12" />
                  <p className="text-right">
                    <span className="block text-3xl font-bold tabular-nums">{d.memberCount}</span>
                    <span className="text-xs text-muted">
                      {d.memberCount === 1 ? 'member' : 'members'}
                    </span>
                  </p>
                </div>
                <div className="grid flex-1 content-start gap-1 px-5 pb-5">
                  <h2 className="text-lg font-bold">{d.name}</h2>
                  {d.description && <p className="text-sm text-muted">{d.description}</p>}
                </div>
                {d.canManage && (
                  <Link
                    href={`/dashboard/departments/${d.id}`}
                    className="flex min-h-11 items-center justify-between border-t border-line px-5 text-sm font-medium hover:bg-ink hover:text-white focus-visible:-outline-offset-4"
                  >
                    Manage {d.name}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </Page>
  );
}
