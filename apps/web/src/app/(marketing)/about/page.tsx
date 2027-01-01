import { Layered, PageHead } from '@/features/marketing/page-head';
import { About, Cta, Teams, Why } from '@/features/marketing/sections';
import { Phone, Shot } from '@/features/marketing/shot';
import { SectionMotion } from '@/features/marketing/section-motion';

export const metadata = { title: 'About' };

export default function Page() {
  return (
    <main id="main">
      <PageHead
        title="Built so no one slips through the week"
        text="Church management software made in Lagos, for the people who look after a parish."
      >
        <Layered
          back={<Shot name="visitor" alt="A visitor record with follow-up notes" />}
          front={<Phone name="m-visit" alt="The welcome card on a phone" />}
        />
      </PageHead>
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
