'use client';

import { Badge, Button, Card } from '@churchconnect/ui';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { toCsvFile } from '@/features/admin/download';
import { Confirm, Loaded, Page, Row, Rows, useAction, useGet } from '@/features/admin/kit';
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
    <Card className="grid justify-items-center gap-3 text-center">
      <h2 className="text-xl font-bold">Scan to check in</h2>
      {src ? (
        <img src={src} alt="Check-in QR code" className="w-60" />
      ) : (
        <div className="size-60" />
      )}
      <p className="max-w-sm text-muted">
        Members point their phone camera here. It works from one hour before the start until four
        hours after.
      </p>
    </Card>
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
          actions={
            <>
              <Button variant="secondary" onClick={() => setShowCode(!showCode)}>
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
                Export CSV
              </Button>
            </>
          }
        >
          {showCode && <CheckInCode code={s.checkInCode} />}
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
          <h2 className="text-xl font-bold">{s.records.length} present</h2>
          {s.records.length > 0 && (
            <Rows>
              {s.records.map((r) => (
                <Row key={r.id}>
                  <p className="font-medium">
                    {r.name} {r.method === 'QR' && <Badge>QR</Badge>}{' '}
                    {r.visitor && <Badge>Visitor</Badge>}
                  </p>
                  <Confirm
                    label="Remove"
                    question={`Remove ${r.name} from this session? The correction is logged.`}
                    onConfirm={() =>
                      action.mutate({
                        method: 'DELETE',
                        path: `/attendance/sessions/${id}/records/${r.id}`,
                      })
                    }
                  />
                </Row>
              ))}
            </Rows>
          )}
        </Page>
      )}
    </Loaded>
  );
}
