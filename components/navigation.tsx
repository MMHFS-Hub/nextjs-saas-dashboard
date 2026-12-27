"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

const PAGES = [
  { href: "/", label: "Overview" },
  { href: "/customers", label: "Customers" },
  { href: "/invoices", label: "Invoices" },
  { href: "/team", label: "Team" },
  { href: "/settings", label: "Settings" },
];

export function Navigation() {
  const { state } = useStore();
  const path = usePathname().replace(/(.)\/$/, "$1");

  return (
    <header className="border-b border-rule bg-desk pt-4 md:sticky md:top-0 md:col-start-1 md:self-start md:border-0 md:bg-transparent md:pt-11 md:pl-5">
      <p className="px-5 text-lg font-bold tracking-tight wrap-anywhere md:px-3.5">
        {state.company}
      </p>

      <nav aria-label="Pages" className="mt-2 md:mt-6">
        <ul className="-mb-px flex flex-wrap justify-between px-3.5 sm:justify-start sm:gap-x-3 md:flex-col md:gap-0.5 md:px-0">
          {PAGES.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="tab"
                aria-current={path === href ? "page" : undefined}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
