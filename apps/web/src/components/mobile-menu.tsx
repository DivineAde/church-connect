'use client';

import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { buttonClass } from '@churchconnect/ui';
import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useMe } from '@/features/auth/use-me';
import { Logo } from './logo';

export function MobileMenu({
  icon,
  links,
  withAccount,
}: {
  icon: ReactNode;
  links: (readonly [string, string])[];
  /** Ends the list with sign-in links, or the dashboard for someone signed in. */
  withAccount?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    ref.current?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);
  const signedIn = Boolean(useMe().data);
  const account = signedIn
    ? ([['/dashboard', 'Open dashboard']] as const)
    : ([
        ['/login', 'Sign in'],
        ['/register', 'Create an account'],
      ] as const);
  const button = 'grid size-11 cursor-pointer place-items-center';
  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        className={`${button} lg:hidden`}
        onClick={() => setOpen(true)}
      >
        {icon}
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
      >
        <MotionConfig reducedMotion="user">
          <AnimatePresence onExitComplete={() => ref.current?.close()}>
            {open && (
              <motion.div
                initial={{ clipPath: 'circle(0% at 92% 5%)' }}
                animate={{ clipPath: 'circle(150% at 92% 5%)' }}
                exit={{ clipPath: 'circle(0% at 92% 5%)' }}
                transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }}
                className="flex h-full flex-col gap-6 overflow-y-auto bg-bg p-5"
              >
                <div className="flex items-center justify-between">
                  <Logo />
                  <button
                    type="button"
                    aria-label="Close menu"
                    className={button}
                    onClick={() => setOpen(false)}
                  >
                    <X className="size-6" aria-hidden />
                  </button>
                </div>
                <motion.nav
                  aria-label="Menu"
                  initial="hide"
                  animate="show"
                  transition={{ staggerChildren: 0.06, delayChildren: 0.18 }}
                  className="grid"
                >
                  {links.map(([href, label]) => (
                    <motion.div
                      key={href}
                      variants={{ hide: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0 } }}
                    >
                      <Link
                        href={href}
                        onClick={() => setOpen(false)}
                        className="flex min-h-16 items-center justify-between border-b border-line text-3xl font-medium tracking-tight"
                      >
                        {label}
                        <ArrowUpRight className="size-6 text-muted" aria-hidden />
                      </Link>
                    </motion.div>
                  ))}
                </motion.nav>
                {withAccount && (
                  <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.45 }}
                    className="mt-auto grid gap-2"
                  >
                    {account.map(([href, label], i) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setOpen(false)}
                        className={buttonClass(
                          i === account.length - 1 ? 'primary' : 'secondary',
                          'justify-center',
                        )}
                      >
                        {label}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </MotionConfig>
      </dialog>
    </>
  );
}
