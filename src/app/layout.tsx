import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource-variable/overpass";
import "./globals.css";

export const metadata: Metadata = {
  title: "RoadTripper",
  description: "Load log for a virtual trucking company",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">RoadTripper</Link>
          <nav aria-label="Main">
            <Link href="/">Loads</Link>
            <Link href="/graphs">Graphs</Link>
          </nav>
          <Link href="/loads/new" className="button">Log a load</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
