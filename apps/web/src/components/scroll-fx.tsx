'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Slides `[data-reveal]` elements in as they are scrolled to. Only things still below the screen
 * are hidden, so nothing flashes, and without script or with reduced motion all stays visible.
 */
export function ScrollFx() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove('reveal-pending');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    const scan = () => {
      for (const element of document.querySelectorAll('[data-reveal]')) {
        if (seen.has(element)) continue;
        seen.add(element);
        if (element.getBoundingClientRect().top < window.innerHeight * 0.92) continue;
        element.classList.add('reveal-pending');
        observer.observe(element);
      }
    };
    scan();
    // Lists arrive after their data, so watch for them too.
    const added = new MutationObserver(scan);
    added.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      added.disconnect();
    };
  }, [path]);
  return null;
}
