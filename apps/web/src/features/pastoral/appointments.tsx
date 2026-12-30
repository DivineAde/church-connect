import { formatDateTime } from '@churchconnect/shared';
import Link from 'next/link';
import { rowLink, Status, Table, words } from '@/features/admin/kit';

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
    <Table
      caption="Appointments"
      columns={[staff ? 'Subject and person' : 'Subject', 'When', 'Meeting', 'Status']}
      rows={items.map((a) => ({
        key: a.id,
        cells: [
          <Link key="c" href={`/dashboard/counselling/${a.id}`} className={rowLink}>
            {words(a.category)}
            {staff && `, ${a.requester}`}
          </Link>,
          formatDateTime(a.scheduledAt ?? a.preferredAt),
          `${words(a.mode)}${a.counsellor ? `, with ${a.counsellor}` : ''}`,
          <Status key="s" value={a.status} label={statusLabel(a)} />,
        ],
      }))}
    />
  );
}
