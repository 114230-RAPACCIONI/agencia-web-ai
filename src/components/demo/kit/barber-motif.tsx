/**
 * Motivo gráfico de barbería en SVG: poste con franjas, navaja y tijera.
 * Reemplaza a las fotos cuando no las hay. Decorativo, usa currentColor y --accent.
 */
export function BarberMotif({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 460" className={className} aria-hidden="true">
      <defs>
        <clipPath id="bm-pole">
          <rect x="70" y="70" width="86" height="320" rx="43" />
        </clipPath>
      </defs>
      {/* Poste */}
      <rect x="62" y="36" width="102" height="30" rx="8" fill="currentColor" />
      <rect x="62" y="394" width="102" height="30" rx="8" fill="currentColor" />
      <g clipPath="url(#bm-pole)">
        <rect x="70" y="70" width="86" height="320" fill="var(--bone)" />
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            d={`M60 ${40 + i * 52} L170 ${100 + i * 52} L170 ${136 + i * 52} L60 ${76 + i * 52} Z`}
            fill="var(--accent)"
          />
        ))}
      </g>
      <rect x="70" y="70" width="86" height="320" rx="43" fill="none" stroke="currentColor" strokeWidth="4" />
      {/* Navaja abierta */}
      <g transform="translate(210 70) rotate(14)" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        <path d="M0 0 H120 Q140 0 140 14 V26 H0 Z" fill="var(--accent)" />
        <path d="M140 14 H210 Q196 38 140 38 Z" fill="currentColor" />
        <circle cx="14" cy="13" r="4" fill="currentColor" />
      </g>
      {/* Tijera */}
      <g transform="translate(250 270)" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="22" cy="100" r="22" />
        <circle cx="78" cy="112" r="22" />
        <path d="M34 82 L110 0 L96 10 L44 96" />
        <path d="M66 92 L8 0 L28 14 L88 94" fill="currentColor" />
      </g>
    </svg>
  );
}
