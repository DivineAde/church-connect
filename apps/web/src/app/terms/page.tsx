import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Terms of use' };

const PARTS = [
  [
    'Who may use this',
    'Members, workers and visitors of the church, for church matters. Keep your password to yourself and tell an administrator if you think someone else has used your account.',
  ],
  [
    'Other people’s information',
    'Workers who see member, visitor or care records may use them only for the duty they were given, and may not copy them elsewhere or share them.',
  ],
  [
    'Care requests',
    'Prayer, counselling and welfare requests are not an emergency service. If a life is at risk, call 112. A welfare request is considered but cannot be guaranteed.',
  ],
  [
    'Accounts',
    'The church may switch off an account that is misused. You may ask for your account to be closed.',
  ],
];

export default function TermsPage() {
  return (
    <main id="main" className="mx-auto grid max-w-2xl gap-6 px-5 py-16">
      <h1 className="text-4xl font-bold">Terms of use</h1>
      <p className="rounded-lg bg-surface p-4">
        Draft. The church leadership should review and approve these before real members register.
      </p>
      {PARTS.map(([heading, text]) => (
        <section key={heading}>
          <h2 className="text-xl font-bold">{heading}</h2>
          <p className="mt-2 leading-relaxed text-muted">{text}</p>
        </section>
      ))}
      <Link href="/privacy" className="inline-flex min-h-11 items-center text-brand underline">
        Privacy notice
      </Link>
    </main>
  );
}
