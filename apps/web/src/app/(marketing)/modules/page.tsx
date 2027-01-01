import { Layered, PageHead } from '@/features/marketing/page-head';
import { Cta, Glance, Journey, Modules } from '@/features/marketing/sections';
import { Phone, Shot } from '@/features/marketing/shot';
import { Screens } from '@/features/marketing/screens';
import { SectionMotion } from '@/features/marketing/section-motion';

export const metadata = { title: 'Modules' };

export default function Page() {
  return (
    <main id="main">
      <PageHead
        title="Every part of parish work"
        text="The real screens, filled with made-up records."
      >
        <Layered
          back={<Shot name="session-qr" alt="An attendance session with its QR code" />}
          front={<Phone name="phone-after" alt="A phone showing a member checked in" />}
        />
      </PageHead>
      <SectionMotion>
        <Modules />
      </SectionMotion>
      <SectionMotion>
        <Screens />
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
