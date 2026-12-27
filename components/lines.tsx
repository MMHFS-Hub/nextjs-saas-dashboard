"use client";

import { percent, shortCount } from "@/lib/view/words";

export type Line = { id: number; name: string; count: number; colour?: string };

/** A list that counts along, and that filters when somebody clicks on a line. */
export function Lines({
  title,
  lines,
  chosen,
  onToggle,
  action,
  children,
}: {
  title: string;
  lines: Line[];
  chosen: number[];
  onToggle: (id: number) => void;
  /** Beside the title. */
  action?: React.ReactNode;
  /** Under the list. */
  children?: React.ReactNode;
}) {
  const most = Math.max(1, ...lines.map(({ count }) => count));
  const sum = lines.reduce((all, { count }) => all + count, 0);
  return (
    <section>
      <div className="flex items-baseline justify-between gap-4">
        <h2>{title}</h2>
        {action}
      </div>
      <ul className="mt-1.5">
        {lines.map(({ id, name, count, colour = "#7f8abd" }) => {
          const on = !chosen.length || chosen.includes(id);
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={chosen.includes(id)}
                onClick={() => onToggle(id)}
                className={`group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-3 pt-1 pb-0.5 text-left transition-opacity ${on ? "" : "opacity-50 hover:opacity-100"}`}
              >
                <span
                  className={`truncate group-hover:underline group-hover:underline-offset-4 ${chosen.includes(id) ? "font-semibold" : ""}`}
                >
                  {name}
                </span>
                <span title={percent(count, sum)} className="text-soft">
                  {shortCount(count)}
                </span>
                <span className="col-span-2 h-[3px] bg-fold">
                  <span
                    className="block h-full origin-left transition-[scale] duration-500"
                    style={{ scale: `${count / most} 1`, background: colour }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}

export const toggled = (list: number[], id: number) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
