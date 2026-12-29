const HOUSES = [
  [40, 150, 90],
  [140, 120, 70],
  [220, 165, 100],
  [520, 160, 95],
  [625, 130, 75],
  [710, 170, 100],
] as const;

/** Original illustration: homes around a meeting hall, linked by lit paths. */
export function CommunityArt() {
  return (
    <svg viewBox="0 0 840 300" className="w-full" aria-hidden>
      {HOUSES.map(([x, y, w]) => (
        <path
          key={x}
          d={`M${x + w / 2} ${y + 70} Q ${x + w / 2} 285 420 270`}
          fill="none"
          stroke="#ffc44d"
          strokeWidth="2"
          strokeDasharray="1 9"
          strokeLinecap="round"
        />
      ))}
      {HOUSES.map(([x, y, w]) => (
        <g key={x}>
          <path
            d={`M${x} ${y + 26} L${x + w / 2} ${y} L${x + w} ${y + 26} V${y + 70} H${x} Z`}
            fill="#1b3354"
          />
          <rect x={x + 14} y={y + 36} width="14" height="16" rx="2" fill="#ffc44d" />
          <rect x={x + w - 28} y={y + 36} width="14" height="16" rx="2" fill="#ffc44d" />
        </g>
      ))}
      <path d="M330 140 L420 62 L510 140 V270 H330 Z" fill="#0d57a8" />
      <path d="M392 270 V200 a28 28 0 0 1 56 0 V270 Z" fill="#ffc44d" />
      <circle cx="420" cy="128" r="17" fill="#ffc44d" />
    </svg>
  );
}
