import { cn } from '@churchconnect/ui';
import Image from 'next/image';

/** A real screen of the product, filled with made-up records. */
export function Shot({ name, alt, className }: { name: string; alt: string; className?: string }) {
  return (
    <span
      className={cn('block overflow-hidden rounded-card border border-line bg-white', className)}
    >
      <Image
        src={`/shots/${name}.webp`}
        alt={alt}
        width={1310}
        height={820}
        sizes="(min-width: 1024px) 60vw, 100vw"
        className="block h-auto w-full"
      />
    </span>
  );
}

export function Phone({
  name,
  alt,
  className,
}: {
  name: 'phone-after' | 'phone-before' | 'm-visit';
  alt: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'block overflow-hidden rounded-[1.5rem] border-[5px] border-[#0c0e14] bg-white shadow-lift',
        className,
      )}
    >
      <Image
        src={`/shots/${name}.webp`}
        alt={alt}
        width={585}
        height={name === 'm-visit' ? 1170 : 975}
        sizes="240px"
        className="block h-auto w-full"
      />
    </span>
  );
}
