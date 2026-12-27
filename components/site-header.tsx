"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FIRST, setView } from "@/lib/view/state";

const PAGES = [
  { href: "/", label: "Payments" },
  { href: "/customers", label: "Customers" },
  { href: "/team", label: "Team" },
];

/** Pages can put a tool of their own into the header, such as the box for questions. */
export const HEADER_SLOT = "header-slot";

export function SiteHeader() {
  const path = usePathname().replace(/(.)\/$/, "$1");
  return (
    <header className="flex min-h-(--header) flex-wrap items-center gap-x-5 gap-y-2.5 border-b border-line bg-deep px-(--gutter) max-lg:has-[#header-slot:not(:empty)]:pt-3 sm:gap-x-9">
      <Link
        href="/"
        className="flex items-baseline gap-2 pt-1 text-[1.375rem] font-semibold [font-stretch:115%]"
      >
        Daana
        <span lang="ur" dir="rtl" className="logo-urdu" aria-hidden>
          دانہ
        </span>
      </Link>
      <nav aria-label="Pages">
        <ul className="flex gap-4 sm:gap-7">
          {PAGES.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={path === href ? "page" : undefined}
                onClick={(event) => {
                  // On the page itself, its name leads back to the first picture.
                  if (path !== "/" || href !== "/") return;
                  event.preventDefault();
                  setView(FIRST);
                }}
                className="block pt-1 text-soft hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-chana aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div
        id={HEADER_SLOT}
        className="max-lg:order-last max-lg:w-full max-lg:pb-3.5 max-lg:empty:hidden lg:ml-auto lg:w-[27rem]"
      />
      <a
        href="https://github.com/MMHFS-Hub/nextjs-saas-dashboard"
        className="ml-auto pt-1 text-soft text-link max-sm:hidden lg:ml-0"
      >
        See the code
      </a>
    </header>
  );
}
