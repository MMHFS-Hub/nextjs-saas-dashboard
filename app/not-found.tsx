import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="px-(--gutter) py-5">
      <h1>This page does not exist.</h1>
      <Link href="/" className="mt-5 button button-main">
        Go to the payments
      </Link>
    </div>
  );
}
