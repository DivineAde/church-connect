'use client';

import { formatDateTime } from '@churchconnect/shared';
import { Badge, Button } from '@churchconnect/ui';
import { Download, QrCode } from 'lucide-react';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { toCsvFile } from '@/features/admin/download';
import {
  Avatar,
  Confirm,
  Loaded,
  Page,
  Panel,
  Split,
  Stat,
  Stats,
  Table,
  useAction,
  useGet,
} from '@/features/admin/kit';
import { MemberPicker } from '@/features/admin/member-picker';

interface Session {
  title: string;
  startsAt: string;
  checkInCode: string;
  records: { id: string; name: string; visitor: boolean; method: string }[];
}

function CheckInCode({ code }: { code: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    // The code sits after "#", so it is not written to server logs.
    void QRCode.toDataURL(`${window.location.origin}/check-in#code=${code}`, {
      width: 480,
      margin: 1,
    }).then(setSrc);
  }, [code]);
  return (
    <Panel title="Scan to check in">
      <div className="grid justify-items-center gap-3 text-center">
        {src ? (
          <img
            src={src}
            alt="Check-in QR code"
            className="w-full max-w-72 rounded-card border border-line p-2"
          />
        ) : (
          <div className="size-60" />
        )}
        <p className="max-w-sm text-sm text-muted">
          Members point their phone camera here. It works from one hour before the start until four
          hours after.
        </p>
      </div>
    </Panel>
  );
}

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const query = useGet<Session>(`/attendance/sessions/${id}`);
  const action = useAction();
  const [showCode, setShowCode] = useState(false);

  return (
    <Loaded query={query}>
      {(s) => (
        <Page
          title={s.title}
          back={['/dashboard/attendance', 'Attendance']}
          description={formatDateTime(s.startsAt)}
          actions={
            <>
              <Button onClick={() => setShowCode(!showCode)}>
                <QrCode className="size-4" aria-hidden />
                {showCode ? 'Hide QR code' : 'Show QR code'}
              </Button>
              <Button
                variant="secondary"
                disabled={!s.records.length}
                onClick={() =>
                  toCsvFile('attendance.csv', [
                    ['Name', 'Type', 'Method'],
                    ...s.records.map((r) => [r.name, r.visitor ? 'Visitor' : 'Member', r.method]),
                  ])
                }
              >
                <Download className="size-4" aria-hidden />
                Export CSV
              </Button>
            </>
          }
        >
          <Stats>
            <Stat label="Present" value={s.records.length} />
            <Stat label="Members" value={s.records.filter((r) => !r.visitor).length} />
            <Stat label="Visitors" value={s.records.filter((r) => r.visitor).length} />
            <Stat label="By QR code" value={s.records.filter((r) => r.method === 'QR').length} />
          </Stats>
          <Split
            aside={
              <>
                {showCode && <CheckInCode code={s.checkInCode} />}
                <Panel title="Mark by hand">
                  <MemberPicker
                    label="Mark a member present"
                    action="Present"
                    onPick={(memberId) =>
                      action.mutate({
                        method: 'POST',
                        path: `/attendance/sessions/${id}/records`,
                        body: { memberId },
                      })
                    }
                  />
                </Panel>
              </>
            }
          >
            {s.records.length === 0 ? (
              <p className="border border-dashed border-line-strong p-8 text-center text-muted rounded-card">
                No one is marked present yet.
              </p>
            ) : (
              <Table
                caption="Present"
                columns={['Name', 'Type', 'Recorded', 'Actions']}
                rows={s.records.map((r) => ({
                  key: r.id,
                  cells: [
                    <span key="n" className="flex items-center gap-3 font-bold">
                      <Avatar name={r.name} className="size-9" />
                      {r.name}
                    </span>,
                    <Badge key="t">{r.visitor ? 'Visitor' : 'Member'}</Badge>,
                    r.method === 'QR' ? 'QR code' : 'By hand',
                    <Confirm
                      key="x"
                      label="Remove"
                      question={`Remove ${r.name} from this session? The correction is logged.`}
                      onConfirm={() =>
                        action.mutate({
                          method: 'DELETE',
                          path: `/attendance/sessions/${id}/records/${r.id}`,
                        })
                      }
                    />,
                  ],
                }))}
              />
            )}
          </Split>
        </Page>
      )}
    </Loaded>
  );
}
