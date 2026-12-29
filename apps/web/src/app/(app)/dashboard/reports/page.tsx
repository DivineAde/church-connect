'use client';

import { Button, Card, Field } from '@churchconnect/ui';
import { useState } from 'react';
import { toCsvFile } from '@/features/admin/download';
import { day, Loaded, Page, useGet, words } from '@/features/admin/kit';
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
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
      {previous !== undefined && (
        <p className="text-sm text-muted">
          {value === previous
            ? 'Same as'
            : `${value > previous ? 'Up' : 'Down'} ${Math.abs(value - previous)} on`}{' '}
          the period before
        </p>
      )}
    </Card>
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
  const select = 'min-h-11 w-full rounded-lg border border-line-strong bg-bg px-3';

  return (
    <Page
      title="Reports"
      actions={
        <>
          <Button
            variant="secondary"
            disabled={!report.data}
            onClick={() => csv(report.data!.data)}
          >
            Export CSV
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            Print or save as PDF
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        <Field label="From" type="date" value={filters.from} onChange={set('from')} />
        <Field label="To" type="date" value={filters.to} onChange={set('to')} />
        <label className="grid gap-1.5">
          <span className="font-medium">Department</span>
          <select className={select} value={filters.departmentId} onChange={set('departmentId')}>
            <option value="">All</option>
            {departments.data?.data.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="font-medium">Event</span>
          <select className={select} value={filters.eventId} onChange={set('eventId')}>
            <option value="">All</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Loaded query={report}>
        {(o) => (
          <>
            <p className="text-muted">
              {day(o.from)} to {day(new Date(new Date(o.to).getTime() - 1).toISOString())}. Without
              dates this shows the last 90 days. The department filter narrows members, attendance
              and departments; the event filter narrows attendance and event figures.
            </p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile label="Members" value={o.totals.members} />
              <Tile label="Active members" value={o.totals.activeMembers} />
              <Tile label="New members" {...o.newMembers} />
              <Tile label="Visitors" {...o.visitors} />
              <Tile label="Attendance" {...o.attendance} />
              <Tile label="Upcoming events" value={o.totals.upcomingEvents} />
              <Tile label="Shifts served" value={o.volunteers.shifts} />
              <Tile label="Volunteer hours" value={o.volunteers.hours} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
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
