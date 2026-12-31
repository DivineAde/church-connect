import { SectionMotion } from '@/features/marketing/section-motion';
import {
  Cta,
  Questions,
} from '@/features/marketing/sections';

export const metadata = { title: 'Questions' };

export default function Page() {
  return (
    <main id="main">
      <SectionMotion>
        <Questions />
      </SectionMotion>
      <SectionMotion>
        <Cta />
      </SectionMotion>
    </main>
  );
}
