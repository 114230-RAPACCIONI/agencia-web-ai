/** Horarios en texto libre ("Martes a viernes: 7:30 a 19:30") → ventanas por día, y estado "abierto ahora". */
export type Windows = [number, number][];
export type Schedule = Record<number, Windows>;

const DAY_RE = "(lun|mar|mie|jue|vie|sab|dom)[a-z]*";
const DAY_INDEX: Record<string, number> = { dom: 0, lun: 1, mar: 2, mie: 3, jue: 4, vie: 5, sab: 6 };
const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function plain(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function daysOf(spec: string): number[] {
  if (/\b(todos los dias|toda la semana|diario)\b/.test(spec)) return [0, 1, 2, 3, 4, 5, 6];
  const out: number[] = [];
  for (const piece of spec.split(/,|\sy\s/)) {
    const range = piece.match(new RegExp(`${DAY_RE}\\s*(?:a|al|-|–)\\s*${DAY_RE}`));
    if (range) {
      const from = DAY_INDEX[range[1]];
      const to = DAY_INDEX[range[2]];
      for (let d = from; ; d = (d + 1) % 7) {
        out.push(d);
        if (d === to) break;
      }
      continue;
    }
    const single = piece.match(new RegExp(DAY_RE));
    if (single) out.push(DAY_INDEX[single[1]]);
  }
  return out;
}

function windowsOf(spec: string): Windows | null {
  if (/cerrad/.test(spec)) return [];
  const out: Windows = [];
  const re = /(\d{1,2})(?::(\d{2}))?\s*(?:hs?\.?)?\s*(?:a|-|–|—)\s*(\d{1,2})(?::(\d{2}))?/g;
  for (const m of spec.matchAll(re)) {
    const a = Number(m[1]) * 60 + Number(m[2] ?? 0);
    const b = Number(m[3]) * 60 + Number(m[4] ?? 0);
    if (a < b && b <= 24 * 60) out.push([a, b]);
  }
  return out.length ? out : null;
}

/** Devuelve null si el texto no se puede leer con certeza (la demo entonces no muestra el estado en vivo). */
export function parseSchedule(hours: string): Schedule | null {
  const schedule: Schedule = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  let parsed = 0;
  for (const line of plain(hours).split(/\r?\n|;/)) {
    // "Todos los días, de 8 a 20": sin dos puntos, la primera coma separa los días del horario.
    let i = line.indexOf(":");
    if (i < 0 || /\d/.test(line.slice(0, i))) i = line.indexOf(",");
    if (i < 0) continue;
    const spec = line.slice(0, i);
    if (/\d/.test(spec)) continue;
    const days = daysOf(spec);
    const windows = windowsOf(line.slice(i + 1));
    if (!days.length || !windows) continue;
    for (const d of days) schedule[d] = windows;
    parsed += days.length;
  }
  return parsed ? schedule : null;
}

const hhmm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

export type OpenStatus = { open: boolean; text: string };

/** `day` 0 = domingo; `minutes` desde medianoche, hora local del negocio. */
export function statusAt(schedule: Schedule, day: number, minutes: number): OpenStatus {
  const now = schedule[day].find(([a, b]) => minutes >= a && minutes < b);
  if (now) return { open: true, text: `Abierto ahora, hasta las ${hhmm(now[1])}` };
  const later = schedule[day].find(([a]) => a > minutes);
  if (later) return { open: false, text: `Cerrado, abre hoy a las ${hhmm(later[0])}` };
  for (let k = 1; k <= 7; k++) {
    const d = (day + k) % 7;
    const first = schedule[d][0];
    if (first) {
      const when = k === 1 ? "mañana" : `el ${DAY_NAMES[d]}`;
      return { open: false, text: `Cerrado, abre ${when} a las ${hhmm(first[0])}` };
    }
  }
  return { open: false, text: "Cerrado" };
}

/** Día y minutos actuales en la zona horaria dada. */
export function localNow(date: Date, timeZone = "America/Argentina/Buenos_Aires") {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}
