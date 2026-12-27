"use client";

import { useState } from "react";
import {
  COUNTRIES,
  METHODS,
  PLANS,
  REGION_OF,
  REGIONS,
  STATUSES,
} from "@/lib/data/lists";
import type { Facet, Summary } from "@/lib/engine/filter";
import { COLOUR_OF, PULSES } from "@/lib/view/colours";
import { setFilter, setView, type View } from "@/lib/view/state";
import { Lines, toggled, type Line } from "../lines";

const LISTS: { facet: Facet; title: string; names: readonly string[] }[] = [
  { facet: "plan", title: "Plan", names: PLANS },
  { facet: "status", title: "Result", names: STATUSES },
  { facet: "method", title: "Paid by", names: METHODS },
  {
    facet: "country",
    title: "Country",
    names: COUNTRIES.map(({ name }) => name),
  },
];

/** The lists beside the picture. They also say which colour is which. */
export function Facets({
  view,
  summary,
}: {
  view: View;
  summary: Summary | null;
}) {
  const [all, setAll] = useState(false);
  return (
    <div className="grid content-start gap-x-10 gap-y-5 px-(--gutter) py-5 sm:grid-cols-2 lg:grid-cols-1 lg:px-6">
      {LISTS.map(({ facet, title, names }) => {
        const counts = summary?.facets[facet] ?? [];
        const chosen = view.filter[facet];
        const coloured = COLOUR_OF[facet] === view.colour;
        const long = facet === "country";
        let lines = names.map((name, id): Line => ({
          id,
          name,
          count: counts[id] ?? 0,
          colour: coloured ? PULSES[long ? REGION_OF[id] : id] : undefined,
        }));
        if (long) {
          lines.sort((a, b) => b.count - a.count);
          if (!all) {
            lines = lines.filter(({ id }, k) => k < 5 || chosen.includes(id));
          }
        }
        return (
          <Lines
            key={facet}
            title={title}
            lines={lines}
            chosen={chosen}
            onToggle={(id) => setFilter({ [facet]: toggled(chosen, id) })}
            action={
              <button
                type="button"
                aria-pressed={coloured}
                onClick={() => setView({ colour: COLOUR_OF[facet] })}
                className="text-[0.9375rem] text-soft text-link hover:text-ink aria-pressed:text-ink aria-pressed:no-underline"
              >
                {coloured
                  ? long
                    ? "Coloured by region"
                    : "Coloured"
                  : "Colour by this"}
              </button>
            }
          >
            {long && (
              <>
                {coloured && (
                  <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1 text-[0.9375rem] text-soft">
                    {REGIONS.map((region, i) => (
                      <li key={region} className="flex items-center gap-1.5">
                        <span
                          className="mb-0.5 size-2.5 rounded-full"
                          style={{ background: PULSES[i] }}
                        />
                        {region}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => setAll(!all)}
                  className="mt-2.5 text-soft text-link hover:text-ink"
                >
                  {all ? "Show fewer" : `Show all ${names.length} countries`}
                </button>
              </>
            )}
          </Lines>
        );
      })}
    </div>
  );
}
