import { SectionMotion } from '@/features/marketing/section-motion';
import {
  About,
  Cta,
  Glance,
  Hero,
  Journey,
  Modules,
  Preview,
  Questions,
  Roles,
  Security,
  Teams,
  Ticker,
  Why,
} from '@/features/marketing/sections';

export default function Page() {
  return (
    <main id="main">
      <Hero />
      <SectionMotion>
        <Preview />
      </SectionMotion>
      <SectionMotion>
        <About />
      </SectionMotion>
      <Ticker />
      <SectionMotion>
        <Glance />
      </SectionMotion>
      <SectionMotion>
        <Modules />
      </SectionMotion>
      <SectionMotion>
        <Why />
      </SectionMotion>
      <SectionMotion>
        <Teams />
      </SectionMotion>
      <SectionMotion>
        <Journey />
      </SectionMotion>
      <SectionMotion>
        <Roles />
      </SectionMotion>
      <SectionMotion>
        <Security />
      </SectionMotion>
      <SectionMotion>
        <Questions />
      </SectionMotion>
      <SectionMotion>
        <Cta />
      </SectionMotion>
    </main>
  );
}
