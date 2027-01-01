'use client';

import { cn } from '@churchconnect/ui';
import { MotionConfig, motion } from 'framer-motion';
import { useState } from 'react';
import { Phone, Shot } from './shot';

const SUNDAY = [
  {
    when: 'Before the service',
    what: 'A guest fills in the welcome card',
    detail: 'Their name is on record before the first hymn.',
    image: <Phone name="m-visit" alt="The welcome card on a phone" className="mx-auto max-w-52" />,
  },
  {
    when: 'As people arrive',
    what: 'Members scan to check in',
    detail: 'The usher sees who is present without calling a roll.',
    image: <Shot name="session-qr" alt="An attendance session showing its QR code" />,
  },
  {
    when: 'After the sermon',
    what: 'Someone asks for prayer',
    detail: 'Only the pastoral leaders and the person they assign can read it.',
    image: <Shot name="prayer" alt="The prayer requests screen" />,
  },
  {
    when: 'On Monday',
    what: 'An officer calls the guest',
    detail: 'The call is noted, with a date for the next one.',
    image: <Shot name="visitor" alt="A visitor record with its contact history" />,
  },
];

export function About() {
  const [active, setActive] = useState(0);
  return (
    <MotionConfig reducedMotion="user">
      <section id="about" className="py-1">
        <div className="wide grid gap-12 bg-bg py-16 sm:py-24 lg:grid-cols-[6fr_5fr]">
          <div className="grid content-start gap-6 lg:sticky lg:top-24 lg:self-start">
            <h2 className="text-4xl leading-[1.05] font-medium sm:text-5xl">
              Sunday ends. Caring for people carries on.
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-muted">
              ChurchConnect is for the ushers, leaders and pastors who otherwise keep a parish in
              notebooks and chat threads. Here is one Sunday with it.
            </p>
            {/* The picture follows whichever moment is being read. */}
            <div className="grid min-h-80 items-center rounded-card bg-surface p-4 max-lg:hidden">
              {SUNDAY.map((moment, i) => (
                <motion.div
                  key={moment.when}
                  className="[grid-area:1/1]"
                  aria-hidden={i !== active}
                  initial={false}
                  animate={{ opacity: i === active ? 1 : 0, y: i === active ? 0 : 16 }}
                  transition={{ duration: 0.4 }}
                >
                  {moment.image}
                </motion.div>
              ))}
            </div>
          </div>
          <ol className="grid gap-10">
            {SUNDAY.map((moment, i) => (
              <motion.li
                key={moment.when}
                onViewportEnter={() => setActive(i)}
                viewport={{ margin: '-45% 0px -45% 0px' }}
                className={cn(
                  'grid content-center gap-3 border-l-2 pl-6 transition-colors duration-300 lg:min-h-72',
                  i === active ? 'lg:border-brand' : 'border-line',
                )}
              >
                <p className="text-brand">{moment.when}</p>
                <h3 className="text-2xl font-medium sm:text-3xl">{moment.what}</h3>
                <p className="max-w-md leading-relaxed text-muted">{moment.detail}</p>
                <div className="lg:hidden">{moment.image}</div>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>
    </MotionConfig>
  );
}
