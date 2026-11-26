import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const onest = localFont({
  src: "../../src/app/fonts/Onest-latin.woff2",
  variable: "--font-onest",
  weight: "400 600",
  fallback: ["system-ui", "Arial", "sans-serif"],
});

function siteUrl(): URL | undefined {
  try {
    return process.env.DEMOS_SITE_URL ? new URL(process.env.DEMOS_SITE_URL) : undefined;
  } catch {
    return undefined;
  }
}

// Las demos no se indexan ni pasan de dónde vino la visita; el link solo lo tiene el negocio.
export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: "Propuesta de sitio web",
  description: "Propuesta de sitio web.",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${onest.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
