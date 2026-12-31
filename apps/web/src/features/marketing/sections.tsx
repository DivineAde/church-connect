import { type Permission, ROLE_PERMISSIONS, type Role } from '@churchconnect/shared';
import { buttonClass, cn } from '@churchconnect/ui';
import {
  Baby,
  Bell,
  Check,
  DoorOpen,
  HandHeart,
  Mic2,
  Minus,
  Music2,
  QrCode,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { JoinLink } from '@/components/account-links';
import type { ReactNode } from 'react';
import { CountUp } from '@/components/count-up';
import { Mark } from '@/components/logo';
import { Marquee } from './marquee';
import { ProductMock } from './product-mock';
import { Promises } from './promises';
import { Steps } from './steps';

const EVERYTHING = [
  'Members',
  'Visitors',
  'Departments',
  'Attendance',
  'Events',
  'Announcements',
  'Prayer',
  'Counselling',
  'Welfare',
  'Volunteering',
  'Notifications',
  'Reports',
  'Parish website',
  'Audit log',
];

const AREAS: [string, Permission][] = [
  ['Member records', 'members.read'],
  ['Taking attendance', 'attendance.create'],
  ['Registering visitors', 'visitors.create'],
  ['Leading a department', 'departments.lead'],
  ['Managing events', 'events.manage'],
  ['Visitor follow-up', 'visitors.follow_up'],
  ['Posting announcements', 'announcements.manage'],
  ['Prayer requests', 'prayer_requests.read'],
  ['Counselling', 'counselling.manage'],
  ['Welfare requests', 'welfare.manage'],
  ['User accounts', 'users.manage'],
];

const PLANS: [Role, string, string][] = [
  ['USHER', 'Usher', 'Welcoming guests and recording who is present.'],
  ['DEPARTMENT_LEADER', 'Department leader', 'Looking after one team, its list and attendance.'],
  ['PASTOR', 'Pastor', 'Pastoral oversight of people and care.'],
  ['CHURCH_ADMIN', 'Church administrator', 'Running the day-to-day records of the parish.'],
];

const TEAMS = [
  [Music2, 'Choir'],
  [DoorOpen, 'Ushering'],
  [Video, 'Media'],
  [Baby, 'Children'],
  [HandHeart, 'Prayer'],
  [Mic2, 'Youth'],
] as const;



const band = 'py-1';
const panel = 'relative overflow-hidden bg-bg';

function Tag({ children, light }: { children: ReactNode; light?: boolean }) {
  return (
    <p
      className={cn(
        'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-btn',
        light ? 'border border-white/30 bg-white/15 text-white' : 'bg-bg shadow-lift',
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </p>
  );
}

/** A small picture set inside a headline. */
function Chip({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'mx-1 inline-grid h-[0.82em] w-[1.35em] -translate-y-[0.04em] place-items-center align-middle text-white shadow-lift rounded-[0.22em]',
        className,
      )}
    >
      {children}
    </span>
  );
}

function Rings({ light }: { light?: boolean }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 left-1/2 size-0 -translate-x-1/2"
    >
      {[120, 190, 260].map((size) => (
        <span
          key={size}
          className={cn(
            'absolute top-14 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full border-8',
            light ? 'border-white/8' : 'border-ink/[0.025]',
          )}
          style={{ width: size, height: size }}
        />
      ))}
    </div>
  );
}

export { Hero } from './hero';

export function Preview() {
  return (
      <section className={band}>
        <div className="grad-sky relative overflow-hidden px-3 pt-10 sm:px-10 sm:pt-20">
          <div className="dots-light absolute inset-0 opacity-50" aria-hidden />
          <div data-reveal className="relative mx-auto max-w-5xl">
            <div className="mx-[10%] h-6 rounded-t-card bg-white/30" aria-hidden />
            <div className="mx-[5%] h-6 rounded-t-card bg-white/50" aria-hidden />
            <ProductMock />
          </div>
        </div>
      </section>
  );
}

export { About } from './about';

export function Ticker() {
  return (
      <div className={band}>
        <Marquee items={EVERYTHING} />
      </div>
  );
}

export function Glance() {
  return (
      <section className={cn(band, 'grid gap-2 md:grid-cols-2')} aria-label="At a glance">
        <div
          data-reveal
          className="grad-deep flex min-h-96 flex-col justify-between p-8 text-white"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="max-w-48 text-white/75">One system, in place of notebooks and sheets</p>
            <span className="grid size-11 place-items-center bg-white/15 rounded-tile" aria-hidden>
              <Mark size={22} />
            </span>
          </div>
          <div>
            <p className="text-2xl">Areas of church life covered</p>
            <p className="text-[9rem] leading-none font-medium tracking-tighter text-white/90 sm:text-[11rem]">
              <CountUp value={EVERYTHING.length} />
            </p>
            <div className="h-0.5 bg-gradient-to-r from-white to-white/10" />
          </div>
        </div>
        <div
          data-reveal
          className="relative grid min-h-96 place-items-center overflow-hidden bg-[#c5e6f5] p-8"
        >
          <div className="grid w-full max-w-xs gap-4 bg-white p-6 text-center shadow-lift rounded-card">
            <p className="font-medium">Scan to check in</p>
            <QrCode className="mx-auto size-40" strokeWidth={1} aria-hidden />
            <p className="text-sm text-muted">Members point their phone camera here.</p>
          </div>
        </div>
      </section>
  );
}

export { Modules } from './modules';

export function Why() {
  return (
      <section className={band}>
        <div className={cn(panel, 'px-4 py-20 text-center sm:py-32')}>
          <div data-reveal className="grid justify-items-center gap-8">
            <Tag>Why it exists</Tag>
            <h2 className="max-w-4xl text-3xl leading-[1.25] font-medium sm:text-6xl sm:leading-[1.2]">
              So that every visitor is{' '}
              <Chip className="bg-gradient-to-br from-[#b9a3ea] to-[#343ab5]">
                <UserPlus className="size-[0.5em]" />
              </Chip>{' '}
              remembered, and every request{' '}
              <Chip className="bg-ink">
                <Bell className="size-[0.5em]" />
              </Chip>{' '}
              reaches someone who cares
            </h2>
          </div>
        </div>
      </section>
  );
}

export function Teams() {
  return (
      <section className={cn(band, 'grid gap-2 lg:grid-cols-2')}>
        <div data-reveal className={cn(panel, 'flex flex-col justify-between gap-16 p-6 sm:p-10')}>
          <div className="grid justify-items-start gap-6">
            <Tag>Departments</Tag>
            <h2 className="max-w-md text-3xl leading-tight font-medium sm:text-4xl">
              Every team that serves, with its own leader and list.
            </h2>
          </div>
          <ul className="flex flex-wrap gap-3">
            {TEAMS.map(([Icon, name]) => (
              <li
                key={name}
                className="flex items-center gap-3 bg-surface p-2 pr-5 text-xl font-medium sm:text-3xl rounded-control"
              >
                <span className="grid size-11 place-items-center bg-bg text-brand rounded-tile">
                  <Icon className="size-5" aria-hidden />
                </span>
                {name}
              </li>
            ))}
          </ul>
        </div>
        <figure data-reveal className="grad-dusk relative flex min-h-[30rem] items-end p-4 sm:p-8">
          <div className="dots-light absolute inset-0 opacity-30" aria-hidden />
          <Mark size={260} className="absolute top-10 left-1/2 -translate-x-1/2 text-white/90" />
          <div className="relative w-full border border-white/25 bg-white/10 p-6 text-white backdrop-blur rounded-card">
            <blockquote className="text-2xl leading-snug sm:text-3xl">
              “Let all things be done decently and in order.”
            </blockquote>
            <figcaption className="mt-4 border-l-2 border-white pl-3 text-sm">
              1 Corinthians 14:40, King James Version
            </figcaption>
          </div>
        </figure>
      </section>
  );
}

export function Journey() {
  return (
      <section className={band}>
        <div className="wide grad-sky relative overflow-hidden p-4 py-10 sm:p-12">
          <div className="dots-light absolute inset-0 opacity-40" aria-hidden />
          <div className="relative">
            <Steps />
          </div>
        </div>
      </section>
  );
}

export function Roles() {
  return (
      <section id="roles" className={band}>
        <div className={cn(panel, 'wide p-4 py-14 sm:p-12')}>
          <div data-reveal className="grid gap-6 md:grid-cols-2 md:items-end">
            <div className="grid justify-items-start gap-5">
              <Tag>Roles</Tag>
              <h2 className="text-4xl leading-[1.12] font-medium sm:text-5xl">
                Each role sees only its own work.
              </h2>
            </div>
            <p className="max-w-sm leading-relaxed text-muted md:justify-self-end">
              A welfare case is not an usher’s business. These four are examples, read from the same
              table of permissions the server enforces.
            </p>
          </div>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map(([role, name, about], i) => {
              const last = i === PLANS.length - 1;
              return (
                <div
                  key={role}
                  data-reveal
                  className="flex flex-col gap-5 border border-line p-2 rounded-card"
                >
                  <div
                    className={cn(
                      'grid gap-4 rounded-tile p-4',
                      last ? 'grad-dusk text-white' : 'bg-surface',
                    )}
                  >
                    <p className="justify-self-start bg-white px-3 py-1 text-sm font-medium text-ink rounded-full">
                      {name}
                    </p>
                    <p className="text-3xl font-medium">
                      <CountUp
                        value={AREAS.filter(([, p]) => ROLE_PERMISSIONS[role].includes(p)).length}
                      />
                      <span className={cn('text-sm', last ? 'text-white/80' : 'text-muted')}>
                        {' '}
                        of {AREAS.length} staff areas
                      </span>
                    </p>
                  </div>
                  <p className="min-h-12 px-3 text-sm text-muted">{about}</p>
                  <ul className="grid gap-2 border-t border-line px-3 pt-4 text-sm">
                    {AREAS.map(([area, permission]) => {
                      const open = ROLE_PERMISSIONS[role].includes(permission);
                      return (
                        <li
                          key={area}
                          className={cn('flex items-center gap-2', !open && 'text-muted')}
                        >
                          {open ? (
                            <Check className="size-4 shrink-0 text-ok" aria-hidden />
                          ) : (
                            <Minus className="size-4 shrink-0" aria-hidden />
                          )}
                          {area}
                          <span className="sr-only">{open ? ': can open' : ': no access'}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <JoinLink className={buttonClass('primary', 'mt-auto')} />
                </div>
              );
            })}
          </div>
        </div>
      </section>
  );
}

export function Security() {
  return (
      <section id="security" className={band}>
        <div className={cn(panel, 'wide p-4 py-14 sm:p-12')}>
          <div data-reveal className="mb-10 grid justify-items-start gap-5">
            <Tag>Security</Tag>
            <h2 className="max-w-lg text-4xl leading-[1.12] font-medium sm:text-5xl">
              How accounts are protected
            </h2>
          </div>
          <div data-reveal>
            <Promises />
          </div>
        </div>
      </section>
  );
}

export { Questions } from './faq';

export function Cta() {
  return (
      <section className={band}>
        <div className="grad-dusk on-ink relative overflow-hidden px-4 py-20 text-center text-white sm:py-28">
          <Rings light />
          <div data-reveal className="relative grid justify-items-center gap-6">
            <Tag light>Get started</Tag>
            <h2 className="max-w-3xl text-4xl leading-[1.15] font-medium sm:text-6xl">
              Ready{' '}
              <Chip className="bg-white/90 !text-brand">
                <Users className="size-[0.5em]" />
              </Chip>{' '}
              to join your{' '}
              <Chip className="bg-ink">
                <Mark size={28} className="size-[0.6em]" />
              </Chip>{' '}
              church online?
            </h2>
            <p className="max-w-md text-white/85">
              Create your account, confirm your email and your church administrator can link you to
              your member record.
            </p>
            <JoinLink className={buttonClass('light')} />
          </div>
        </div>
      </section>
  );
}

