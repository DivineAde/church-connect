'use client';

import { Pause, Play } from 'lucide-react';
import { useState } from 'react';

export function Marquee({ items }: { items: string[] }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative flex items-center bg-bg">
      <p className="sr-only">Covers {items.join(', ')}.</p>
      <div className="overflow-hidden py-8 sm:py-12" aria-hidden>
        <div
          className="marquee flex w-max text-3xl font-medium whitespace-nowrap text-muted sm:text-6xl"
          style={{ animationPlayState: paused ? 'paused' : undefined }}
        >
          {[0, 1].map((copy) => (
            <span key={copy} className="flex">
              {items.map((item) => (
                <span key={item} className="flex items-center">
                  {item}
                  <span className="mx-6 size-2 bg-muted sm:mx-10 sm:size-2.5 rounded-full" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={paused ? 'Play the moving list' : 'Pause the moving list'}
        className="absolute right-0 bottom-0 grid size-11 cursor-pointer place-items-center border-t border-l border-line bg-bg motion-reduce:hidden rounded-tl-card"
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}
