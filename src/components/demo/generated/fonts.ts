import type { FontPair } from "@/lib/demos/design-spec";
import {
  albertSans, archivo, bricolage, dmSans, dmSerif, fraunces,
  instrument, jost, manrope, mono, newsreader, shoulders, spaceGrotesk,
} from "../kit/fonts";

type Font = { family: string };
type Pair = { display: Font; body: Font };

const f = (x: { style: { fontFamily: string } }): Font => ({ family: x.style.fontFamily });

/** Cada par del spec apunta a fuentes ya autoalojadas; el spec nunca nombra una fuente libre. */
export const FONT_MAP: Record<FontPair, Pair> = {
  "grotesk-mono": { display: f(spaceGrotesk), body: f(mono) },
  "serif-editorial": { display: f(instrument), body: f(albertSans) },
  "geometric-soft": { display: f(jost), body: f(jost) },
  "condensed-bold": { display: f(shoulders), body: f(archivo) },
  "humanist-warm": { display: f(fraunces), body: f(manrope) },
  "mono-technical": { display: f(mono), body: f(spaceGrotesk) },
  "display-contrast": { display: f(dmSerif), body: f(dmSans) },
  "neutral-swiss": { display: f(bricolage), body: f(newsreader) },
};
