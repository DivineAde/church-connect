import Link from 'next/link';
import { Badge, buttonClass } from '@churchconnect/ui';
import { CommunityArt } from '@/features/marketing/community-art';
import { RoleExplorer } from '@/features/marketing/role-explorer';

// Keep "ready" truthful: move an item only when it works end to end.
const FEATURES = [
  {
    title: 'Accounts and roles',
    ready: true,
    text: 'Members register and verify their email. Administrators give each person the access their work needs.',
  },
  {
    title: 'Membership',
    ready: true,
    text: 'One record for each member, with departments, family links and joining date.',
  },
  {
    title: 'Visitor follow-up',
    ready: true,
    text: 'Register a first-time guest, assign an officer and note every call and visit.',
  },
  {
    title: 'Attendance and events',
    ready: true,
    text: 'Check people in by QR code and see who registered for each programme.',
  },
  {
    title: 'Pastoral care',
    ready: true,
    text: 'Prayer requests and counselling appointments, open only to the people assigned.',
  },
  {
    title: 'Welfare and volunteers',
    ready: true,
    text: 'Track requests for help through to completion, and schedule those who serve.',
  },
];

const SECURITY = [
  [
    'Passwords are never stored',
    'Only an Argon2id hash is kept, and five wrong attempts pause sign-in for 15 minutes.',
  ],
  [
    'Sessions stay out of scripts',
    'Sign-in uses HttpOnly cookies that rotate. A replayed token ends that session.',
  ],
  [
    'You control your devices',
    'See where your account is signed in and end any session from your account page.',
  ],
  [
    'Access is checked on the server',
    'Every protected request is checked against your current roles, and role changes are logged.',
  ],
];

const SAMPLE = [
  ['Adaeze Okafor', 'Church administrator'],
  ['Tunde Balogun', 'Department leader'],
  ['Grace Eze', 'Counsellor'],
  ['Ibrahim Danjuma', 'Usher'],
  ['Funke Adeyemi', 'Member'],
];

export default function LandingPage() {
  return (
    <>
      <section className="mx-auto grid min-h-[calc(100svh-4.25rem)] max-w-6xl content-center gap-10 px-5 py-12 lg:grid-cols-2 lg:items-center">
        <div className="enter grid gap-6">
          <h1 className="text-4xl leading-[1.05] font-extrabold sm:text-5xl">
            Church management software for your whole parish
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-muted">
            ChurchConnect is one private system for members, visitors, attendance and care. It is in
            development: membership, visitors, attendance, events, pastoral care, welfare and
            volunteering work today.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className={buttonClass()}>
              Create an account
            </Link>
            <Link href="/#features" className={buttonClass('secondary')}>
              See the features
            </Link>
          </div>
        </div>
        <div
          className="enter rounded-2xl bg-ink p-3 [animation-delay:120ms] sm:p-6"
          aria-label="Example of the user accounts screen"
          role="img"
        >
          <div className="rounded-xl bg-bg">
            <p className="border-b border-line p-4 font-display text-lg font-bold">User accounts</p>
            <ul className="divide-y divide-line">
              {SAMPLE.map(([name, role]) => (
                <li key={name} className="flex items-center justify-between gap-3 p-4">
                  <span className="font-medium">{name}</span>
                  <Badge tone={role === 'Member' ? 'plain' : 'ok'}>{role}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="features" className="bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">What ChurchConnect covers</h2>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-2xl bg-line md:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title} className="bg-bg p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xl font-bold">{f.title}</h3>
                  <Badge tone={f.ready ? 'ok' : 'plain'}>
                    {f.ready ? 'Available now' : 'Planned'}
                  </Badge>
                </div>
                <p className="mt-3 leading-relaxed text-muted">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="access" className="on-ink bg-ink text-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">Each role sees only its own work</h2>
          <p className="mt-4 mb-10 max-w-xl leading-relaxed text-white/80">
            A welfare case is not an usher’s business. Choose a role to see which areas it may open
            under the standard rules.
          </p>
          <RoleExplorer />
        </div>
      </section>

      <section id="security" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">How accounts are protected</h2>
        <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {SECURITY.map(([term, detail]) => (
            <div key={term} className="border-t-2 border-ink pt-4">
              <dt className="font-display text-xl font-bold">{term}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="on-ink bg-ink text-white">
        <div className="mx-auto grid max-w-4xl justify-items-center gap-6 px-5 pt-16 text-center">
          <h2 className="text-3xl font-bold sm:text-5xl">Join your church online</h2>
          <Link href="/register" className={buttonClass('lamp')}>
            Create an account
          </Link>
          <CommunityArt />
        </div>
      </section>
    </>
  );
}
