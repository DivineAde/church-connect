'use client';

import { buttonClass } from '@churchconnect/ui';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { JoinLink } from '@/components/account-links';
import { motion } from 'framer-motion';
import { useState } from 'react';

const STEPS = [
  {
    title: 'A guest fills in the welcome card',
    rest: 'on their own phone',
    text: 'The church shares a link to its visit page. The guest leaves a name, a way to reach them and says whether the church may contact them.',
  },
  {
    title: 'An officer is assigned',
    rest: 'so no one is forgotten',
    text: 'The record flags a matching phone number or email, and one person becomes responsible for the follow-up.',
  },
  {
    title: 'Every call and visit is noted',
    rest: 'with a date for the next one',
    text: 'The officer records how they reached the guest, what was said and when to get in touch again.',
  },
  {
    title: 'The guest joins the church',
    rest: 'and becomes a member record',
    text: 'One action creates a pending member from the details already given, ready for departments and attendance.',
  },
];

export function Steps() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(0);
  const n = STEPS.length;
  const move = (by: number) => {
    setDir(by);
    setStep((step + by + n) % n);
  };
  const arrow =
    'grid h-11 w-16 cursor-pointer place-items-center bg-white text-ink transition hover:bg-surface rounded-btn';
  return (
    <div className="on-ink grid gap-10 lg:grid-cols-2 lg:items-stretch">
      <div className="flex flex-col justify-between gap-10">
        <div data-reveal className="grid justify-items-start gap-5 pt-6">
          <p className="border border-white/30 bg-white/15 px-4 py-2 text-sm rounded-btn">
            Visitor follow-up
          </p>
          <h2 className="text-4xl leading-[1.08] font-medium text-white sm:text-6xl">
            From first visit
            <br />
            to family.
          </h2>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            aria-label="Previous step"
            className={arrow}
            onClick={() => move(-1)}
          >
            <ArrowLeft className="size-5" />
          </button>
          <button type="button" aria-label="Next step" className={arrow} onClick={() => move(1)}>
            <ArrowRight className="size-5" />
          </button>
        </div>
      </div>
      <div className="relative grid pt-12" aria-live="polite">
        {STEPS.map((card, i) => {
          const depth = (i - step + n) % n;
          // The card that changes ends of the pile swings out to the side as it goes.
          const shuffled = (dir === 1 && depth === n - 1) || (dir === -1 && depth === 0);
          return (
            <motion.article
              key={card.title}
              inert={depth !== 0}
              initial={false}
              animate={{
                x: shuffled ? ['0%', `${-62 * dir}%`, '0%'] : '0%',
                rotate: shuffled ? [0, -9 * dir, 0] : depth % 2 ? depth * 1.5 : -depth,
                y: depth * -14,
                scale: 1 - depth * 0.05,
                zIndex: n - depth,
              }}
              transition={{
                duration: 0.6,
                ease: [0.3, 0.7, 0.2, 1],
                zIndex: { delay: shuffled ? 0.28 : 0, duration: 0 },
              }}
              className="col-start-1 row-start-1 flex min-h-[26rem] flex-col gap-5 rounded-card border border-line bg-white p-6 text-ink shadow-lift sm:p-10"
            >
              <p className="text-sm font-medium">
                Step {i + 1} of {n}
              </p>
              <h3 className="text-2xl font-medium sm:text-3xl">
                {card.title} <span className="text-muted">{card.rest}</span>
              </h3>
              <p className="max-w-md leading-relaxed text-muted">{card.text}</p>
              <JoinLink className={buttonClass('primary', 'mt-auto self-start')} />
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
