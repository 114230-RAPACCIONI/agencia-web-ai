import type { ReactNode } from "react";

/** Sello circular con texto rotando alrededor de un contenido central (la acción principal). */
export function SpinBadge({
  text,
  href,
  label,
  size = 168,
  className = "",
  children,
}: {
  text: string;
  href: string;
  label: string;
  size?: number;
  className?: string;
  children: ReactNode;
}) {
  const id = "badge-" + text.length + "-" + size;
  const ring = `${text} · `.repeat(Math.max(1, Math.round(40 / (text.length + 3))));
  return (
    <a
      href={href}
      aria-label={label}
      style={{ width: size, height: size }}
      className={`group relative grid place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-current ${className}`}
    >
      <svg viewBox="0 0 200 200" className="demo-spin absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <path id={id} d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" />
        </defs>
        <text fontSize="15" fontWeight="600" letterSpacing="3.2" fill="currentColor" className="uppercase">
          <textPath href={`#${id}`} textLength="498">
            {ring}
          </textPath>
        </text>
      </svg>
      <span className="relative text-center transition-transform duration-200 group-hover:scale-105">
        {children}
      </span>
    </a>
  );
}
