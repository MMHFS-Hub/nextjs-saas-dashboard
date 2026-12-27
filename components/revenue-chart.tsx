"use client";

import { useState, type PointerEvent } from "react";
import { axisTicks, linePath } from "@/lib/chart";
import { money, shortMoney, signedMoney } from "@/lib/format";
import { longMonth, shortMonth } from "@/lib/months";

type Props = {
  /** The revenue of every month, in cents. The index is the month. */
  revenue: number[];
  selected: number;
  onSelect: (month: number) => void;
};

/**
 * The shapes are drawn on a square of 100 by 100 that stretches to the space
 * there is. So the chart needs no script to find its size, and is right on the
 * first paint. All text is normal HTML on top of it, and does not stretch.
 */
export function RevenueChart({ revenue, selected, onSelect }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);

  const top = Math.max(...revenue) * 1.08;
  const points = revenue.map((value, month) => ({
    x: ((month + 0.5) / revenue.length) * 100,
    y: 100 - (value / top) * 100,
  }));

  const first = points[0];
  const marker = points[selected];
  const past = linePath(points.slice(0, selected + 1));
  const later = linePath(points.slice(selected));

  function hover(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;

    const { left, width } = event.currentTarget.getBoundingClientRect();
    const month = Math.floor(((event.clientX - left) / width) * revenue.length);
    setHovered(Math.min(Math.max(0, month), revenue.length - 1));
  }

  return (
    <figure>
      <figcaption className="text-muted">
        Monthly revenue. Pick a month in the chart to see what changed.
      </figcaption>

      <div
        className="@container relative mt-6 h-52 border-b border-ink md:h-72"
        style={{ "--months": revenue.length } as React.CSSProperties}
        onPointerMove={hover}
        onPointerLeave={() => setHovered(null)}
      >
        {axisTicks(top)
          .filter((tick) => tick > 0 && tick < top)
          .map((tick) => (
            <div
              key={tick}
              className="absolute inset-x-0 border-t border-rule"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              <span className="absolute bottom-0.5 text-xs text-muted">
                {shortMoney(tick)}
              </span>
            </div>
          ))}

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 size-full fill-none"
        >
          <path
            d={`${past}L${marker.x} 100L${first.x} 100Z`}
            className="fill-gain/10"
          />
          <path
            d={later}
            className="stroke-edge stroke-2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={past}
            className="stroke-gain stroke-2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <input
          type="range"
          min={0}
          max={revenue.length - 1}
          value={selected}
          onChange={(event) => onSelect(event.target.valueAsNumber)}
          aria-label="Month"
          aria-valuetext={`${longMonth(selected)}, ${money(revenue[selected])}`}
          className="peer month-slider absolute inset-0 size-full"
        />

        <div
          className="pointer-events-none absolute bottom-0 border-l border-gain"
          style={{ left: `${marker.x}%`, height: `${100 - marker.y}%` }}
        />
        <div
          className="pointer-events-none absolute size-3.5 -translate-1/2 rounded-full border-2 border-paper bg-gain outline-offset-2 outline-gain peer-focus-visible:outline-2"
          style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
        />

        {hovered !== null && (
          <Tooltip
            x={points[hovered].x}
            month={hovered}
            revenue={revenue[hovered]}
            before={revenue[hovered - 1]}
          />
        )}
      </div>

      <ol aria-hidden="true" className="flex pt-1.5 text-xs text-muted">
        {revenue.map((_, month) => (
          <li
            key={month}
            className={`flex-1 text-center max-lg:not-nth-[3n+1]:invisible ${
              month === selected ? "font-bold text-ink" : ""
            }`}
          >
            <span className="-mx-2 block">
              {shortMonth(month)}
              {month % 12 === 0 && (
                <span className="block">{longMonth(month).slice(-4)}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

type TooltipProps = {
  x: number;
  month: number;
  revenue: number;
  before?: number;
};

function Tooltip({ x, month, revenue, before }: TooltipProps) {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-y-0 border-l border-edge"
        style={{ left: `${x}%` }}
      />
      <div
        className="pointer-events-none absolute -top-3 -translate-x-1/2 rounded bg-ink px-3 py-2 text-sm whitespace-nowrap text-paper"
        style={{ left: `clamp(5rem, ${x}%, 100% - 5rem)` }}
      >
        <p>{longMonth(month)}</p>
        <p className="font-semibold">
          {money(revenue)}
          {before !== undefined && (
            <span className="font-normal">
              {" "}
              ({signedMoney(revenue - before)})
            </span>
          )}
        </p>
      </div>
    </>
  );
}
