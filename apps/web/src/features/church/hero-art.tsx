/** A meeting hall at sunrise. Drawn in white and gold so it sits on any church colour. */
export function HeroArt() {
  return (
    <svg
      viewBox="0 0 440 320"
      className="w-full max-w-md justify-self-end max-md:hidden"
      aria-hidden
    >
      <circle cx="220" cy="170" r="130" fill="#ffc44d" opacity="0.18" />
      <circle cx="220" cy="170" r="92" fill="#ffc44d" opacity="0.3" />
      <path d="M96 300 V170 L220 74 L344 170 V300 Z" fill="#fff" />
      <path
        d="M80 176 L220 66 L360 176"
        fill="none"
        stroke="#fff"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="220" cy="154" r="24" fill="#ffc44d" />
      {[122, 166, 250, 294].map((x) => (
        <path key={x} d={`M${x} 262 V214 a12 12 0 0 1 24 0 V262 Z`} fill="#0d1b2e" opacity="0.8" />
      ))}
      <path d="M198 300 V232 a22 22 0 0 1 44 0 V300 Z" fill="#ffc44d" />
      <path d="M24 300 H416" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
