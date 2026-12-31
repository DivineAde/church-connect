import { SectionMotion } from '@/features/marketing/section-motion';
import {
  Cta,
  Security,
} from '@/features/marketing/sections';

export const metadata = { title: 'Security' };

export default function Page() {
  return (
    <main id="main">
      <SectionMotion>
        <Security />
      </SectionMotion>
      <SectionMotion>
        <Cta />
      </SectionMotion>
    </main>
  );
}
