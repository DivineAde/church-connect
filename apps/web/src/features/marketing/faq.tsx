'use client';

import { buttonClass, cn } from '@churchconnect/ui';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const QUESTIONS = [
  [
    'Who can read a prayer request?',
    'Pastoral leaders and the person they assign. The wider prayer team reads it only if you tick the box that shares it.',
  ],
  [
    'Do visitors need an account?',
    'No. The visit, prayer and help pages can be used without one. An account lets you follow your request.',
  ],
  [
    'How do members check in?',
    'Whoever takes attendance shows a QR code. Members scan it with their phone camera and confirm.',
  ],
  [
    'Can a worker see everything?',
    'No. Each role opens only its own areas, and the server checks that on every request.',
  ],
  [
    'What emails are sent?',
    'Account emails such as verification and password reset, and any notices you switch on. Care details are never put in an email.',
  ],
  [
    'Is there a website for our parish?',
    'Yes. Service times, events, sermons, outreach and contacts are edited in church settings.',
  ],
];

const ease = [0.25, 0.8, 0.25, 1] as const;

export function Questions() {
  const [open, setOpen] = useState(0);
  return (
    <MotionConfig reducedMotion="user">
      <section id="questions" className="py-1">
        <div className="wide grid gap-10 bg-bg py-16 sm:py-24 lg:grid-cols-[2fr_3fr]">
          <div className="grid content-start justify-items-start gap-6 lg:sticky lg:top-28 lg:self-start">
            <h2 className="text-4xl leading-[1.05] font-medium sm:text-6xl">
              Questions churches ask
            </h2>
            <p className="max-w-xs text-muted">Read how your information is handled.</p>
            <Link href="/privacy" className={buttonClass()}>
              Privacy notice
            </Link>
          </div>
          <div className="grid content-start gap-3">
            {QUESTIONS.map(([question, answer], i) => {
              const on = open === i;
              return (
                <div
                  key={question}
                  className={cn(
                    'overflow-hidden rounded-card transition-colors duration-300',
                    on ? 'grad-dusk on-ink text-white' : 'bg-surface',
                  )}
                >
                  <h3>
                    <button
                      type="button"
                      id={`q${i}`}
                      aria-expanded={on}
                      aria-controls={`a${i}`}
                      onClick={() => setOpen(on ? -1 : i)}
                      className="flex min-h-20 w-full cursor-pointer items-center justify-between gap-4 px-5 text-left text-lg font-medium sm:px-7 sm:text-xl"
                    >
                      {question}
                      <motion.span
                        animate={{ rotate: on ? 135 : 0 }}
                        transition={{ duration: 0.35, ease }}
                        className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-ink"
                      >
                        <Plus className="size-5" aria-hidden />
                      </motion.span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.div
                        id={`a${i}`}
                        role="region"
                        aria-labelledby={`q${i}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-xl px-5 pb-6 leading-relaxed text-white/85 sm:px-7">
                          {answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
