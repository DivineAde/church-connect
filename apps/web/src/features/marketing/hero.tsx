'use client';

import { buttonClass } from '@churchconnect/ui';
import { MotionConfig, motion, useScroll, useTransform } from 'framer-motion';
import { HandHeart, QrCode, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { JoinLink } from '@/components/account-links';

const WINDOWS = [
  { icon: UserPlus, title: 'New guest', detail: 'Officer assigned', height: 'h-64 sm:h-80', at: '0% 50%' },
  { icon: QrCode, title: 'Checked in', detail: 'Sunday service', height: 'h-80 sm:h-[30rem]', at: '50% 50%' },
  { icon: HandHeart, title: 'Prayer request', detail: 'Kept private', height: 'h-72 sm:h-96', at: '100% 50%' },
];
const LIGHT = [
  ['#45dcec', 'left-[5%] top-0'],
  ['#b9a3ea', 'right-[8%] top-[10%]'],
  ['#ffc44d', 'left-[40%] bottom-0'],
];
const ease = [0.2, 0.7, 0.2, 1] as const;

export function Hero() {
  const { scrollY } = useScroll();
  const drift = useTransform(scrollY, [0, 700], [0, -70]);
  return (
    <MotionConfig reducedMotion="user">
      <section className="relative -mt-[68px] overflow-hidden bg-bg pt-[68px]">
        {LIGHT.map(([color, place], i) => (
          <motion.span
            key={color}
            aria-hidden
            className={`absolute size-[28rem] rounded-full opacity-30 blur-[100px] ${place}`}
            style={{ background: color }}
            animate={{ x: [0, 80, -40, 0], y: [0, 40, -30, 0] }}
            transition={{ duration: 18 + i * 4, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
        <div className="wide relative grid items-end gap-12 pt-14 lg:min-h-[calc(100svh-68px)] lg:grid-cols-[6fr_5fr]">
          <div className="grid gap-8 self-center pb-6">
            <h1 className="text-5xl leading-[0.98] font-bold tracking-[-0.045em] sm:text-7xl xl:text-8xl">
              {['One home for', 'your whole', 'parish.'].map((line, i) => (
                <span key={line} className="block overflow-hidden pb-2">
                  <motion.span className="block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.12 * i, ease }}>
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, ease }} className="grid gap-6">
              <p className="max-w-lg text-lg leading-relaxed text-muted">
                Members, visitors, attendance and care in one private system, so the people who
                serve can look after the people who come.
              </p>
              <div className="flex flex-wrap gap-3">
                <JoinLink className={buttonClass()} />
                <Link href="/modules" className={buttonClass('secondary')}>
                  See the modules
                </Link>
              </div>
            </motion.div>
          </div>
          <motion.div style={{ y: drift }} className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            {WINDOWS.map(({ icon: Icon, title, detail, height, at }, i) => (
              <motion.div
                key={title}
                initial={{ clipPath: 'inset(100% 0 0 0)' }}
                animate={{ clipPath: 'inset(0% 0 0 0)' }}
                transition={{ duration: 1.1, delay: 0.25 + i * 0.15, ease }}
                className={`relative flex items-end overflow-hidden rounded-t-full bg-cover p-1.5 sm:p-3 ${height}`}
                style={{ backgroundImage: 'url(/stained-glass.svg)', backgroundPosition: at }}
              >
                <motion.p
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.1 + i * 0.15 }}
                  className="grid w-full gap-1 rounded-card bg-white/95 p-2 text-xs shadow-lift sm:p-4 sm:text-sm"
                >
                  <Icon className="size-5 text-brand" aria-hidden />
                  <span className="font-medium">{title}</span>
                  <span className="text-muted">{detail}</span>
                </motion.p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
