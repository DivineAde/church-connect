'use client';

import { motion, useReducedMotion } from 'framer-motion';

/** The platform name, filled with the stained-glass image. It rises into place once. */
export function FooterWordmark() {
  const still = useReducedMotion();
  return (
    <div aria-hidden className="relative overflow-hidden select-none">
      <motion.p
        className="bg-cover bg-center bg-clip-text text-center text-[13.5vw] leading-[1.05] font-bold tracking-[-0.05em] whitespace-nowrap text-transparent"
        style={{ backgroundImage: 'url(/stained-glass.svg)' }}
        initial={still ? false : { y: '40%' }}
        whileInView={{ y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
      >
        ChurchConnect
      </motion.p>
    </div>
  );
}
