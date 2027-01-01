import type { ReactNode } from 'react';

/** The opening of an inner page: what it is about, beside a picture of it. */
export function PageHead({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="pb-1">
      <div className="wide grid items-center gap-10 overflow-hidden bg-bg py-14 sm:py-20 lg:grid-cols-[5fr_6fr]">
        <div className="enter grid gap-5">
          <h1 className="text-4xl leading-[1.05] font-medium sm:text-6xl">{title}</h1>
          <p className="max-w-md text-lg leading-relaxed text-muted">{text}</p>
        </div>
        <div className="enter min-w-0">{children}</div>
      </div>
    </section>
  );
}

/** Two pictures, one laid over the corner of the other. */
export function Layered({ back, front }: { back: ReactNode; front: ReactNode }) {
  return (
    <div className="relative pr-6 pb-10 sm:pr-12">
      <div className="rounded-card bg-surface p-3 sm:p-5">{back}</div>
      <div className="absolute right-0 bottom-0 w-2/5 shadow-lift">{front}</div>
    </div>
  );
}
