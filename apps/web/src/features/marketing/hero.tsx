'use client';

import { buttonClass, cn } from '@churchconnect/ui';
import { MotionConfig, motion } from 'framer-motion';
import { Users } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { JoinLink } from '@/components/account-links';
import { Mark } from '@/components/logo';

/** A small picture set inside the headline. */
function Chip({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'mx-1 inline-grid h-[0.82em] w-[1.35em] -translate-y-[0.04em] place-items-center rounded-[0.22em] align-middle text-white shadow-lift',
        className,
      )}
    >
      {children}
    </span>
  );
}

const rise = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.2, 0.7, 0.2, 1] as const } },
};

export function Hero() {
  return (
    <MotionConfig reducedMotion="user">
      <section className="relative -mt-[68px] overflow-hidden bg-bg pt-[68px]">
        <div className="dots absolute inset-0" aria-hidden />
        <div
          aria-hidden
          className="pointer-events-none absolute top-[68px] left-1/2 size-0 -translate-x-1/2"
        >
          {[120, 190, 260].map((size) => (
            <span
              key={size}
              className="absolute top-14 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full border-8 border-ink/[0.03]"
              style={{ width: size, height: size }}
            />
          ))}
        </div>
        <motion.div
          className="relative grid justify-items-center gap-7 px-4 py-20 text-center sm:py-32"
          initial="hidden"
          animate="shown"
          transition={{ staggerChildren: 0.12 }}
        >
          <motion.h1
            variants={rise}
            className="max-w-5xl text-[2.7rem] leading-[1.06] font-medium sm:text-[5.5rem]"
          >
            One home{' '}
            <Chip className="bg-[#2a7fd0]">
              <Users className="size-[0.5em]" />
            </Chip>{' '}
            for your
            <br className="max-sm:hidden" /> whole{' '}
            <Chip className="bg-ink">
              <Mark size={28} className="size-[0.6em]" />
            </Chip>{' '}
            parish
          </motion.h1>
          <motion.p variants={rise} className="max-w-xl leading-relaxed text-muted sm:text-lg">
            ChurchConnect keeps members, visitors, attendance and care in one private system, so
            that the people who serve can look after the people who come.
          </motion.p>
          <motion.div variants={rise} className="flex flex-wrap justify-center gap-3">
            <Link href="/modules" className={buttonClass('secondary')}>
              See the modules
            </Link>
            <JoinLink className={buttonClass()} />
          </motion.div>
        </motion.div>
      </section>
    </MotionConfig>
  );
}
