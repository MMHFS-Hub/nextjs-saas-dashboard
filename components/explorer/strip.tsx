"use client";

import { useMemo, useRef, useState } from "react";
import { DAY, DAYS, dayName, MONTH_STARTS, MONTHS } from "@/lib/data/calendar";
import type { Days } from "@/lib/engine/filter";
import type { Finding } from "@/lib/engine/why";
import { setFilter, type View } from "@/lib/view/state";

const HIGH = 100;

/** Payments on each day, a little smoothed, as one shape. */
function shape(days: Days) {
  const values = Array.from(days.count, (_, i) => {
    let sum = 0;
    let weight = 0;
    for (let k = -3; k <= 3; k++) {
      const value = days.count[i + k];
      if (value === undefined) continue;
      sum += value;
      weight++;
    }
    return sum / weight;
  });
  const most = Math.max(1, ...values);
  const line = values
    .map((value, i) => `${i} ${(HIGH - (value / most) * 92).toFixed(1)}`)
    .join("L");
  return `M0 ${HIGH}L${line}L${DAYS - 1} ${HIGH}Z`;
}

type Drag = {
  part: "from" | "to" | "both" | "new";
  at: number;
  from: number;
  to: number;
};

/** All of the time, with the part that is on the screen. */
export function Strip({
  view,
  days,
  findings,
  active,
  onFinding,
  onDrag,
}: {
  view: View;
  days: Days | null;
  findings: Finding[];
  active: Finding | null;
  onFinding: (finding: Finding) => void;
  onDrag: (dragging: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [holding, setHolding] = useState(false);
  const path = useMemo(() => (days ? shape(days) : ""), [days]);
  const from = view.filter.from / DAY;
  const to = view.filter.to / DAY;
  const whole = from <= 0 && to >= DAYS;

  const dayAt = (clientX: number) => {
    const { left, width } = box.current!.getBoundingClientRect();
    return Math.round(
      Math.min(1, Math.max(0, (clientX - left) / width)) * DAYS,
    );
  };
  const set = (a: number, b: number, step: boolean) => {
    const low = Math.max(0, Math.min(a, b));
    const high = Math.min(DAYS, Math.max(a, b, low + 1));
    setFilter({ from: low * DAY, to: high * DAY }, step);
  };

  const start = (part: Drag["part"], event: React.PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    drag.current = { part, at: dayAt(event.clientX), from, to };
    box.current!.setPointerCapture(event.pointerId);
    setHolding(true);
    onDrag(true);
  };
  const move = (event: React.PointerEvent) => {
    const now = drag.current;
    if (!now) return;
    const day = dayAt(event.clientX);
    const by = day - now.at;
    if (now.part === "from") set(Math.min(day, now.to - 1), now.to, false);
    else if (now.part === "to")
      set(now.from, Math.max(day, now.from + 1), false);
    else if (now.part === "new") {
      if (Math.abs(by) > 1) set(now.at, day, false);
    } else {
      const long = now.to - now.from;
      const first = Math.min(DAYS - long, Math.max(0, now.from + by));
      set(first, first + long, false);
    }
  };
  const end = () => {
    if (!drag.current) return;
    drag.current = null;
    setHolding(false);
    onDrag(false);
  };

  const key = (part: "from" | "to", event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -7, ArrowRight: 7, PageDown: -30, PageUp: 30 }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    if (part === "from") set(Math.min(from + step, to - 1), to, true);
    else set(from, Math.max(to + step, from + 1), true);
  };

  const left = `${(from / DAYS) * 100}%`;
  const right = `${(1 - to / DAYS) * 100}%`;
  return (
    <div className="border-line bg-deep pt-3 pr-(--gutter) pb-3 pl-[calc(var(--gutter)+var(--axis))] lg:border-t">
      <div className="relative mb-1 h-12 max-md:hidden">
        {findings.length > 0 && (
          <p className="absolute bottom-0 left-0 text-[0.9375rem] text-soft">
            Unusual days
          </p>
        )}
        {findings.map((finding, i) => {
          const at = (finding.from + finding.to) / 2 / DAY / DAYS;
          return (
            <button
              key={finding.from}
              type="button"
              aria-pressed={active === finding}
              onClick={() => onFinding(finding)}
              title={finding.text}
              className={`absolute -translate-x-1/2 text-[0.9375rem] whitespace-nowrap after:absolute after:top-full after:left-1/2 after:w-px after:bg-soft hover:text-chana aria-pressed:text-chana aria-pressed:after:bg-chana ${i % 2 ? "bottom-6 after:h-8" : "bottom-0 after:h-2"}`}
              style={{ left: `${at * 100}%` }}
            >
              {short(finding)}
            </button>
          );
        })}
      </div>
      <div
        ref={box}
        className="relative h-14 cursor-crosshair touch-none select-none"
        onPointerDown={(event) => start("new", event)}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <svg
          viewBox={`0 0 ${DAYS - 1} ${HIGH}`}
          preserveAspectRatio="none"
          className="size-full"
          aria-hidden
        >
          <path
            d={path}
            fill="#4d588f"
            className="transition-[d] duration-500"
          />
        </svg>
        <div
          className={`absolute inset-y-0 overflow-hidden ${whole ? "" : "cursor-grab active:cursor-grabbing"}`}
          style={{ left, right }}
          onPointerDown={(event) => {
            if (!whole) start("both", event);
          }}
        >
          <svg
            viewBox={`${from} 0 ${Math.max(1, to - from)} ${HIGH}`}
            preserveAspectRatio="none"
            className="size-full"
            aria-hidden
          >
            <path d={path} fill="#f0e6cc" />
          </svg>
        </div>
        {(["from", "to"] as const).map((part) => (
          <div
            key={part}
            role="slider"
            tabIndex={0}
            aria-label={part === "from" ? "First day" : "Last day"}
            aria-valuemin={0}
            aria-valuemax={DAYS}
            aria-valuenow={part === "from" ? from : to}
            aria-valuetext={dayName(
              part === "from" ? view.filter.from : view.filter.to - 1,
            )}
            className="brush-handle"
            data-holding={holding}
            style={{ left: `${((part === "from" ? from : to) / DAYS) * 100}%` }}
            onPointerDown={(event) => start(part, event)}
            onKeyDown={(event) => key(part, event)}
          />
        ))}
      </div>
      <div className="relative mt-1.5 h-5 text-[0.875rem] text-soft">
        {MONTH_STARTS.slice(0, 24).map(
          (minute, i) =>
            i % 3 === 0 && (
              <span
                key={minute}
                className={`absolute ${i % 6 ? "max-lg:hidden" : ""} ${i % 12 ? "max-sm:hidden" : ""}`}
                style={{ left: `${(minute / DAY / DAYS) * 100}%` }}
              >
                {i % 12 ? MONTHS[i % 12].slice(0, 3) : 2025 + i / 12}
              </span>
            ),
        )}
      </div>
    </div>
  );
}

/** Two or three words for a flag on the strip. */
export function short({ kind, count, usual }: Finding) {
  const times = count / Math.max(1, usual);
  const what = {
    failed: "Failures",
    refunded: "Refunds",
    more: "Payments",
    fewer: "Payments",
  }[kind];
  if (kind === "fewer" || times < 2) {
    const change = Math.round((count / Math.max(1, usual) - 1) * 100);
    return `${what} ${change > 0 ? "+" : ""}${change}%`;
  }
  return `${what} ×${Math.round(times)}`;
}
