import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const onest = localFont({
  src: "./fonts/Onest-latin.woff2",
  variable: "--font-onest",
  weight: "400 600",
  fallback: ["system-ui", "Arial", "sans-serif"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function appUrl(): URL | undefined {
  try {
    return process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL) : undefined;
  } catch {
    return undefined;
  }
}

// La imagen de vista previa de /d/[token] se resuelve contra la base del layout raíz, no la de la página.
export const metadata: Metadata = {
  metadataBase: appUrl(),
  title: "TRM Estudio",
  description: "Panel de TRM Estudio",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${onest.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
