'use client';

import { cn } from '@churchconnect/ui';
import { MotionConfig, motion } from 'framer-motion';
import { CalendarCheck, QrCode, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { CountUp } from '@/components/count-up';
import { Mark } from '@/components/logo';

// Sample figures for the product page, not any church's records.
const STATS = [
  { icon: Users, label: 'Members', value: 121, note: '108 active' },
  { icon: UserPlus, label: 'Visitors', value: 26, note: 'this quarter' },
  { icon: CalendarCheck, label: 'Check-ins', value: 1496, note: 'this quarter' },
  { icon: QrCode, label: 'By QR code', value: 58, note: 'per cent' },
];
const SUNDAYS = [62, 71, 68, 74, 70, 79, 76, 83, 81, 89, 86, 92];
const FOLLOW_UP = [
  ['New', 6, '#2a78d6'],
  ['Contacted', 9, '#1baa7a'],
  ['Interested', 6, '#eda100'],
  ['Joined', 5, '#4a3aa7'],
] as const;
const TEAMS = [
  ['Children', 20],
  ['Welfare', 20],
  ['Choir', 18],
  ['Media', 17],
  ['Ushering', 14],
] as const;

const W = 600;
const H = 180;
const X = (i: number) => 12 + (i * (W - 24)) / (SUNDAYS.length - 1);
const Y = (v: number) => H - 10 - (v / 100) * (H - 20);
const LINE = SUNDAYS.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(' ');
const once = { once: true, margin: '0px 0px -10% 0px' } as const;
const card = 'rounded-control border border-[#e4e6eb] bg-white p-4';

function Attendance() {
  const [at, setAt] = useState(SUNDAYS.length - 1);
  return (
    <div className={cn(card, 'lg:col-span-2')}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-medium">Sunday attendance</p>
        <p className="text-sm text-muted">
          Week {at + 1}: <span className="font-medium text-ink">{SUNDAYS[at]} present</span>
        </p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 w-full"
        role="img"
        aria-label="Line chart: attendance rising from 62 to 92 over twelve Sundays"
      >
        {[25, 50, 75, 100].map((v) => (
          <line key={v} x1="0" x2={W} y1={Y(v)} y2={Y(v)} stroke="#e9ebf0" />
        ))}
        <motion.path
          d={`${LINE} L${X(SUNDAYS.length - 1)} ${H} L${X(0)} ${H} Z`}
          fill="#2a78d6"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 0.1 }}
          viewport={once}
          transition={{ delay: 0.9, duration: 0.6 }}
        />
        <motion.path
          d={LINE}
          fill="none"
          stroke="#2a78d6"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={once}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
        />
        <circle
          cx={X(at)}
          cy={Y(SUNDAYS[at]!)}
          r="6"
          fill="#2a78d6"
          stroke="#fff"
          strokeWidth="3"
        />
        {SUNDAYS.map((v, i) => (
          <rect
            key={i}
            x={X(i) - 25}
            y="0"
            width="50"
            height={H}
            fill="transparent"
            onPointerEnter={() => setAt(i)}
          />
        ))}
      </svg>
    </div>
  );
}

function FollowUp() {
  const [at, setAt] = useState<number | null>(null);
  const total = FOLLOW_UP.reduce((n, [, v]) => n + v, 0);
  let before = 0;
  return (
    <div className={card}>
      <p className="font-medium">Visitor follow-up</p>
      <div className="mt-3 flex items-center gap-5 sm:max-lg:justify-center">
        <div className="relative size-32 shrink-0">
          <svg
            viewBox="0 0 42 42"
            className="size-full -rotate-90"
            role="img"
            aria-label={`Ring chart of ${total} visitors: ${FOLLOW_UP.map(([n, v]) => `${v} ${n}`).join(', ')}`}
          >
            {FOLLOW_UP.map(([name, value, color], i) => {
              const share = (value / total) * 100;
              const offset = -before;
              before += share;
              return (
                <motion.circle
                  key={name}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="none"
                  stroke={color}
                  strokeWidth={at === i ? 7.5 : 6}
                  strokeDashoffset={offset}
                  initial={{ strokeDasharray: '0 100' }}
                  whileInView={{ strokeDasharray: `${share - 1} ${101 - share}` }}
                  viewport={once}
                  transition={{ duration: 0.8, delay: 0.2 + i * 0.15 }}
                />
              );
            })}
          </svg>
          <p className="absolute inset-0 grid place-content-center text-center">
            <span className="text-2xl leading-none font-medium">
              {at === null ? total : FOLLOW_UP[at]![1]}
            </span>
            <span className="text-xs text-muted">{at === null ? 'guests' : FOLLOW_UP[at]![0]}</span>
          </p>
        </div>
        <ul className="grid gap-1.5 text-sm">
          {FOLLOW_UP.map(([name, value, color], i) => (
            <li
              key={name}
              onPointerEnter={() => setAt(i)}
              onPointerLeave={() => setAt(null)}
              className="flex items-center gap-2"
            >
              <span className="size-2.5 rounded-full" style={{ background: color }} />
              <span className="min-w-20">{name}</span>
              <span className="font-medium">{value}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Departments() {
  return (
    <div className={cn(card, 'lg:col-span-2')}>
      <p className="font-medium">Members by department</p>
      <ul className="mt-3 grid gap-2.5 text-sm">
        {TEAMS.map(([name, value], i) => (
          <li key={name} className="grid grid-cols-[5rem_1fr_2rem] items-center gap-3">
            <span>{name}</span>
            <span className="h-3 rounded-full bg-[#eef0f4]">
              <motion.span
                className="block h-full origin-left rounded-full bg-[#2a78d6]"
                style={{ width: `${(value / 22) * 100}%` }}
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={once}
                transition={{ duration: 0.8, delay: i * 0.08, ease: 'easeOut' }}
              />
            </span>
            <span className="text-right font-medium">{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CheckIn() {
  return (
    <div className={cn(card, 'grid content-between gap-3 !bg-[#101323] !text-white')}>
      <p className="font-medium">Today’s service</p>
      <p className="text-5xl font-medium">
        <CountUp value={92} />
        <span className="text-base text-white/75"> checked in</span>
      </p>
      <div>
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          <span className="bg-[#5aa6f0]" style={{ width: '58%' }} />
          <span className="flex-1 bg-white/35" />
        </div>
        <p className="mt-2 flex justify-between text-sm text-white/80">
          <span>53 by QR code</span>
          <span>39 by hand</span>
        </p>
      </div>
    </div>
  );
}

/** The dashboard as a visitor should meet it: the week in charts. */
export function Showcase() {
  return (
    <MotionConfig reducedMotion="user">
      <section className="py-1">
        <div className="grad-sky relative overflow-hidden px-3 py-12 sm:px-10 sm:py-20">
          <div className="dots-light absolute inset-0 opacity-50" aria-hidden />
          <div className="relative mx-auto max-w-6xl">
            <h2 className="mb-8 text-center text-3xl font-medium text-white sm:text-5xl">
              See the whole week at a glance
            </h2>
            <div className="grid gap-3 rounded-card bg-white p-3 text-ink shadow-lift sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 font-bold">
                  <Mark size={22} /> Overview
                </p>
                <p className="text-sm text-muted">Sample figures</p>
              </div>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {STATS.map(({ icon: Icon, label, value, note }) => (
                  <li key={label} className={card}>
                    <p className="flex items-center justify-between text-sm text-muted">
                      {label}
                      <Icon className="size-4" aria-hidden />
                    </p>
                    <p className="text-3xl font-medium">
                      <CountUp value={value} />
                    </p>
                    <p className="text-xs text-muted">{note}</p>
                  </li>
                ))}
              </ul>
              <div className="grid gap-3 lg:grid-cols-3">
                <Attendance />
                <FollowUp />
                <Departments />
                <CheckIn />
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
