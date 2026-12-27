"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { newest, open, run } from "@/lib/engine/client";
import { EVERYTHING, type Filter } from "@/lib/engine/filter";
import type { Arrangement, Heap } from "@/lib/engine/layout";
import type { Finding } from "@/lib/engine/why";
import type { Look, Opened } from "@/lib/engine/worker";
import { customerName } from "@/lib/data/names";
import { FIRST, setFilter, setView, useView } from "@/lib/view/state";
import { chips, count, details, headline } from "@/lib/view/words";
import { HEADER_SLOT } from "../site-header";
import { AskBox } from "./ask-box";
import { Facets } from "./facets";
import { areaFor, densityFor, Stage, type Result } from "./stage";
import { short, Strip } from "./strip";

const TABS: { by: Arrangement; name: string }[] = [
  { by: "when", name: "When" },
  { by: "where", name: "Where" },
  { by: "amount", name: "How much" },
  { by: "hour", name: "Hour" },
  { by: "plan", name: "Plan" },
  { by: "loyalty", name: "Loyalty" },
];

type Size = { width: number; height: number; density: number };

export default function Explorer() {
  const view = useView();
  const [data, setData] = useState<Opened | null>(null);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [active, setActive] = useState<Finding | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [writing, setWriting] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const look = useRef<((look: Look) => void) | null>(null);

  useEffect(() => {
    open().then(setData, () => setFailed(true));
  }, []);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const watch = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = element;
      setSize({ width, height, density: densityFor(width, height) });
    });
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    let before: Look | null = null;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    look.current = newest("look", (seen, now) => {
      const { filter, by, colour } = now;
      let seconds = 0.7;
      if (still.matches) seconds = 0;
      else if (!before) seconds = 3.6;
      else if (dragging.current) seconds = 0.2;
      else if (before.by !== by) seconds = 1.9;
      else if (before.filter !== filter) seconds = 1.25;
      setResult({ seen, view: { filter, by, colour }, seconds, pour: !before });
      before = now;
    });
  }, []);

  useEffect(() => {
    if (!data || !size) return;
    const { width, height, density } = size;
    const area = areaFor(view.by, width, height, density);
    look.current?.({ ...view, area, density });
  }, [data, size, view]);

  const summary = result?.seen.summary ?? null;
  const who = view.filter.customer;
  const customer = who === null ? undefined : customerName(who);
  const shownFilter = result?.view.filter ?? view.filter;

  const showFinding = (finding: Finding) => {
    if (active === finding) {
      setActive(null);
      setView({ filter: EVERYTHING, by: "when", colour: "plan" });
      return;
    }
    setActive(finding);
    const { country } = finding.filter;
    const more = finding.kind === "more" || finding.kind === "fewer";
    setView({
      filter: { ...EVERYTHING, ...(finding.filter as Partial<Filter>) },
      by: country ? "where" : "when",
      colour: more ? "plan" : country ? "region" : "method",
    });
  };
  // Any other change ends the story of a finding.
  const told =
    active && active.from === view.filter.from && active.to === view.filter.to
      ? active
      : null;
  // The first sentence of the story is the title, the rest stands under it.
  const [story, reason] = told?.text.split(/(?<=\.) (?=\d+% of)/) ?? [];

  const openHeap = useCallback(({ into }: Heap) => {
    if (into) setFilter(into);
  }, []);

  const download = async () => {
    setWriting(true);
    try {
      const url = URL.createObjectURL(await run("csv"));
      const link = document.createElement("a");
      link.href = url;
      link.download = "payments.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setWriting(false);
    }
  };

  const list = chips(view.filter, customer);
  const each = result?.seen.layout.each ?? 1;
  const slot = document.getElementById(HEADER_SLOT);
  return (
    <div className="frame">
      {slot && createPortal(<AskBox view={view} />, slot)}

      <div className="flex min-w-0 flex-col">
        <div className="px-(--gutter) pt-5 pb-2.5">
          <h1 aria-live="polite">
            {story ??
              (summary
                ? headline(shownFilter, summary, customer)
                : "1,000,000 payments, one grain for each.")}
          </h1>
          <p className="mt-1 text-[1.0625rem] text-soft">
            {failed
              ? "Something went wrong. Please load the page again."
              : (reason ??
                (summary
                  ? details(shownFilter, summary)
                  : "They are on their way."))}
          </p>
          {list.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2 pb-1">
              {list.map(({ label, without }) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => setFilter(without)}
                    aria-label={`Take away: ${label}`}
                    className="flex h-8 items-center gap-2 rounded border border-line bg-deep pt-0.5 pr-2.5 pl-3 text-[0.9375rem] hover:border-soft"
                  >
                    {label}
                    <svg
                      viewBox="0 0 10 10"
                      className="mb-0.5 size-2.5"
                      aria-hidden
                    >
                      <path
                        d="M1 1 9 9M9 1 1 9"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                    </svg>
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => setView({ filter: FIRST.filter })}
                  className="h-8 px-1.5 pt-0.5 text-[0.9375rem] text-link"
                >
                  Show everything
                </button>
              </li>
            </ul>
          )}
        </div>

        <div className="tabs">
          <div role="group" aria-label="Arrange by">
            {TABS.map(({ by, name }) => (
              <button
                key={by}
                type="button"
                aria-pressed={view.by === by}
                onClick={() => setView({ by })}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="text-[0.9375rem] text-soft max-sm:hidden">
            {summary &&
              (each === 1
                ? "1 grain is 1 payment"
                : `1 grain is ${each} payments`)}
          </p>
        </div>

        <Stage
          box={stage}
          data={data}
          result={result}
          density={size?.density ?? 1}
          onOpen={openHeap}
        />
      </div>

      <aside
        aria-label="Filters"
        className="frame-side border-line max-lg:order-last max-lg:border-t lg:border-l"
      >
        <Facets view={view} summary={summary} />
      </aside>

      <Strip
        view={view}
        days={result?.seen.days ?? data?.days ?? null}
        findings={data?.findings ?? []}
        active={told}
        onFinding={showFinding}
        onDrag={(now) => {
          dragging.current = now;
        }}
      />
      {data && (
        <ul className="grid gap-px bg-line md:hidden">
          {data.findings.map((finding) => (
            <li key={finding.from}>
              <button
                type="button"
                className="w-full bg-deep px-(--gutter) py-3 text-left"
                onClick={() => {
                  showFinding(finding);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <strong className="block font-semibold">
                  {short(finding)}
                </strong>
                {finding.text}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col justify-center gap-2 border-t border-line bg-deep px-(--gutter) py-5 max-lg:order-last lg:border-l lg:px-6">
        <button
          type="button"
          className="button button-main w-full"
          disabled={!summary?.count || writing}
          onClick={() => void download()}
        >
          {writing ? "Writing the file" : "Export these payments"}
        </button>
        <p className="text-center text-[0.9375rem] text-soft">
          {summary
            ? `${count(summary.count)} ${summary.count === 1 ? "line" : "lines"}, opens in Excel`
            : "Opens in Excel"}
        </p>
      </div>
    </div>
  );
}
