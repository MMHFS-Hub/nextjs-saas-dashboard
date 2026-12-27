import "@fontsource-variable/anek-latin/wdth.css";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/site-header";
import { UndoBar } from "@/components/undo-bar";

const urdu = localFont({
  src: "./fonts/daana.woff2",
  variable: "--urdu",
  display: "block",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mmhfs-hub.github.io"),
  title: { default: "Daana | One million payments", template: "%s | Daana" },
  description:
    "A dashboard in which every payment is a grain. One million of them move to answer your question, live in the browser.",
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#161b36" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={urdu.variable}>
      <body className="min-h-dvh">
        <a
          href="#content"
          className="button button-main sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30"
        >
          Skip to the content
        </a>
        <SiteHeader />
        <main id="content">{children}</main>
        <UndoBar />
      </body>
    </html>
  );
}
