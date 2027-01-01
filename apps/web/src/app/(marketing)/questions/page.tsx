import { Layered, PageHead } from '@/features/marketing/page-head';
import { Cta, Questions } from '@/features/marketing/sections';
import { Phone, Shot } from '@/features/marketing/shot';
import { SectionMotion } from '@/features/marketing/section-motion';

export const metadata = { title: 'Questions' };

export default function Page() {
  return (
    <main id="main">
      <PageHead
        title="Questions churches ask"
        text="Straight answers about privacy, members, visitors and your parish."
      >
        <Layered
          back={<Shot name="reports" alt="The reports screen with charts" />}
          front={<Phone name="phone-before" alt="A member checking in on a phone" />}
        />
      </PageHead>
      <SectionMotion>
        <Questions />
      </SectionMotion>
      <SectionMotion>
        <Cta />
      </SectionMotion>
    </main>
  );
}
