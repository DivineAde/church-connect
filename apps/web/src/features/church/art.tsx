import { cn } from '@churchconnect/ui';

/** An arched stained-glass window, used where the church has no photograph of its own. */
export function Window({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'rounded-t-[12rem] rounded-b-card border-8 border-white/90 bg-cover',
        className,
      )}
      style={{ backgroundImage: 'url(/stained-glass.svg)', backgroundPosition: 'center' }}
    />
  );
}
