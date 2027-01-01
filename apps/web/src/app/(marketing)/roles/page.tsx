import { Layered, PageHead } from '@/features/marketing/page-head';
import { Cta, Roles, Teams } from '@/features/marketing/sections';
import { Shot } from '@/features/marketing/shot';
import { SectionMotion } from '@/features/marketing/section-motion';

export const metadata = { title: 'Roles' };

export default function Page() {
  return (
    <main id="main">
      <PageHead
        title="The right door for each person"
        text="Give each worker a role. It opens what their work needs and nothing else."
      >
        <Layered
          back={<Shot name="users" alt="The users screen listing accounts and their roles" />}
          front={<Shot name="departments" alt="The departments screen" />}
        />
      </PageHead>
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
