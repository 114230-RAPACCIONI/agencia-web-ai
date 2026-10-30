import type { CSSProperties } from "react";

/** Espacio reservado para una foto real del cliente: arte abstracto propio, sin imágenes inventadas. */
export function Slot({
  label = "Tu foto acá",
  className = "",
  style,
}: {
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative overflow-hidden ${className}`}
      style={style}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 14px)",
        }}
      />
      <span className="absolute bottom-3 left-3 text-[10px] font-semibold uppercase tracking-[0.2em] opacity-70">
        {label}
      </span>
    </div>
  );
}
