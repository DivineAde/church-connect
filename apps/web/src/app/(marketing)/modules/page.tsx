import { SectionMotion } from '@/features/marketing/section-motion';
import {
  Cta,
  Glance,
  Journey,
  Modules,
} from '@/features/marketing/sections';

export const metadata = { title: 'Modules' };

export default function Page() {
  return (
    <main id="main">
      <SectionMotion>
        <Modules />
      </SectionMotion>
      <SectionMotion>
        <Glance />
      </SectionMotion>
      <SectionMotion>
        <Journey />
      </SectionMotion>
      <SectionMotion>
        <Cta />
      </SectionMotion>
    </main>
  );
}
