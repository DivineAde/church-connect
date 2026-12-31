'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';

/** The platform name, filled with the stained-glass image, which drifts as you scroll. */
export function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const position = useTransform(scrollYProgress, [0, 1], ['50% 0%', '50% 100%']);
  const y = useTransform(scrollYProgress, [0, 1], ['40%', '0%']);
  return (
    <div ref={ref} aria-hidden className="relative overflow-hidden select-none">
      <motion.p
        className="bg-cover bg-clip-text text-center text-[13.5vw] leading-[1.05] font-bold tracking-[-0.05em] whitespace-nowrap text-transparent"
        style={{ backgroundImage: 'url(/stained-glass.svg)', backgroundPosition: position, y: still ? 0 : y }}
      >
        ChurchConnect
      </motion.p>
    </div>
  );
}
