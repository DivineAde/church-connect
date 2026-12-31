import { SectionMotion } from '@/features/marketing/section-motion';
import {
  Cta,
  Roles,
  Teams,
} from '@/features/marketing/sections';

export const metadata = { title: 'Roles' };

export default function Page() {
  return (
    <main id="main">
      <SectionMotion>
        <Roles />
      </SectionMotion>
      <SectionMotion>
        <Teams />
      </SectionMotion>
      <SectionMotion>
        <Cta />
      </SectionMotion>
    </main>
  );
}
