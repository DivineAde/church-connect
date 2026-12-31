'use client';

import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  CalendarDays,
  HandHeart,
  HeartHandshake,
  QrCode,
  UserPlus,
  Pause,
  Play,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

// Every entry here works today. The rows are sample data.
const MODULES = [
  {
    icon: Users,
    name: 'Membership',
    text: 'One record each, with number, contacts, status, departments and history. Import and export as CSV.',
    rows: [
      ['Ada Okafor', 'Choir'],
      ['Tunde Bello', 'Ushering'],
      ['Grace Eze', 'Media'],
    ],
  },
  {
    icon: UserPlus,
    name: 'Visitor follow-up',
    text: 'First-time guests register themselves, an officer is assigned and every contact is noted.',
    rows: [
      ['New guest', 'Officer assigned'],
      ['Phone call', 'Noted'],
      ['Next contact', 'Friday'],
    ],
  },
  {
    icon: QrCode,
    name: 'Attendance',
    text: 'Open a session, let members check in by QR code, or mark them present yourself.',
    rows: [
      ['Sunday service', 'Open'],
      ['Scanned in', 'By phone'],
      ['Marked by usher', 'By hand'],
    ],
  },
  {
    icon: CalendarDays,
    name: 'Events',
    text: 'Publish a programme, set the number of places and see who has registered.',
    rows: [
      ['Youth retreat', 'Published'],
      ['Places', '60'],
      ['Registered', '42'],
    ],
  },
  {
    icon: HandHeart,
    name: 'Pastoral care',
    text: 'Prayer requests and counselling appointments, open only to the people assigned.',
    rows: [
      ['Prayer request', 'Private'],
      ['Counselling', 'Booked'],
      ['Visible to', 'Assigned only'],
    ],
  },
  {
    icon: HeartHandshake,
    name: 'Welfare and volunteers',
    text: 'Track requests for help to completion, and schedule those who serve.',
    rows: [
      ['Food support', 'In progress'],
      ['School fees', 'Under review'],
      ['Sunday rota', 'Scheduled'],
    ],
  },
];

const COLORS = ['#45dcec', '#2a9be0', '#8c97ff', '#b9a3ea', '#ff8f6b', '#ffc44d'];
const point = (deg: number, r: number) =>
  `${(200 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(200 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
const spring = { type: 'spring', stiffness: 70, damping: 17 } as const;

const SECONDS = 4;

/** The modules as panes of a rose window, which turns by itself to each one. */
export function Modules() {
  const [{ active, turn }, setWheel] = useState({ active: 0, turn: 0 });
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const still = useReducedMotion();
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const playing = inView && !stopped && !held;
  const current = MODULES[active]!;
  const choose = (i: number) => {
    // Turn the short way round.
    setWheel((w) => ({ active: i, turn: w.turn - (((i - w.active + 9) % 6) - 3) * 60 }));
  };
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => setWheel((w) => ({ active: (w.active + 1) % 6, turn: w.turn - 60 })),
      SECONDS * 1000,
    );
    return () => clearTimeout(timer);
  }, [active, playing]);
  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={ref}
        id="modules"
        className="py-1"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        <div className="wide on-ink grid gap-10 overflow-hidden bg-[#0a0b0e] py-16 text-white sm:py-24">
          <h2 className="max-w-2xl text-4xl leading-[1.05] font-medium sm:text-6xl">
            Everything a parish keeps track of
          </h2>
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="relative mx-auto aspect-square w-full max-w-lg">
              <motion.div
                className="absolute inset-0"
                initial={false}
                animate={{ rotate: turn }}
                transition={spring}
              >
                <svg viewBox="0 0 400 400" className="size-full" aria-hidden>
                  <circle
                    cx="200"
                    cy="200"
                    r="196"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.2"
                    strokeWidth="2"
                  />
                  {MODULES.map(({ name }, i) => (
                    <motion.path
                      key={name}
                      d={`M${point(i * 60 - 27, 62)} L${point(i * 60 - 28, 150)} Q${point(i * 60, 225)} ${point(i * 60 + 28, 150)} L${point(i * 60 + 27, 62)} A62 62 0 0 0 ${point(i * 60 - 27, 62)}Z`}
                      fill={COLORS[i]}
                      className="cursor-pointer"
                      onClick={() => choose(i)}
                      initial={false}
                      animate={{ opacity: i === active ? 1 : 0.22 }}
                      whileHover={{ opacity: i === active ? 1 : 0.55 }}
                    />
                  ))}
                </svg>
                {MODULES.map(({ icon: Icon, name }, i) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={name}
                    aria-pressed={i === active}
                    onClick={() => choose(i)}
                    className="absolute grid size-12 -translate-1/2 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-lift"
                    style={{
                      left: `${(50 + 29 * Math.cos((i * Math.PI) / 3)).toFixed(2)}%`,
                      top: `${(50 + 29 * Math.sin((i * Math.PI) / 3)).toFixed(2)}%`,
                    }}
                  >
                    <motion.span initial={false} animate={{ rotate: -turn }} transition={spring}>
                      <Icon className="size-5" aria-hidden />
                    </motion.span>
                  </button>
                ))}
              </motion.div>
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-[39%] rounded-full border-2 border-dashed border-current opacity-40"
                animate={still ? undefined : { rotate: 360 }}
                transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              />
            </div>
            <div className="min-h-[24rem]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.name}
                  aria-live={playing ? 'off' : 'polite'}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.22 }}
                  className="grid gap-5"
                >
                  <h3
                    className="text-3xl font-medium sm:text-4xl"
                    style={{ color: COLORS[active] }}
                  >
                    {current.name}
                  </h3>
                  <p className="max-w-lg text-lg leading-relaxed opacity-80">{current.text}</p>
                  <ul aria-label="Sample records">
                    {current.rows.map(([label, value]) => (
                      <li
                        key={label}
                        className="flex justify-between gap-4 border-b border-current/15 py-4"
                      >
                        <span>{label}</span>
                        <span className="opacity-60">{value}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
              <div className="mt-6 flex items-center gap-4">
                <button
                  type="button"
                  aria-label={stopped ? 'Play' : 'Pause'}
                  onClick={() => setStopped(!stopped)}
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-current/25"
                >
                  {stopped ? (
                    <Play className="size-4" aria-hidden />
                  ) : (
                    <Pause className="size-4" aria-hidden />
                  )}
                </button>
                <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-current/15">
                  {playing && (
                    <motion.span
                      key={active}
                      className="block h-full origin-left"
                      style={{ background: COLORS[active] }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: SECONDS, ease: 'linear' }}
                    />
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
