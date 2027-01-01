'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

/** Each section opens out from an inset, rounded sheet the first time it is seen, then stays put. */
export function SectionMotion({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial="closed"
      whileInView="open"
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
    >
      <motion.div
        className="section-motion"
        variants={{
          closed: { y: 48, clipPath: 'inset(0% 4% 0% 4% round 48px)' },
          open: { y: 0, clipPath: 'inset(0% 0% 0% 0% round 0px)' },
        }}
        transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
