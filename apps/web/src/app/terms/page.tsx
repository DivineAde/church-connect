import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { SiteFrame } from '@/components/site-frame';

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
    <SiteFrame>
      <LegalPage
        title="Terms of use"
        draft="Draft. The church leadership should review and approve these before real members register."
        parts={PARTS}
      />
    </SiteFrame>
  );
}
