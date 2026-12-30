'use client';

import { Badge, Button } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import {
  Avatar,
  Confirm,
  FormButton,
  Loaded,
  Page,
  Panel,
  Split,
  Switch,
  Table,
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
      back={['/dashboard/departments', 'Departments']}
      description={department?.description}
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
      <Split
        aside={
          <Panel title="Add to the team">
            <div className="grid gap-3">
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
                <Switch label="Add as a leader" checked={asLeader} onChange={setAsLeader} />
              )}
            </div>
          </Panel>
        }
      >
        <Loaded query={members} empty="No one is in this department yet.">
          {(list) => (
            <Table
              caption="Department members"
              columns={['Name', 'Phone', 'Role', 'Actions']}
              rows={list.map((m) => ({
                key: m.memberId,
                cells: [
                  <span key="n" className="flex items-center gap-3 font-bold">
                    <Avatar name={m.name} className="size-9" />
                    {m.name}
                  </span>,
                  m.phone,
                  <Badge key="r" tone={m.isLeader ? 'ok' : 'plain'}>
                    {m.isLeader ? 'Leader' : 'Member'}
                  </Badge>,
                  <div key="a" className="flex flex-wrap gap-2">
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
                  </div>,
                ],
              }))}
            />
          )}
        </Loaded>
      </Split>
    </Page>
  );
}
