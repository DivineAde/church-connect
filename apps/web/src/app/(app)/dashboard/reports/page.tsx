'use client';

import { Button, Field } from '@churchconnect/ui';
import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { toCsvFile } from '@/features/admin/download';
import { day, Loaded, Page, Select, Stat, Stats, useGet, words } from '@/features/admin/kit';
import { Bars, Donut, type Point, Trend } from '@/features/reports/charts';

interface Compared {
  value: number;
  previous: number;
}
interface Overview {
  from: string;
  to: string;
  totals: { members: number; activeMembers: number; upcomingEvents: number };
  newMembers: Compared;
  visitors: Compared;
  attendance: Compared;
  trend: Point[];
  growth: Point[];
  departments: Point[];
  memberStatus: Point[];
  events: Point[];
  followUp: Point[];
  volunteers: { shifts: number; hours: number };
  prayer: Point[] | null;
  counselling: Point[] | null;
  welfare: Point[] | null;
}

const named = (list: Point[]) => list.map((p) => ({ ...p, label: words(p.label) }));

function Tile({ label, value, previous }: { label: string; value: number; previous?: number }) {
  return (
    <Stat
      label={label}
      value={value}
      hint={
        previous === undefined
          ? undefined
          : `${
              value === previous
                ? 'Same as'
                : `${value > previous ? 'Up' : 'Down'} ${Math.abs(value - previous)} on`
            } the period before`
      }
    />
  );
}

function csv(o: Overview) {
  const section = (title: string, list: Point[] | null) =>
    (list ?? []).map((p) => [title, p.name ? `${p.name} ${p.label}` : p.label, String(p.value)]);
  toCsvFile('report.csv', [
    ['Report', 'Item', 'Count'],
    ['Totals', 'Members', String(o.totals.members)],
    ['Totals', 'Active members', String(o.totals.activeMembers)],
    ['Period', 'New members', String(o.newMembers.value)],
    ['Period', 'Visitors', String(o.visitors.value)],
    ['Period', 'Attendance', String(o.attendance.value)],
    ['Period', 'Volunteer hours', String(o.volunteers.hours)],
    ...section('Attendance by session', o.trend),
    ...section('Members by month', o.growth),
    ...section('Departments', o.departments),
    ...section('Member status', o.memberStatus),
    ...section('Event registrations', o.events),
    ...section('Visitor follow-up', o.followUp),
    ...section('Prayer requests', o.prayer),
    ...section('Counselling', o.counselling),
    ...section('Welfare', o.welfare),
  ]);
}

export default function ReportsPage() {
  const [filters, setFilters] = useState({ from: '', to: '', departmentId: '', eventId: '' });
  const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
  const report = useGet<Overview>(`/reports/overview?${params}`);
  const departments = useGet<{ id: string; name: string }[]>('/departments');
  const upcoming = useGet<{ id: string; title: string }[]>('/events');
  const past = useGet<{ id: string; title: string }[]>('/events?when=past');
  const events = [...(upcoming.data?.data ?? []), ...(past.data?.data ?? [])];
  const set = (name: string) => (e: { target: { value: string } }) =>
    setFilters({ ...filters, [name]: e.target.value });

  return (
    <Page
      title="Reports"
      description="Attendance, growth and follow-up, over the period you choose."
      actions={
        <>
          <Button
            variant="secondary"
            disabled={!report.data}
            onClick={() => csv(report.data!.data)}
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden />
            Print or save as PDF
          </Button>
        </>
      }
    >
      <div className="grid gap-3 border border-line bg-bg p-5 sm:grid-cols-2 rounded-card xl:grid-cols-4 print:hidden">
        <Field label="From" type="date" value={filters.from} onChange={set('from')} />
        <Field label="To" type="date" value={filters.to} onChange={set('to')} />
        <Select
          label="Department"
          value={filters.departmentId}
          onChange={(v) => setFilters({ ...filters, departmentId: v })}
        >
          <option value="">All</option>
          {departments.data?.data.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
        <Select
          label="Event"
          value={filters.eventId}
          onChange={(v) => setFilters({ ...filters, eventId: v })}
        >
          <option value="">All</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </Select>
      </div>
      <Loaded query={report}>
        {(o) => (
          <>
            <p className="text-muted">
              {day(o.from)} to {day(new Date(new Date(o.to).getTime() - 1).toISOString())}. Without
              dates this shows the last 90 days. The department filter narrows members, attendance
              and departments; the event filter narrows attendance and event figures.
            </p>
            <Stats>
              <Tile label="Members" value={o.totals.members} />
              <Tile label="Active members" value={o.totals.activeMembers} />
              <Tile label="New members" {...o.newMembers} />
              <Tile label="Visitors" {...o.visitors} />
              <Tile label="Attendance" {...o.attendance} />
              <Tile label="Upcoming events" value={o.totals.upcomingEvents} />
              <Tile label="Shifts served" value={o.volunteers.shifts} />
              <Tile label="Volunteer hours" value={o.volunteers.hours} />
            </Stats>
            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
              <Trend
                title="Attendance by session"
                data={o.trend.map((p) => ({ ...p, label: day(p.label) }))}
              />
              <Trend title="Membership growth" data={o.growth} area />
              <Bars title="Department membership" data={o.departments} horizontal />
              <Donut title="Members by status" data={named(o.memberStatus)} />
              <Bars title="Registrations by event" data={o.events} horizontal />
              <Bars title="Visitor follow-up" data={named(o.followUp)} horizontal />
              {o.prayer && (
                <Bars title="Prayer requests by status" data={named(o.prayer)} horizontal />
              )}
              {o.counselling && (
                <Bars title="Counselling by status" data={named(o.counselling)} horizontal />
              )}
              {o.welfare && <Bars title="Welfare by status" data={named(o.welfare)} horizontal />}
            </div>
          </>
        )}
      </Loaded>
    </Page>
  );
}
