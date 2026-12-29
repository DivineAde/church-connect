/** Original mark: two open links joined, for "connect". */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-bold ${className}`}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#0d57a8" />
        <path
          d="M17 10.5a7 7 0 1 0 0 11"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M24 10.5a7 7 0 1 0 0 11"
          fill="none"
          stroke="#ffc44d"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      ChurchConnect
    </span>
  );
}
