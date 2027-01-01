'use client';

import { cn } from '@churchconnect/ui';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { type ReactNode, useEffect, useState } from 'react';

/** Clear at the top of the page, frosted once the page moves under it. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useEffect(() => setScrolled(window.scrollY > 12), []);
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 12));
  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300',
        scrolled ? 'bg-page/70 shadow-soft backdrop-blur-xl' : 'bg-transparent',
      )}
    >
      {children}
    </header>
  );
}
