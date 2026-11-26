import localFont from "next/font/local";

/** Fuentes de las plantillas (autoalojadas, licencia OFL). Cada una expone una variable CSS. */
export const anton = localFont({
  src: "../../../app/fonts/Anton-latin.woff2",
  variable: "--font-anton",
  weight: "400",
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

export const instrument = localFont({
  src: [
    { path: "../../../app/fonts/InstrumentSerif-latin.woff2", weight: "400", style: "normal" },
    { path: "../../../app/fonts/InstrumentSerif-italic-latin.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  fallback: ["Georgia", "serif"],
});

export const shoulders = localFont({
  src: "../../../app/fonts/BigShouldersDisplay-latin.woff2",
  variable: "--font-shoulders",
  weight: "100 900",
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

export const mono = localFont({
  src: "../../../app/fonts/JetBrainsMono-latin.woff2",
  variable: "--font-mono-demo",
  weight: "400 700",
  fallback: ["ui-monospace", "Menlo", "monospace"],
});

export const fraunces = localFont({
  src: [
    { path: "../../../app/fonts/Fraunces-latin.woff2", style: "normal" },
    { path: "../../../app/fonts/Fraunces-italic-latin.woff2", style: "italic" },
  ],
  variable: "--font-fraunces",
  weight: "100 900",
  fallback: ["Georgia", "serif"],
});

export const bricolage = localFont({
  src: "../../../app/fonts/BricolageGrotesque-latin.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
  fallback: ["Arial", "sans-serif"],
});

export const cormorant = localFont({
  src: [
    { path: "../../../app/fonts/CormorantGaramond-latin.woff2", style: "normal" },
    { path: "../../../app/fonts/CormorantGaramond-italic-latin.woff2", style: "italic" },
  ],
  variable: "--font-cormorant",
  weight: "300 700",
  fallback: ["Georgia", "serif"],
});

export const jost = localFont({
  src: "../../../app/fonts/Jost-latin.woff2",
  variable: "--font-jost",
  weight: "100 900",
  fallback: ["Arial", "sans-serif"],
});

export const archivo = localFont({
  src: "../../../app/fonts/Archivo-latin.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  fallback: ["Impact", "Arial", "sans-serif"],
});

export const syne = localFont({
  src: "../../../app/fonts/Syne-latin.woff2",
  variable: "--font-syne",
  weight: "400 800",
  fallback: ["Arial", "sans-serif"],
});

export const spaceGrotesk = localFont({
  src: "../../../app/fonts/SpaceGrotesk-latin.woff2",
  variable: "--font-space",
  weight: "300 700",
  fallback: ["Arial", "sans-serif"],
});

export const dmSerif = localFont({
  src: [
    { path: "../../../app/fonts/DMSerifDisplay-latin.woff2", style: "normal" },
    { path: "../../../app/fonts/DMSerifDisplay-italic-latin.woff2", style: "italic" },
  ],
  variable: "--font-dmserif",
  weight: "400",
  fallback: ["Georgia", "serif"],
});

export const dmSans = localFont({
  src: "../../../app/fonts/DMSans-latin.woff2",
  variable: "--font-dmsans",
  weight: "100 1000",
  fallback: ["Arial", "sans-serif"],
});

export const manrope = localFont({
  src: "../../../app/fonts/Manrope-latin.woff2",
  variable: "--font-manrope",
  weight: "200 800",
  fallback: ["Arial", "sans-serif"],
});

export const newsreader = localFont({
  src: "../../../app/fonts/Newsreader-latin.woff2",
  variable: "--font-newsreader",
  weight: "200 800",
  fallback: ["Georgia", "serif"],
});

export const imbue = localFont({
  src: "../../../app/fonts/Imbue-latin.woff2",
  variable: "--font-imbue",
  weight: "100 900",
  fallback: ["Georgia", "serif"],
});

export const albertSans = localFont({
  src: "../../../app/fonts/AlbertSans-latin.woff2",
  variable: "--font-albert",
  weight: "100 900",
  fallback: ["Arial", "sans-serif"],
});

export const kaiseiDecol = localFont({
  src: "../../../app/fonts/KaiseiDecol-700-latin.woff2",
  variable: "--font-kaisei",
  weight: "700",
  fallback: ["Georgia", "serif"],
});

export const ledger = localFont({
  src: "../../../app/fonts/Ledger-latin.woff2",
  variable: "--font-ledger",
  weight: "400",
  fallback: ["Georgia", "serif"],
});

export const buenard = localFont({
  src: [
    { path: "../../../app/fonts/Buenard-latin.woff2", weight: "400" },
    { path: "../../../app/fonts/Buenard-700-latin.woff2", weight: "700" },
  ],
  variable: "--font-buenard",
  fallback: ["Georgia", "serif"],
});

export const unifrakturCook = localFont({
  src: "../../../app/fonts/UnifrakturCook-latin.woff2",
  variable: "--font-unifraktur",
  weight: "700",
  fallback: ["Georgia", "serif"],
});

export const merriweather = localFont({
  src: "../../../app/fonts/Merriweather-latin.woff2",
  variable: "--font-merriweather",
  weight: "300 900",
  fallback: ["Georgia", "serif"],
});

export const petronaItalic = localFont({
  src: "../../../app/fonts/Petrona-italic-latin.woff2",
  variable: "--font-petrona",
  weight: "100 900",
  style: "italic",
  fallback: ["Georgia", "serif"],
});
