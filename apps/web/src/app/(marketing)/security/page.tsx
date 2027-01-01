import { Layered, PageHead } from '@/features/marketing/page-head';
import { Cta, Security } from '@/features/marketing/sections';
import { Shot } from '@/features/marketing/shot';
import { SectionMotion } from '@/features/marketing/section-motion';

export const metadata = { title: 'Security' };

export default function Page() {
  return (
    <main id="main">
      <PageHead
        title="Trust is part of pastoral care"
        text="People tell their church things they tell few others. This is how those things are guarded."
      >
        <Layered
          back={<Shot name="audit" alt="The audit log of sensitive actions" />}
          front={<Shot name="prayer" alt="Prayer requests showing who can read each one" />}
        />
      </PageHead>
      <SectionMotion>
        <Security />
      </SectionMotion>
      <SectionMotion>
        <Cta />
      </SectionMotion>
    </main>
  );
}
