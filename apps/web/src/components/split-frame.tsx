import { ArrowLeft, Check } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ThemeToggle } from './theme-toggle';
import { Logo, Mark } from './logo';

/** Sign-in and public forms: the story on the left, the form on the right. */
export function SplitFrame({
  title,
  text,
  points,
  children,
}: {
  title: string;
  text?: string;
  points?: string[];
  children: ReactNode;
}) {
  return (
    <div className="site-theme min-h-dvh bg-bg lg:grid lg:grid-cols-2">
      <aside className="max-lg:hidden">
        <div className="grad-dusk on-ink sticky top-0 flex h-dvh flex-col justify-between gap-8 overflow-hidden p-10 text-white xl:p-14">
          <div className="dots-light absolute inset-0 opacity-50" aria-hidden />
          <Mark
            size={420}
            className="pointer-events-none absolute -top-10 -right-28 text-white/15"
          />
          <Link href="/" className="relative inline-flex min-h-11 items-center justify-self-start">
            <Logo />
          </Link>
          <div className="enter relative grid gap-8">
            <p className="max-w-md text-4xl leading-[1.12] font-medium tracking-tight xl:text-5xl">
              {title}
            </p>
            {text && <p className="max-w-md leading-relaxed text-white/85">{text}</p>}
            {points && (
              <ul className="grid gap-2">
                {points.map((point) => (
                  <li
                    key={point}
                    className="flex items-center gap-3 border border-white/20 bg-white/10 p-3 backdrop-blur rounded-card"
                  >
                    <span className="grid size-7 shrink-0 place-items-center bg-white text-brand rounded-tile">
                      <Check className="size-4" aria-hidden />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>
      <div className="flex min-h-dvh flex-col px-5 py-4 sm:px-10">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex min-h-11 items-center lg:invisible">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-ink"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Home
            </Link>
          </div>
        </header>
        <main id="main" className="enter m-auto w-full max-w-md py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
