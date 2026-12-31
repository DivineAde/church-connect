import { SectionMotion } from '@/features/marketing/section-motion';
import {
  About,
  Cta,
  Teams,
  Why,
} from '@/features/marketing/sections';

export const metadata = { title: 'About' };

export default function Page() {
  return (
    <main id="main">
      <SectionMotion>
        <About />
      </SectionMotion>
      <SectionMotion>
        <Why />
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
