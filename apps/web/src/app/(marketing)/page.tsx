import { type Permission, ROLE_PERMISSIONS, ROLES, type Role } from '@churchconnect/shared';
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
  Plus,
  QrCode,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CountUp } from '@/components/count-up';
import { Mark } from '@/components/logo';
import { CommunityArt } from '@/features/marketing/community-art';
import { Marquee } from '@/features/marketing/marquee';
import { ProductMock } from '@/features/marketing/product-mock';
import { Promises } from '@/features/marketing/promises';
import { Steps } from '@/features/marketing/steps';

// Every entry here works today. Do not list anything that does not.
const MODULES = [
  [
    'Membership',
    'One record each',
    'Members with their number, contacts, status, photo, departments and history. Import and export as CSV.',
  ],
  [
    'Visitor follow-up',
    'Nobody forgotten',
    'First-time guests register themselves, an officer is assigned and every contact is noted.',
  ],
  [
    'Attendance',
    'Scan or tick',
    'Open a session, let members check in by QR code, or mark them present yourself.',
  ],
  [
    'Events',
    'Know who is coming',
    'Publish a programme, set the number of places and see who has registered.',
  ],
  [
    'Pastoral care',
    'Private by default',
    'Prayer requests and counselling appointments, open only to the people assigned.',
  ],
  [
    'Welfare and volunteers',
    'Follow it through',
    'Track requests for help to completion, and schedule those who serve.',
  ],
];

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

const QUESTIONS = [
  [
    'Who can read a prayer request?',
    'Pastoral leaders and the person they assign. The wider prayer team reads it only if you tick the box that shares it.',
  ],
  [
    'Do visitors need an account?',
    'No. The visit, prayer and help pages can be used without one. An account lets you follow your request.',
  ],
  [
    'How do members check in?',
    'Whoever takes attendance shows a QR code. Members scan it with their phone camera and confirm.',
  ],
  [
    'Can a worker see everything?',
    'No. Each role opens only its own areas, and the server checks that on every request.',
  ],
  [
    'What emails are sent?',
    'Account emails such as verification and password reset, and any notices you switch on. Care details are never put in an email.',
  ],
  [
    'Is there a website for our parish?',
    'Yes. Service times, events, sermons, outreach and contacts are edited in church settings.',
  ],
];

const band = 'mx-auto max-w-[84rem] px-2 py-2 sm:px-4';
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

export default function LandingPage() {
  return (
    <main id="main">
      <section className={band}>
        <div className={cn(panel, 'px-4 py-16 text-center sm:py-28')}>
          <div className="dots absolute inset-0" aria-hidden />
          <Rings />
          <div className="enter relative grid justify-items-center gap-6">
            <Tag>Church management software</Tag>
            <h1 className="headline max-w-4xl text-[2.6rem] leading-[1.06] font-medium sm:text-7xl">
              One home{' '}
              <Chip className="bg-gradient-to-br from-[#45dcec] to-[#2a55b8]">
                <Users className="size-[0.5em]" />
              </Chip>{' '}
              for your
              <br className="max-sm:hidden" /> whole{' '}
              <Chip className="bg-ink">
                <Mark size={28} className="size-[0.6em]" />
              </Chip>{' '}
              parish
            </h1>
            <p className="max-w-xl leading-relaxed text-muted sm:text-lg">
              ChurchConnect keeps members, visitors, attendance and care in one private system, so
              that the people who serve can look after the people who come.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/#modules" className={buttonClass('secondary')}>
                See the modules
              </Link>
              <Link href="/register" className={buttonClass()}>
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </section>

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

      <section id="about" className={band}>
        <div className={cn(panel, 'grid gap-10 p-6 sm:p-12 lg:grid-cols-2')}>
          <div className="dots absolute inset-0" aria-hidden />
          <div data-reveal className="relative grid content-start justify-items-start gap-8">
            <Tag>About</Tag>
            <h2 className="text-4xl leading-[1.1] font-medium sm:text-5xl">
              A church is people first. The records should help you care for them.
            </h2>
            <div className="grid max-w-sm gap-3">
              <h3 className="text-xl font-medium">Built for how a parish works</h3>
              <p className="leading-relaxed text-muted">
                Ushers, department leaders, counsellors and pastors each get the part they need, and
                nothing that is not theirs to see.
              </p>
            </div>
            <p className="flex items-center gap-4 border border-brand/40 bg-bg px-5 py-3 shadow-lift rounded-card">
              <span className="text-3xl font-medium">
                <CountUp value={ROLES.length} />
              </span>
              <span className="text-sm text-muted">
                roles, each with its
                <br />
                own permissions
              </span>
            </p>
          </div>
          <div data-reveal className="relative flex flex-col justify-end gap-3">
            <div className="grad-dusk relative w-full overflow-hidden px-4 pt-8 pb-4 sm:pt-24 rounded-card">
              <div className="dots-light absolute inset-0 opacity-40" aria-hidden />
              <div className="relative">
                <CommunityArt />
              </div>
            </div>
            <div
              className="order-first grid gap-3 sm:absolute sm:top-0 sm:-right-4"
              aria-label="Examples of notices"
              role="list"
            >
              {[
                [UserPlus, 'New visitor', 'Assigned for follow-up'],
                [QrCode, 'Checked in', 'Sunday service'],
              ].map(([Icon, title, detail]) => {
                const I = Icon as typeof UserPlus;
                return (
                  <p
                    role="listitem"
                    key={title as string}
                    className="flex items-center gap-3 bg-white/95 py-3 pr-6 pl-3 shadow-lift rounded-card"
                  >
                    <span className="grid size-11 place-items-center bg-surface text-brand rounded-tile">
                      <I className="size-5" aria-hidden />
                    </span>
                    <span className="text-sm">
                      <span className="block text-muted">{title as string}</span>
                      <span className="font-medium">{detail as string}</span>
                    </span>
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className={band}>
        <Marquee items={EVERYTHING} />
      </div>

      <section className={cn(band, 'grid gap-4 md:grid-cols-2')} aria-label="At a glance">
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

      <section id="modules" className={band}>
        <div className={cn(panel, 'p-4 py-14 sm:p-12')}>
          <div data-reveal className="grid justify-items-center gap-5 text-center">
            <Tag>Modules</Tag>
            <h2 className="max-w-2xl text-4xl leading-[1.12] font-medium sm:text-5xl">
              Everything a parish keeps track of
            </h2>
          </div>
          <ul className="mt-10 grid gap-3">
            {MODULES.map(([name, line, text], i) => (
              <li
                key={name}
                data-reveal
                className="group grid gap-2 border border-line p-5 rounded-card transition-colors hover:bg-ink hover:text-white md:grid-cols-[1fr_1fr_1.4fr] md:items-center md:gap-8 md:p-8"
                style={{ transitionDelay: `${(i % 3) * 40}ms` }}
              >
                <h3 className="text-xl font-medium sm:text-2xl">{name}</h3>
                <p className="text-lg text-muted group-hover:text-white/80 sm:text-xl">{line}</p>
                <p className="leading-relaxed text-muted group-hover:text-white/80">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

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

      <section className={cn(band, 'grid gap-4 lg:grid-cols-2')}>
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

      <section className={band}>
        <div className="grad-sky relative overflow-hidden p-4 py-10 sm:p-12">
          <div className="dots-light absolute inset-0 opacity-40" aria-hidden />
          <div className="relative">
            <Steps />
          </div>
        </div>
      </section>

      <section id="roles" className={band}>
        <div className={cn(panel, 'p-4 py-14 sm:p-12')}>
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
                  <Link href="/register" className={buttonClass('primary', 'mt-auto')}>
                    Create an account
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="security" className={band}>
        <div className={cn(panel, 'p-4 py-14 sm:p-12')}>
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

      <section id="questions" className={band}>
        <div className={cn(panel, 'grid gap-10 p-4 py-14 sm:p-12 lg:grid-cols-[2fr_3fr]')}>
          <div data-reveal className="grid content-start justify-items-start gap-6">
            <Tag>Questions</Tag>
            <h2 className="text-4xl leading-[1.08] font-medium sm:text-6xl">
              Frequently asked questions
            </h2>
            <p className="max-w-60 text-muted">Read how your information is handled.</p>
            <Link href="/privacy" className={buttonClass()}>
              Privacy notice
            </Link>
          </div>
          <div className="grid content-start gap-2">
            {QUESTIONS.map(([question, answer]) => (
              <details key={question} data-reveal className="group rounded-card border border-line">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-medium hover:bg-surface [&::-webkit-details-marker]:hidden rounded-card">
                  {question}
                  <Plus
                    className="size-5 shrink-0 transition-transform group-open:rotate-45"
                    aria-hidden
                  />
                </summary>
                <p className="px-5 pb-5 leading-relaxed text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={band}>
        <div className="grad-dusk on-ink relative overflow-hidden px-4 py-20 text-center text-white sm:py-28">
          <div className="dots-light absolute inset-0 opacity-50" aria-hidden />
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
            <Link href="/register" className={buttonClass('light')}>
              Create an account
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
