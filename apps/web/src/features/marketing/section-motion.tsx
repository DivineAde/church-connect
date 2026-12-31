'use client';

import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { type ReactNode, useRef } from 'react';

/** Each section opens out from an inset, rounded sheet as it is scrolled into view. */
export function SectionMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 60%'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const y = useTransform(p, [0, 1], [70, 0]);
  const clipPath = useTransform(p, [0, 1], ['inset(0% 5% 0% 5% round 48px)', 'inset(0% 0% 0% 0% round 0px)']);
  return (
    <div ref={ref}>
      <motion.div className="section-motion" style={{ y, clipPath }}>{children}</motion.div>
    </div>
  );
}
