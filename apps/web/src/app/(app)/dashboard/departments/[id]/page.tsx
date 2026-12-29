'use client';

import { Badge, Button } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import {
  Confirm,
  FormButton,
  Loaded,
  Page,
  Row,
  Rows,
  useAction,
  useGet,
} from '@/features/admin/kit';
import { MemberPicker } from '@/features/admin/member-picker';
import { useMe } from '@/features/auth/use-me';
import { departmentSpecs } from '../specs';

export default function DepartmentPage() {
  const { id } = useParams<{ id: string }>();
  const { data: me } = useMe();
  const manage = me?.permissions.includes('departments.manage');
  const departments =
    useGet<{ id: string; name: string; description: string | null }[]>('/departments');
  const members = useGet<
    { memberId: string; name: string; phone: string | null; isLeader: boolean }[]
  >(`/departments/${id}/members`);
  const action = useAction();
  const [asLeader, setAsLeader] = useState(false);
  const department = departments.data?.data.find((d) => d.id === id);

  return (
    <Page
      title={department?.name ?? 'Department'}
      actions={
        manage &&
        department && (
          <FormButton
            label="Edit"
            title="Edit department"
            specs={departmentSpecs}
            values={{ ...department }}
            request={(body) => ({ method: 'PATCH', path: `/departments/${id}`, body })}
          />
        )
      }
    >
      <MemberPicker
        label="Add a member"
        action="Add"
        onPick={(memberId) =>
          action.mutate({
            method: 'POST',
            path: `/departments/${id}/members`,
            body: { memberId, isLeader: asLeader },
          })
        }
      />
      {manage && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={asLeader}
            onChange={(e) => setAsLeader(e.target.checked)}
          />
          Add as a leader
        </label>
      )}
      <Loaded query={members} empty="No one is in this department yet.">
        {(list) => (
          <Rows>
            {list.map((m) => (
              <Row key={m.memberId}>
                <div>
                  <p className="font-semibold">
                    {m.name} {m.isLeader && <Badge tone="ok">Leader</Badge>}
                  </p>
                  <p className="text-sm text-muted">{m.phone}</p>
                </div>
                <div className="flex gap-2">
                  {manage && (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        action.mutate({
                          method: 'POST',
                          path: `/departments/${id}/members`,
                          body: { memberId: m.memberId, isLeader: !m.isLeader },
                        })
                      }
                    >
                      {m.isLeader ? 'Remove as leader' : 'Make leader'}
                    </Button>
                  )}
                  {(manage || !m.isLeader) && (
                    <Confirm
                      label="Remove"
                      question={`Remove ${m.name} from this department?`}
                      onConfirm={() =>
                        action.mutate({
                          method: 'DELETE',
                          path: `/departments/${id}/members/${m.memberId}`,
                        })
                      }
                    />
                  )}
                </div>
              </Row>
            ))}
          </Rows>
        )}
      </Loaded>
    </Page>
  );
}
