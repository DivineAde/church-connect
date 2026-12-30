/** Original mark: two open links joined, for "connect". No backing shape. */
export function Mark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path d="M16.1 9.9a8 8 0 1 0 0 12.2" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M28.1 9.9a8 8 0 1 0 0 12.2" fill="none" stroke="#1e8fe0" strokeWidth="4" />
    </svg>
  );
}

export function Logo({ className = '', size = 30 }: { className?: string; size?: number }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-xl font-bold tracking-tight ${className}`}
    >
      <Mark size={size} />
      ChurchConnect
    </span>
  );
}
