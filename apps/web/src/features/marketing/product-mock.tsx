import { Bell, CalendarDays, HandHeart, LayoutGrid, Search, UserPlus, Users } from 'lucide-react';
import { Mark } from '@/components/logo';

const NAV = [
  [LayoutGrid, 'Overview'],
  [Users, 'Members'],
  [UserPlus, 'Visitors'],
  [CalendarDays, 'Events'],
  [HandHeart, 'Prayer'],
] as const;

const BARS = [46, 62, 55, 71, 58, 80, 74, 92];

/** A drawing of the dashboard with made-up figures. Not a screenshot, and it says so. */
export function ProductMock() {
  return (
    <div
      role="img"
      aria-label="Illustration of the ChurchConnect dashboard with sample figures"
      className="grid bg-surface text-[10px] shadow-lift overflow-hidden rounded-t-card sm:text-xs md:grid-cols-[12rem_1fr]"
    >
      <div className="hidden content-start gap-1 bg-[#07080b] p-4 text-white md:grid">
        <p className="mb-4 flex items-center gap-2 text-base font-bold">
          <Mark size={22} />
          ChurchConnect
        </p>
        {NAV.map(([Icon, label], i) => (
          <p
            key={label}
            className={`flex items-center gap-2 rounded-tile p-2 ${i === 0 ? 'bg-white/12' : ''}`}
          >
            <Icon className="size-3.5" />
            {label}
          </p>
        ))}
      </div>
      <div className="grid content-start gap-3 p-3 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-base font-medium sm:text-xl">Sunday overview</p>
          <p className="hidden flex-1 items-center gap-2 bg-bg p-2 text-muted sm:flex sm:max-w-56 rounded-tile">
            <Search className="size-3.5" />
            Search pages
          </p>
          <span className="rounded-tile bg-bg p-2">
            <Bell className="size-3.5" />
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            ['Present', '412'],
            ['First-time guests', '18'],
            ['Serving today', '56'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-tile bg-bg p-2 sm:p-3">
              <p className="text-muted">{label}</p>
              <p className="text-lg font-medium sm:text-2xl">{value}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
          <div className="rounded-tile bg-bg p-3">
            <p className="mb-3 font-medium">Attendance, last eight Sundays</p>
            <div className="flex h-28 items-end gap-2 sm:h-40">
              {BARS.map((h, i) => (
                <span key={i} className="flex-1 rounded-t bg-chart" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="hidden content-between rounded-tile bg-gradient-to-br from-[#4f7ee0] to-[#1a1272] p-4 text-white sm:grid">
            <p className="text-sm">Follow-up due</p>
            <p className="text-4xl font-medium">7</p>
            <p>guests waiting for a call this week</p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ['Choir rehearsal', 'Saturday, 4:00 pm'],
            ['Youth retreat', '42 registered'],
          ].map(([title, detail]) => (
            <div key={title} className="flex items-center gap-3 bg-bg p-2 rounded-tile">
              <span className="grid size-8 place-items-center bg-surface rounded-tile">
                <CalendarDays className="size-4" />
              </span>
              <span>
                <span className="block font-medium">{title}</span>
                <span className="text-muted">{detail}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
