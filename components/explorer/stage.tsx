"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { newest } from "@/lib/engine/client";
import {
  COLOURS,
  heapAt,
  type Area,
  type Arrangement,
  type Heap,
  type Layout,
} from "@/lib/engine/layout";
import type { Opened, Payment, Seen } from "@/lib/engine/worker";
import { COUNTRIES, METHODS, PLANS, STATUSES } from "@/lib/data/lists";
import { dateOf, dayName } from "@/lib/data/calendar";
import { Grains } from "@/lib/view/grains";
import { CLOTH, COLOUR_LIST } from "@/lib/view/colours";
import { count, exactMoney, money, percent } from "@/lib/view/words";
import type { View } from "@/lib/view/state";

export type Result = { seen: Seen; view: View; seconds: number; pour: boolean };

/** The same steps as in the style sheet. */
const small = (width: number) => width < 640;
const gutterOf = (width: number) => (small(width) ? 16 : 28);
const axisOf = (width: number) => (small(width) ? 34 : 56);

/** The room for the grains: beside the numbers, above the names. */
export function areaFor(
  by: Arrangement,
  width: number,
  height: number,
  density: number,
): Area {
  const gutter = gutterOf(width);
  const left = gutter + (by === "where" ? 0 : axisOf(width));
  const above = 16;
  const below = by === "where" ? 16 : 34;
  return {
    x: left * density,
    y: above * density,
    width: (width - left - gutter) * density,
    height: Math.max(90, height - above - below) * density,
  };
}

/**
 * The picture is finer than the page, so that a million grains find room: about
 * 20,000 of them are in the fullest week.
 */
export function densityFor(width: number, height: number) {
  const most = small(width) || navigator.hardwareConcurrency < 6 ? 2 : 3.5;
  for (let density = 2; density < most; density += 0.25) {
    const { width: wide, height: high } = areaFor(
      "when",
      width,
      height,
      density,
    );
    if ((Math.floor(wide / 105) - 2) * high > 20_600) return density;
  }
  return most;
}

const RADIUS = 78;

type Pointer = {
  x: number;
  y: number;
  heap: Heap | null;
  loupe: boolean;
  /** Of the picture, so that the note stays inside. */
  width: number;
};

/** The cloth with the grains, their names, and the loupe. */
export function Stage({
  box,
  data,
  result,
  density,
  onOpen,
}: {
  box: React.RefObject<HTMLDivElement | null>;
  data: Opened | null;
  result: Result | null;
  density: number;
  /** A click on a heap. */
  onOpen: (heap: Heap) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grains = useRef<Grains | null>(null);
  const askPick = useRef<((at: { x: number; y: number }) => void) | null>(null);
  const [plain, setPlain] = useState(false);
  const [pointer, setPointer] = useState<Pointer | null>(null);
  const [found, setFound] = useState<Payment | null>(null);
  const layout = result?.seen.layout;

  useEffect(() => {
    if (!data || !canvas.current) return;
    let made: Grains | null = null;
    try {
      made = new Grains(
        canvas.current,
        data.count,
        data.kinds,
        COLOUR_LIST,
        CLOTH,
      );
    } catch {
      // No WebGL 2 here. The heaps can still be drawn as plain shapes.
      const later = setTimeout(() => setPlain(true));
      return () => clearTimeout(later);
    }
    grains.current = made;
    return () => {
      grains.current = null;
      made?.dispose();
    };
  }, [data]);

  useEffect(() => {
    const element = canvas.current;
    if (!result || !element) return;
    const { clientWidth, clientHeight } = element;
    const wide = Math.round(clientWidth * density);
    const high = Math.round(clientHeight * density);
    const { places, size, sand } = result.seen.layout;
    if (plain) {
      drawPlain(element, wide, high, result.seen.layout);
      return;
    }
    const drawn = grains.current;
    if (!drawn) return;
    if (element.width !== wide || element.height !== high) {
      drawn.resize(wide, high);
    }
    drawn.show({
      places,
      size,
      sand,
      kind: COLOURS.indexOf(result.view.colour),
      seconds: result.seconds,
      pour: result.pour,
    });
  }, [result, density, plain]);

  useEffect(() => {
    askPick.current = newest("pick", (payment) => {
      setFound(payment);
      grains.current?.pick(payment ? payment.row : -1);
    });
  }, []);

  const move = useCallback(
    (event: React.PointerEvent) => {
      if (!layout || !canvas.current || event.pointerType === "touch") return;
      const box = canvas.current.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const at = heapAt(layout, x * density, y * density);
      const heap = at < 0 ? null : layout.heaps[at];
      // Large grains can be pointed at without a loupe.
      const small = layout.size / density < 8;
      const loupe = heap !== null && small && !plain;
      setPointer({ x, y, heap, loupe, width: box.width });
      if (heap) askPick.current?.({ x: x * density, y: y * density });
      else setFound(null);
      grains.current?.look(
        loupe
          ? {
              x: x * density,
              y: y * density,
              radius: RADIUS * density,
              zoom: Math.min(40, Math.max(2, (17 * density) / layout.size)),
            }
          : null,
      );
      if (!small) grains.current?.ask();
    },
    [density, layout, plain],
  );

  const leave = () => {
    setPointer(null);
    setFound(null);
    grains.current?.look(null);
  };

  const heap = pointer?.heap;
  return (
    <div ref={box} className="stage">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Every payment as a grain. The lists beside it hold the same numbers."
        className={`absolute inset-0 size-full ${heap?.into ? "cursor-pointer" : ""} ${pointer?.loupe ? "cursor-none" : ""}`}
        onPointerMove={move}
        onPointerLeave={leave}
        onClick={(event) => {
          if (!layout) return;
          const box = event.currentTarget.getBoundingClientRect();
          const at = heapAt(
            layout,
            (event.clientX - box.left) * density,
            (event.clientY - box.top) * density,
          );
          if (at < 0) return;
          leave();
          onOpen(layout.heaps[at]);
        }}
      />
      {layout && (
        <Labels
          layout={layout}
          density={density}
          after={result.seconds > 1 ? result.seconds * 0.62 : 0}
          under={pointer?.loupe ? pointer.heap?.name : undefined}
        />
      )}
      {pointer?.loupe && (
        <div
          className="loupe"
          style={{
            width: RADIUS * 2 + 6,
            height: RADIUS * 2 + 6,
            translate: `${pointer.x - RADIUS - 3}px ${pointer.y - RADIUS - 3}px`,
          }}
        />
      )}
      {pointer && heap && (
        <Note pointer={pointer} heap={heap} payment={found} />
      )}
      {data === null && (
        <p
          role="status"
          className="absolute inset-0 grid place-items-center text-soft"
        >
          Pouring out a million payments
        </p>
      )}
    </div>
  );
}

function Labels({
  layout,
  density,
  after,
  under,
}: {
  layout: Layout;
  density: number;
  /** Names wait until the grains are nearly there. In seconds. */
  after: number;
  /** The name of the heap under the loupe. It would only be in the way. */
  under?: string;
}) {
  return (
    <div aria-hidden style={{ "--after": `${after}s` } as React.CSSProperties}>
      {layout.labels.map((label, i) => {
        const x = label.x / density;
        const y = label.y / density;
        const axis = label.side === "axis";
        return (
          <span key={`${i} ${label.text} ${label.more}`}>
            {label.line && (
              <span
                className="stage-label right-(--gutter) h-px bg-line/60"
                style={{ left: x, top: y }}
              />
            )}
            <span
              data-over={label.over ?? false}
              hidden={label.over && label.text === under}
              className="stage-label"
              style={{
                left: axis ? "var(--gutter)" : x,
                top: y,
                transform: `translate(${label.side === "middle" ? "-50%" : "0"}, ${axis || label.over ? "-50%" : "0"})`,
                textAlign: label.side === "middle" ? "center" : "start",
              }}
            >
              {label.text}
              {label.more && (
                <span className={label.over ? "block" : "ml-1.5"}>
                  {label.more}
                </span>
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** What is under the pointer: one payment, and the heap it lies in. */
function Note({
  pointer: { x, y, loupe, width },
  heap,
  payment,
}: {
  pointer: Pointer;
  heap: Heap;
  payment: Payment | null;
}) {
  const beside = loupe ? RADIUS + 16 : 18;
  const right = x + beside + 270 < width;
  const clock = payment && dateOf(payment.time).toISOString().slice(11, 16);
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-10 w-64 rounded border border-line bg-deep px-4 pt-3 pb-2.5 text-[0.9375rem] leading-snug"
      style={{
        translate: `${right ? x + beside : x - beside - 256}px ${Math.max(8, y - 74)}px`,
      }}
    >
      {payment && (
        <p className="mb-2.5 border-b border-line pb-2.5">
          <strong className="block text-xl font-semibold">
            {exactMoney(payment.cents)}
          </strong>
          {payment.name}, {COUNTRIES[payment.country].name}
          <span className="block text-soft">
            {PLANS[payment.plan]}, {METHODS[payment.method].toLowerCase()},{" "}
            {STATUSES[payment.status].toLowerCase()}
          </span>
          <span className="block text-soft">
            {dayName(payment.time)}, {clock} UTC
          </span>
        </p>
      )}
      <p className="font-semibold">{heap.name}</p>
      <p className="text-soft">
        {count(heap.count)} {heap.count === 1 ? "payment" : "payments"}
        {heap.cents > 0 && `, ${money(heap.cents)}`}
        {heap.failed > 0 && `, ${percent(heap.failed, heap.count)} failed`}
      </p>
    </div>
  );
}

/** Without WebGL the heaps are drawn as plain shapes. */
function drawPlain(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  layout: Layout,
) {
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (!pen) return;
  pen.fillStyle = "#f0e6cc";
  for (const heap of layout.heaps) {
    if (!heap.count) continue;
    pen.beginPath();
    if (layout.kind === "discs") {
      const r = heap.width / 2;
      pen.arc(heap.x + r, heap.y + r, r, 0, Math.PI * 2);
    } else pen.rect(heap.x, heap.y, heap.width, heap.height);
    pen.fill();
  }
}
