import { ThemePicker } from "./theme-picker";

export function SideNotes() {
  return (
    <footer className="mt-10 grid gap-4 border-t border-rule bg-desk px-5 py-8 text-sm md:col-start-1 md:mt-0 md:self-end md:border-0 md:bg-transparent md:pr-5 md:pl-8.5 tall:md:sticky tall:md:bottom-0">
      <ThemePicker />
      <p className="text-muted">
        This is a demo with made-up companies. Your changes stay in this
        browser.
      </p>
      <ul className="grid gap-1.5">
        <li>
          <a
            className="text-link"
            href="https://github.com/MMHFS-Hub/nextjs-saas-dashboard"
          >
            See the code
          </a>
        </li>
        <li>
          <a
            className="text-link"
            href="https://www.fiverr.com/hammadwebexpert"
          >
            Get a dashboard like this
          </a>
        </li>
      </ul>
    </footer>
  );
}
