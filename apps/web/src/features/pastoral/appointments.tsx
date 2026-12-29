import { formatDateTime } from '@churchconnect/shared';
import { Badge } from '@churchconnect/ui';
import Link from 'next/link';
import { Row, Rows, words } from '@/features/admin/kit';

export interface Appointment {
  id: string;
  category: string;
  mode: string;
  status: string;
  preferredAt: string;
  alternativeAt: string | null;
  scheduledAt: string | null;
  venue: string | null;
  requester: string | null;
  counsellor: string | null;
  counsellorId: string | null;
}

export const statusLabel = (a: Appointment) =>
  a.status === 'APPROVED' ? 'New time suggested' : words(a.status);

export function Appointments({ items, staff }: { items: Appointment[]; staff?: boolean }) {
  return (
    <Rows>
      {items.map((a) => (
        <Row key={a.id}>
          <div>
            <Link
              href={`/dashboard/counselling/${a.id}`}
              className="font-semibold text-brand underline"
            >
              {words(a.category)}
              {staff && `, ${a.requester}`}
            </Link>
            <p className="text-sm text-muted">
              {formatDateTime(a.scheduledAt ?? a.preferredAt)}, {words(a.mode).toLowerCase()}
              {a.counsellor && `, with ${a.counsellor}`}
            </p>
          </div>
          <Badge tone={a.status === 'SCHEDULED' ? 'ok' : 'plain'}>{statusLabel(a)}</Badge>
        </Row>
      ))}
    </Rows>
  );
}
