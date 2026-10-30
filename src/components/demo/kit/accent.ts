/** Acentos curados: cada demo toma uno según el nombre, con la tinta que cumple contraste sobre él. */
export const ACCENTS = [
  { accent: "#e8442f", ink: "#14100d" }, // rojo señal
  { accent: "#d4ff3a", ink: "#14100d" }, // lima ácido
  { accent: "#ff8a1f", ink: "#14100d" }, // naranja
  { accent: "#4a63ff", ink: "#ffffff" }, // cobalto
  { accent: "#f5b800", ink: "#14100d" }, // mostaza
] as const;

/** Hash estable (no criptográfico) para repartir acentos de forma determinista. */
export function accentFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return ACCENTS[h % ACCENTS.length];
}

/**
 * Parte el nombre en 1 a 3 líneas equilibradas (minimiza la línea más larga).
 * El titular gigante queda compacto sin cortar palabras.
 */
export function splitLines(name: string): string[] {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  const total = words.join(" ").length;
  const k = Math.min(words.length, total <= 9 ? 1 : total <= 22 ? 2 : 3);
  let best: string[] = [words.join(" ")];
  let bestMax = Infinity;
  const walk = (start: number, left: number, acc: string[]) => {
    if (left === 1) {
      const lines = [...acc, words.slice(start).join(" ")];
      const m = Math.max(...lines.map((l) => l.length));
      if (m < bestMax) {
        bestMax = m;
        best = lines;
      }
      return;
    }
    for (let i = start + 1; i <= words.length - (left - 1); i++) {
      walk(i, left - 1, [...acc, words.slice(start, i).join(" ")]);
    }
  };
  walk(0, k, []);
  return best;
}

/** Tamaño en vw para que la línea más larga entre en ~88 % del ancho (Anton ≈ 0.42 em por letra mayúscula). */
export function fitVw(lines: string[], max = 21, width = 90): number {
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return Math.min(max, Math.floor((width / (longest * 0.43)) * 10) / 10);
}

export function mapsHref(address: string): string | null {
  const q = address.trim();
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

/** Primera línea de los horarios (la franja superior no tiene lugar para más). */
export function firstLine(text: string): string {
  return text.split("\n")[0]?.trim() ?? "";
}

/** Paletas de salón: papel, tinta, acento y dos tonos suaves para arcos y bloques. */
export const SALON_PALETTES = [
  { paper: "#f3ebe1", ink: "#2b211c", accent: "#c4513a", soft: "#e9cdb9", tone: "#d8bd9d" }, // arena y terracota
  { paper: "#eef0e8", ink: "#1f2a24", accent: "#b04a63", soft: "#f0d2d6", tone: "#c3d0bd" }, // salvia y rosa
  { paper: "#f7efe8", ink: "#2a1830", accent: "#7a2e6a", soft: "#e6cde0", tone: "#f0c8a6" }, // crema y ciruela
  { paper: "#eeeaf6", ink: "#191a38", accent: "#3a3ecf", soft: "#d8d2f0", tone: "#f3cdc0" }, // lila y azul
] as const;

export function salonPaletteFor(name: string) {
  let h = 7;
  for (const ch of name) h = (h * 33 + ch.codePointAt(0)!) >>> 0;
  return SALON_PALETTES[h % SALON_PALETTES.length];
}

/** Separa la última palabra para destacarla en cursiva de acento. */
export function splitLast(name: string): [string, string] {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return ["", name.trim()];
  return [words.slice(0, -1).join(" "), words[words.length - 1]];
}
