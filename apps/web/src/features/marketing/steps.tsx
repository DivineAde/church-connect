'use client';

import { buttonClass } from '@churchconnect/ui';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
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
  const current = STEPS[step]!;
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
            onClick={() => setStep((step + STEPS.length - 1) % STEPS.length)}
          >
            <ArrowLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Next step"
            className={arrow}
            onClick={() => setStep((step + 1) % STEPS.length)}
          >
            <ArrowRight className="size-5" />
          </button>
        </div>
      </div>
      <div data-reveal className="relative pr-6">
        <div className="absolute inset-y-8 right-0 w-6 bg-white/40 rounded-r-card" aria-hidden />
        <div className="absolute inset-y-4 right-3 w-6 bg-white/65 rounded-r-card" aria-hidden />
        <div className="relative grid min-h-[26rem] content-start gap-6 bg-white p-6 sm:p-10 rounded-card">
          <div className="flex gap-1.5" aria-hidden>
            {STEPS.map((s, i) => (
              <span
                key={s.title}
                className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-brand' : 'bg-line'}`}
              />
            ))}
          </div>
          <div key={step} aria-live="polite" className="enter grid gap-5">
            <p className="text-sm font-medium">
              Step {step + 1} of {STEPS.length}
            </p>
            <h3 className="text-2xl font-medium sm:text-3xl">
              {current.title} <span className="text-muted">{current.rest}</span>
            </h3>
            <p className="max-w-md leading-relaxed text-muted">{current.text}</p>
          </div>
          <Link href="/register" className={buttonClass('primary', 'mt-auto justify-self-start')}>
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
