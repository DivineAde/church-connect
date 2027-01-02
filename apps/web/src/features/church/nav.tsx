'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function ChurchNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Church"
      className="mt-2 flex overflow-x-auto rounded-btn bg-bg p-1 shadow-soft"
    >
      {items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? 'page' : undefined}
          className="inline-flex min-h-11 shrink-0 items-center rounded-btn px-4 text-sm font-medium hover:bg-surface aria-[current=page]:bg-brand aria-[current=page]:text-white lg:flex-1 lg:justify-center"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
