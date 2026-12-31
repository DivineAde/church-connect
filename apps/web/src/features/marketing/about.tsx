'use client';

import { motion, useScroll } from 'framer-motion';
import { useRef } from 'react';

const SUNDAY = [
  ['Before the service', 'A guest fills in the welcome card', 'Their name is on record before the first hymn.'],
  ['As people arrive', 'Members scan to check in', 'The usher sees who is present without calling a roll.'],
  ['After the sermon', 'Someone asks for prayer', 'Only the pastoral leaders and the person they assign can read it.'],
  ['On Monday', 'An officer calls the guest', 'The call is noted, with a date for the next one.'],
];

export function About() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 55%'] });
  return (
    <section id="about" className="py-1">
      <div className="wide grid gap-12 bg-bg py-16 sm:py-24 lg:grid-cols-2">
        <div className="grid content-start gap-6 lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-4xl leading-[1.05] font-medium sm:text-6xl">
            Sunday ends. Caring for people carries on.
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-muted">
            ChurchConnect is for the ushers, leaders and pastors who otherwise keep a parish in
            notebooks and chat threads. Here is one Sunday with it.
          </p>
        </div>
        <ol ref={ref} className="relative grid gap-12 pl-8">
          <span aria-hidden className="absolute inset-y-0 left-0 w-px bg-line" />
          <motion.span
            aria-hidden
            className="absolute inset-y-0 left-0 w-0.5 origin-top bg-brand"
            style={{ scaleY: scrollYProgress }}
          />
          {SUNDAY.map(([when, what, detail]) => (
            <motion.li
              key={when}
              initial={{ opacity: 0.25 }}
              whileInView={{ opacity: 1 }}
              viewport={{ margin: '0px 0px -30% 0px' }}
              className="grid gap-2"
            >
              <p className="text-brand">{when}</p>
              <h3 className="text-2xl font-medium sm:text-3xl">{what}</h3>
              <p className="max-w-md leading-relaxed text-muted">{detail}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
