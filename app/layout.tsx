import "@fontsource-variable/public-sans/wght.css";
import "./globals.css";

import type { Metadata } from "next";
import { Navigation } from "@/components/navigation";
import { SideNotes } from "@/components/side-notes";
import { UndoBar } from "@/components/undo-bar";

/** Sets the saved theme before the first paint, so the page never flashes. */
const THEME_SCRIPT = `try {
  const theme = localStorage.getItem("dashboard-theme");
  if (/^(light|dark)$/.test(theme)) document.documentElement.dataset.theme = theme;
} catch {}`;

export const metadata: Metadata = {
  metadataBase: new URL("https://mmhfs-hub.github.io"),
  title: { default: "Overview | Example Inc.", template: "%s | Example Inc." },
  description:
    "Demo dashboard for a subscription app, built with Next.js and TypeScript: revenue, customers, invoices and team.",
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // The script changes data-theme before React starts. That is expected here.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="binder min-h-dvh">
        <a
          href="#content"
          className="button button-main sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10"
        >
          Skip to the content
        </a>
        <Navigation />
        <main
          id="content"
          className="px-5 py-8 md:col-start-2 md:px-10 md:py-11 xl:px-14"
        >
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
        <SideNotes />
        <UndoBar />
      </body>
    </html>
  );
}
