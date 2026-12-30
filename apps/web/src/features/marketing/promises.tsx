'use client';

import { ArrowLeft, ArrowRight, KeyRound, Laptop, ScrollText, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

const PROMISES = [
  {
    icon: KeyRound,
    title: 'Passwords are never stored',
    text: 'Only an Argon2id hash is kept, and five wrong attempts pause sign-in for 15 minutes.',
  },
  {
    icon: ShieldCheck,
    title: 'Sessions stay out of scripts',
    text: 'Sign-in uses HttpOnly cookies that rotate. A replayed token ends that session.',
  },
  {
    icon: Laptop,
    title: 'You control your devices',
    text: 'See where your account is signed in and end any session from your account page.',
  },
  {
    icon: ScrollText,
    title: 'Access is checked on the server',
    text: 'Every protected request is checked against your current roles, and role changes are logged.',
  },
];

export function Promises() {
  const [index, setIndex] = useState(0);
  const item = PROMISES[index]!;
  const Icon = item.icon;
  return (
    <div className="grid gap-4 md:grid-cols-[2fr_3fr]">
      <div
        className="grad-dusk relative grid min-h-64 place-items-center overflow-hidden rounded-card"
        aria-hidden
      >
        <div className="dots-light absolute inset-0" />
        <Icon key={index} className="enter relative size-32 text-white" strokeWidth={1} />
      </div>
      <div className="flex min-h-80 flex-col justify-between gap-8 border border-line p-6 sm:p-10 rounded-card">
        <p className="justify-self-start self-start bg-ink px-4 py-1.5 text-sm text-white tabular-nums rounded-full">
          0{index + 1}
        </p>
        <div key={index} aria-live="polite" className="enter grid gap-3">
          <h3 className="text-2xl font-medium sm:text-4xl">{item.title}</h3>
          <p className="max-w-lg text-lg leading-relaxed text-muted">{item.text}</p>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line pt-5">
          <div className="flex gap-1.5" aria-hidden>
            {PROMISES.map((p, i) => (
              <span
                key={p.title}
                className={`h-1 w-8 rounded-full ${i === index ? 'bg-ink' : 'bg-line'}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {[
              [ArrowLeft, 'Previous promise', -1],
              [ArrowRight, 'Next promise', 1],
            ].map(([Arrow, label, by]) => {
              const A = Arrow as typeof ArrowLeft;
              return (
                <button
                  key={label as string}
                  type="button"
                  aria-label={label as string}
                  onClick={() =>
                    setIndex((index + (by as number) + PROMISES.length) % PROMISES.length)
                  }
                  className="grid size-11 cursor-pointer place-items-center border border-line hover:bg-surface rounded-btn"
                >
                  <A className="size-5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
