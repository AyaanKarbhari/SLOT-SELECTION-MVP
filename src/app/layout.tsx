import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SquircleFallback } from "@/components/squircle-fallback";
import "./globals.css";

// Self-hosted, Latin-only variable fonts: no request to Google, no flash of
// another font. Text: IBM Plex Sans. Titles: Source Serif 4. Both OFL-licensed.
const plex = localFont({
  src: "./fonts/IBMPlexSans-latin-wght.woff2",
  variable: "--font-plex",
  weight: "100 700",
  display: "swap",
});
const serif = localFont({
  src: "./fonts/SourceSerif4-latin-wght.woff2",
  variable: "--font-serif4",
  weight: "200 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Doubt Sessions",
  description: "Book doubt sessions with your faculty",
  appleWebApp: { capable: true, title: "Doubt Sessions", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the layout use the notch and home-indicator areas; padding comes from
  // env(safe-area-inset-*) so nothing important sits underneath them.
  viewportFit: "cover",
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plex.variable} ${serif.variable} h-full`}>
      <body className="min-h-full">
        {children}
        <SquircleFallback />
      </body>
    </html>
  );
}
