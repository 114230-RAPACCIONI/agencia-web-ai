/** Cuentarrevoluciones decorativo: la aguja barre la escala al cargar. Sin datos del negocio. */
export function Gauge({ className = "" }: { className?: string }) {
  const ticks = Array.from({ length: 33 }, (_, i) => i);
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="2" />
      <circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="1" />
      {ticks.map((i) => {
        const major = i % 4 === 0;
        const hot = i >= 26;
        return (
          <line
            key={i}
            x1="200"
            y1={major ? 28 : 40}
            x2="200"
            y2="54"
            transform={`rotate(${-135 + i * 8.4375} 200 200)`}
            stroke={hot ? "var(--accent)" : "currentColor"}
            strokeWidth={major ? 4 : 2}
            strokeOpacity={hot ? 1 : major ? 0.9 : 0.4}
          />
        );
      })}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
        const a = ((-135 + n * 33.75 - 90) * Math.PI) / 180;
        return (
          <text
            key={n}
            x={200 + 112 * Math.cos(a)}
            y={200 + 112 * Math.sin(a) + 9}
            textAnchor="middle"
            fontSize="26"
            fontWeight="700"
            fill="currentColor"
            fillOpacity=".75"
            style={{ fontFamily: "var(--font-shoulders)" }}
          >
            {n}
          </text>
        );
      })}
      <text x="200" y="285" textAnchor="middle" fontSize="13" letterSpacing="4" fill="currentColor" fillOpacity=".5" style={{ fontFamily: "var(--font-mono-demo)" }}>
        x1000 RPM
      </text>
      <g className="demo-needle">
        <path d="M196 214 L200 52 L204 214Z" fill="var(--accent)" />
        <circle cx="200" cy="200" r="22" fill="var(--accent)" />
        <circle cx="200" cy="200" r="8" fill="var(--ink)" />
      </g>
    </svg>
  );
}
