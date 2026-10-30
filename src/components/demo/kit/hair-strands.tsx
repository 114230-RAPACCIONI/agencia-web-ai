/**
 * Hebras de pelo dibujadas en SVG: curvas paralelas que ondulan con fase creciente.
 * Es el motivo gráfico del rubro cuando no hay fotos. Decorativo y determinista.
 */
export function HairStrands({ count = 26, className = "" }: { count?: number; className?: string }) {
  const W = 400;
  const H = 560;
  const paths = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const base = 20 + t * (W - 40);
    // Ondas largas y suaves; la fase crece de hebra en hebra para que fluyan juntas.
    const amp = 38 + Math.sin(t * Math.PI) * 34;
    const phase = t * 1.7;
    const k = 0.0125;
    let d = "";
    for (let y = -10; y <= H + 10; y += 5) {
      const x = base + amp * Math.sin(y * k + phase) + 22 * Math.sin(y * 0.0045 + t * 3);
      d += `${d ? "L" : "M"}${x.toFixed(1)},${y} `;
    }
    return { d, w: 1 + Math.sin(t * Math.PI) * 1.6, o: 0.3 + Math.sin(t * Math.PI) * 0.65 };
  });
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill="none"
          stroke="currentColor"
          strokeWidth={p.w}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={p.o}
        />
      ))}
    </svg>
  );
}
