import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <h1>This page does not exist.</h1>
      <Link href="/" className="mt-6 button button-main">
        Go to the overview
      </Link>
    </>
  );
}
