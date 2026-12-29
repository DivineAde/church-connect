'use client';

import Link from 'next/link';
import { FormButton, Loaded, Page, Row, Rows, useGet } from '@/features/admin/kit';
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
          <Rows>
            {list.map((d) => (
              <Row key={d.id}>
                <div>
                  {d.canManage ? (
                    <Link
                      href={`/dashboard/departments/${d.id}`}
                      className="font-semibold text-brand underline"
                    >
                      {d.name}
                    </Link>
                  ) : (
                    <p className="font-semibold">{d.name}</p>
                  )}
                  {d.description && <p className="text-sm text-muted">{d.description}</p>}
                </div>
                <span className="text-muted">
                  {d.memberCount} {d.memberCount === 1 ? 'member' : 'members'}
                </span>
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
    </Page>
  );
}
