"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { COUNTRIES, PLANS } from "@/lib/data/lists";
import { DAY, dayName } from "@/lib/data/calendar";
import { newest, open, type run } from "@/lib/engine/client";
import type { Person, Sort } from "@/lib/engine/people";
import { nameOf } from "@/lib/engine/why";
import { PULSES } from "@/lib/view/colours";
import {
  ALL_PEOPLE,
  peopleFromQuery,
  peopleToQuery,
  type PeopleView,
} from "@/lib/view/people-state";
import { and, count, exactMoney, money, percent } from "@/lib/view/words";
import { Lines, toggled } from "../lines";
import { PersonPanel } from "./person-panel";

type Found = Awaited<ReturnType<typeof run<"people">>>;

/** The height of a line. Only the lines on the screen exist. */
const ROW = 52;
const STATES = ["Still paying", "Left"];

const COLUMNS: { name: string; sort?: Sort; className?: string }[] = [
  { name: "Customer", sort: "name" },
  { name: "Country", className: "people-country" },
  { name: "Plan", className: "people-plan" },
  { name: "Since", sort: "since", className: "people-since" },
  { name: "Paid each month, 2025 and 2026", className: "people-beads" },
  { name: "Failed", sort: "failed", className: "people-failed" },
  { name: "Paid", sort: "paid", className: "justify-end" },
];

export default function Customers() {
  const [view, setAll] = useState(() =>
    peopleFromQuery(window.location.search),
  );
  const [ready, setReady] = useState(false);
  const [found, setFound] = useState<Found | null>(null);
  const [lines, setLines] = useState({ from: 0, to: 30 });
  const scroller = useRef<HTMLDivElement>(null);

  const change = (some: Partial<PeopleView>) => {
    const next = { ...view, ...some };
    setAll(next);
    const query = peopleToQuery(next);
    window.history.replaceState(null, "", query ? `?${query}` : "./");
    // Another list starts at its top.
    if (!("who" in some)) scroller.current?.scrollTo({ top: 0 });
  };

  useEffect(() => {
    void open().then(() => setReady(true));
  }, []);

  const ask = useMemo(() => newest("people", setFound), []);
  useEffect(() => {
    if (!ready) return;
    const { search, plan, country, state, sort, up } = view;
    ask({ search, plan, country, state, sort, up, ...lines });
  }, [ask, lines, ready, view]);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const look = () => {
      const first = Math.floor(element.scrollTop / ROW);
      const many = Math.ceil(element.clientHeight / ROW);
      // In steps, so that not every pixel is a new question.
      const from = Math.max(0, Math.floor((first - 12) / 10) * 10);
      const to = Math.ceil((first + many + 12) / 10) * 10;
      setLines((now) =>
        now.from === from && now.to === to ? now : { from, to },
      );
    };
    look();
    const watch = new ResizeObserver(look);
    watch.observe(element);
    element.addEventListener("scroll", look, { passive: true });
    return () => {
      watch.disconnect();
      element.removeEventListener("scroll", look);
    };
  }, []);

  return (
    <div className="frame">
      <div className="flex min-w-0 flex-col max-lg:h-[calc(100dvh-var(--header))] lg:row-span-2">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 px-(--gutter) pt-5 pb-4">
          <div>
            <h1 aria-live="polite">
              {found ? title(view, found) : "Customers"}
            </h1>
            <p className="mt-1 text-[1.0625rem] text-soft">
              {found
                ? found.count
                  ? `${percent(found.active, found.count)} still pay. ${exactMoney(found.paid / found.count)} for each of them on average.`
                  : "Take away a filter to see more."
                : "They are on their way."}
            </p>
          </div>
          <input
            type="search"
            aria-label="Search customers by name"
            placeholder="Search by name"
            autoComplete="off"
            spellCheck={false}
            className="w-full field sm:w-72"
            value={view.search}
            onChange={(event) => change({ search: event.target.value })}
          />
        </div>

        <div
          role="table"
          aria-label="Customers"
          aria-rowcount={(found?.count ?? 0) + 1}
          className="people"
        >
          <div role="row" className="people-line people-head">
            {COLUMNS.map(({ name, sort, className = "" }) => (
              <div
                key={name}
                role="columnheader"
                aria-sort={
                  sort && view.sort === sort
                    ? view.up
                      ? "ascending"
                      : "descending"
                    : undefined
                }
                className={`flex ${className}`}
              >
                {sort ? (
                  <button
                    type="button"
                    className={`flex items-center gap-1.5 hover:text-ink ${view.sort === sort ? "text-ink" : ""}`}
                    onClick={() =>
                      change({
                        sort,
                        up:
                          view.sort === sort
                            ? !view.up
                            : sort === "name" || sort === "since",
                      })
                    }
                  >
                    {name}
                    <Arrow shown={view.sort === sort} up={view.up} />
                  </button>
                ) : (
                  name
                )}
              </div>
            ))}
          </div>

          <div ref={scroller} className="people-scroll" tabIndex={-1}>
            <div
              className="relative"
              style={{ height: (found?.count ?? 0) * ROW }}
            >
              {found?.people.map((person, i) => (
                <PersonLine
                  key={person.id}
                  person={person}
                  index={found.from + i}
                  open={view.who === person.id}
                  onOpen={() => change({ who: person.id })}
                />
              ))}
            </div>
            {found?.count === 0 && (
              <p className="px-(--gutter) py-5">
                Nobody fits.{" "}
                <button
                  type="button"
                  className="text-link"
                  onClick={() => change(ALL_PEOPLE)}
                >
                  Show all customers
                </button>
              </p>
            )}
          </div>
        </div>
      </div>

      <aside
        aria-label={view.who === null ? "Filters" : "Customer"}
        className={`frame-side lg:row-span-2 lg:border-l lg:border-line ${view.who === null ? "max-lg:border-t max-lg:border-line" : "max-lg:fixed max-lg:inset-0 max-lg:z-20 max-lg:overflow-y-auto"}`}
      >
        {view.who !== null && ready ? (
          <PersonPanel
            key={view.who}
            id={view.who}
            onClose={() => change({ who: null })}
          />
        ) : (
          <div className="grid content-start gap-5 px-(--gutter) py-5 lg:px-6">
            <Lines
              title="Now"
              lines={STATES.map((name, id) => ({
                id,
                name,
                count: found?.counts.state[id] ?? 0,
              }))}
              chosen={view.state}
              onToggle={(id) => change({ state: toggled(view.state, id) })}
            />
            <Lines
              title="Plan"
              lines={PLANS.map((name, id) => ({
                id,
                name,
                count: found?.counts.plan[id] ?? 0,
                colour: PULSES[id],
              }))}
              chosen={view.plan}
              onToggle={(id) => change({ plan: toggled(view.plan, id) })}
            />
            <Lines
              title="Country"
              lines={COUNTRIES.map(({ name }, id) => ({
                id,
                name,
                count: found?.counts.country[id] ?? 0,
              })).sort((a, b) => b.count - a.count)}
              chosen={view.country}
              onToggle={(id) => change({ country: toggled(view.country, id) })}
            />
          </div>
        )}
      </aside>
    </div>
  );
}

function title({ search, plan, country, state }: PeopleView, found: Found) {
  const one = found.count === 1;
  const words = [
    count(found.count),
    plan.length ? and(plan.map((id) => PLANS[id])) : "",
    one ? "customer" : "customers",
    search.trim() ? `called “${search.trim()}”` : "",
    country.length
      ? country.length <= 3
        ? `in ${and(country.map(nameOf))}`
        : `in ${country.length} countries`
      : "",
    state.length === 1
      ? state[0]
        ? "who left"
        : one
          ? "who still pays"
          : "who still pay"
      : "",
  ].filter(Boolean);
  if (!found.count) {
    return `There are no ${words.slice(1).join(" ").replace("customer ", "customers ")}.`;
  }
  return `${words.join(" ")} paid ${money(found.paid)}.`;
}

function PersonLine({
  person,
  index,
  open,
  onOpen,
}: {
  person: Person;
  index: number;
  open: boolean;
  onOpen: () => void;
}) {
  const { name, plan, country, since, failed, paid, active, months } = person;
  return (
    <div
      role="row"
      aria-rowindex={index + 2}
      data-open={open}
      className={`people-line absolute inset-x-0 top-0 ${active ? "" : "text-soft"}`}
      style={{ height: ROW, translate: `0 ${index * ROW}px` }}
    >
      <div role="cell" className="min-w-0">
        <button
          type="button"
          onClick={onOpen}
          className="block w-full truncate text-left font-semibold after:absolute after:inset-0"
        >
          {name}
        </button>
        <span className="block truncate text-[0.9375rem] text-soft people-small">
          {COUNTRIES[country].name}, {PLANS[plan]}
        </span>
      </div>
      <div role="cell" className="truncate people-country">
        {COUNTRIES[country].name}
      </div>
      <div role="cell" className="flex items-center gap-2 people-plan">
        <span
          className="mb-0.5 size-2.5 shrink-0 rounded-full"
          style={{ background: PULSES[plan] }}
        />
        {PLANS[plan]}
      </div>
      <div role="cell" className="people-since">
        {sinceWords(since)}
      </div>
      <div role="cell" className="people-beads">
        <Beads months={months} colour={PULSES[plan]} />
      </div>
      <div role="cell" className="people-failed">
        {failed || ""}
      </div>
      <div role="cell" className="text-right">
        {exactMoney(paid)}
      </div>
    </div>
  );
}

export const sinceWords = (day: number) =>
  day < 0 ? "Before 2025" : dayName(day * DAY).replace(/ (\w{3})\w* /, " $1 ");

/** One grain for every month, as large as the money that came in. */
export function Beads({
  months,
  colour,
}: {
  months: number[];
  colour: string;
}) {
  const most = Math.max(1, ...months);
  return (
    <svg viewBox="0 0 228 20" className="h-5 w-57" aria-hidden>
      {months.map((cents, i) => (
        <circle
          key={i}
          cx={5 + i * 9.48}
          cy={10}
          r={cents ? 1.4 + 3.2 * Math.sqrt(cents / most) : 0.9}
          fill={cents ? colour : "#6b76a8"}
        />
      ))}
    </svg>
  );
}

function Arrow({ shown, up }: { shown: boolean; up: boolean }) {
  return (
    <svg
      viewBox="0 0 10 6"
      aria-hidden
      className={`mb-0.5 w-2.5 ${shown ? "text-chana" : "opacity-0"} ${up ? "rotate-180" : ""}`}
    >
      <path
        d="M1 1 5 5 9 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}
