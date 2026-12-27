import { COUNTRIES, FAILED, PLANS, REFUNDED, REGION_OF } from "../data/lists";
import {
  DAY,
  dateOf,
  dayName,
  FIRST_WEEKDAY,
  MONTH_OF_DAY,
  MONTH_STARTS,
  MONTHS,
  rangeName,
  WEEKDAYS,
} from "../data/calendar";
import type { Customers, Payments } from "../data/make";
import type { Filter } from "./filter";

/**
 * Where every payment lies. Each one is a grain, and the grains themselves make
 * up the picture: columns, a map, a week. All lengths are device pixels.
 */
export const ARRANGEMENTS = [
  "when",
  "where",
  "amount",
  "hour",
  "plan",
  "loyalty",
] as const;
export type Arrangement = (typeof ARRANGEMENTS)[number];

export const COLOURS = ["plan", "status", "method", "region"] as const;
export type Colour = (typeof COLOURS)[number];

/** Places are kept in eighths of a pixel. This one means "not in the picture". */
export const GONE = 65535;
export const PARTS = 8;
/** From this size on, in device pixels, grains are round. Smaller ones are sand. */
export const ROUNDED = 3.5;

export type Area = { x: number; y: number; width: number; height: number };

export type Label = {
  x: number;
  y: number;
  text: string;
  /** A number that goes with the text. */
  more?: string;
  /** "axis" stands at the edge of the page, in line with all other text. */
  side: "start" | "middle" | "axis";
  /** Draws a thin line across the picture at this height. */
  line?: boolean;
  /** Written on top of the grains. */
  over?: boolean;
};

/** A heap of grains that belong together. */
export type Heap = {
  /** What it is, in words, such as "14 to 20 October 2026". */
  name: string;
  /** What to look at after a click. */
  into?: Partial<Filter>;
  count: number;
  cents: number;
  failed: number;
  refunded: number;
  /** The space in which the grains lie, for the pointer. */
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Layout = {
  places: Uint16Array;
  /** The side of a grain, and the step from one to the next. */
  size: number;
  /** Grains too small to be round lie side by side without a gap. */
  sand: boolean;
  /** How many payments one grain stands for, on small screens. */
  each: number;
  labels: Label[];
  heaps: Heap[];
  kind: "columns" | "discs";
};

type Shape = {
  kind: "columns" | "discs";
  /** Grains in one row of a heap. */
  across: number;
  step: number;
  /** From one row up to the next. Sand may be stretched, so that it fills the space. */
  rise: number;
  each: number;
  /** Rows in heap order, and where each heap starts. */
  order: Uint32Array;
  starts: Uint32Array;
  heaps: Heap[];
  centres?: [number, number][];
};

/** What the pointer needs to find a payment again. */
export type Found = Shape;

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** 1, 2 or 5 with zeros: steps that are easy to read. */
export function niceStep(most: number, lines: number) {
  const rough = most / lines;
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

/** How many payments a grain may stand for: numbers that are easy to read. */
const ROUND = [
  1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 200, 500, 1000,
];

/** The largest grain with which the fullest heap still fits. */
export function grainFor(
  most: number,
  width: number,
  height: number,
  largest: number,
) {
  for (const each of ROUND) {
    const grains = Math.ceil(most / each);
    for (let step = Math.max(1, Math.floor(largest)); step >= 1; step--) {
      const across = Math.floor(width / step);
      if (across < 1) continue;
      if (Math.ceil(grains / across) * step <= height) {
        return { step, across, each };
      }
    }
  }
  return { step: 1, across: Math.max(1, Math.floor(width)), each: 5000 };
}

type Options = {
  payments: Payments;
  customers: Customers;
  rows: Uint32Array;
  filter: Filter;
  by: Arrangement;
  colour: Colour;
  area: Area;
  /** Device pixels for one CSS pixel. */
  density: number;
};

export function arrange(options: Options): { layout: Layout; found: Found } {
  const { payments: p, rows, by, colour, area, density } = options;
  const plan = PLANNERS[by](options);
  const { bins, binOf } = plan;
  const count = rows.length;

  // Count, then put every payment into its heap, sorted by colour.
  const kinds = 5;
  const kindOf = kindReader(p, colour);
  const keys = new Uint16Array(count);
  const starts = new Uint32Array(bins * kinds + 1);
  const heaps = plan.heaps.map((heap) => ({
    ...heap,
    count: 0,
    cents: 0,
    failed: 0,
    refunded: 0,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  }));
  const cents = new Float64Array(bins);
  const failed = new Uint32Array(bins);
  const refunded = new Uint32Array(bins);
  for (let k = 0; k < count; k++) {
    const i = rows[k];
    const bin = binOf(i);
    const key = bin * kinds + kindOf(i);
    keys[k] = key;
    starts[key + 1]++;
    const status = p.status[i];
    if (status === FAILED) failed[bin]++;
    else if (status === REFUNDED) refunded[bin]++;
    else cents[bin] += p.cents[i];
  }
  for (let key = 0; key < bins * kinds; key++) starts[key + 1] += starts[key];
  const heapStarts = Uint32Array.from(
    { length: bins + 1 },
    (_, bin) => starts[bin * kinds],
  );
  const next = starts.slice();
  const order = new Uint32Array(count);
  for (let k = 0; k < count; k++) order[next[keys[k]]++] = rows[k];

  let most = 0;
  heaps.forEach((heap, bin) => {
    heap.count = heapStarts[bin + 1] - heapStarts[bin];
    heap.cents = cents[bin];
    heap.failed = failed[bin];
    heap.refunded = refunded[bin];
    most = Math.max(most, heap.count);
  });

  const places = new Uint16Array(p.time.length * 2).fill(GONE);
  const base = { order, starts: heapStarts, heaps };
  const shape =
    by === "where"
      ? discs(places, base, area, density)
      : columns(places, base, density, plan, most);
  return {
    layout: {
      places,
      // Rows of sand can be a fraction of a pixel apart. Rounded up, no line stays empty.
      size:
        shape.step < ROUNDED
          ? Math.ceil(Math.max(shape.step, shape.rise))
          : shape.step,
      sand: shape.step < ROUNDED,
      each: shape.each,
      kind: shape.kind,
      heaps,
      labels: plan.labels(shape, heaps, most),
    },
    found: shape,
  };
}

/** Fills heaps row by row from the ground up. */
function columns(
  places: Uint16Array,
  base: Pick<Shape, "order" | "starts" | "heaps">,
  density: number,
  plan: Plan,
  most: number,
): Shape {
  const { order, starts, heaps } = base;
  const { width, height, gap } = plan.cell;
  const wide = Math.max(1, Math.floor(width - gap));
  const high = Math.max(1, Math.floor(height - plan.cell.above));
  const { step, across, each } = grainFor(most, wide, high, 22 * density);
  const rows = Math.max(1, Math.ceil(most / each / across));
  const rise =
    step < ROUNDED ? Math.max(step, Math.min(step * 2, high / rows)) : step;
  // What is left over goes to both sides, so that columns stay in the middle.
  const rest = Math.floor((width - across * step) / 2);

  heaps.forEach((heap, bin) => {
    const [cx, cy] = plan.corner(bin);
    const left = Math.round(cx) + rest;
    const ground = Math.round(cy);
    const from = starts[bin];
    const grains = Math.ceil(heap.count / each);
    heap.x = left;
    heap.width = across * step;
    heap.height = Math.ceil(grains / across) * rise;
    heap.y = ground - heap.height;
    for (let k = 0; k < heap.count; k++) {
      const at = Math.floor(k / each);
      const row = Math.floor(at / across);
      const i = order[from + k] * 2;
      places[i] = (left + (at - row * across + 0.5) * step) * PARTS;
      places[i + 1] = (ground - (row + 0.5) * rise) * PARTS;
    }
  });
  return { kind: "columns", across, step, rise, each, ...base };
}

/** The turn from one seed to the next in a sunflower. */
const SUNFLOWER = Math.PI * (3 - Math.sqrt(5));

/** One round heap for every country, near its place on the map. */
function discs(
  places: Uint16Array,
  base: Pick<Shape, "order" | "starts" | "heaps">,
  area: Area,
  density: number,
): Shape {
  const { order, starts, heaps } = base;
  const total = heaps.reduce((sum, { count }) => sum + count, 0);
  const space = area.width * area.height;
  // Together the heaps cover about a third of the map.
  let step = Math.min(
    30 * density,
    Math.sqrt((space * 0.34) / Math.max(total, 1)),
  );
  const each = ROUND.find((many) => step * Math.sqrt(many) >= 1) ?? 1000;
  step *= Math.sqrt(each);
  const spread = step * 0.564;
  const radii = heaps.map(({ count }) =>
    count ? spread * Math.sqrt(Math.ceil(count / each)) + step * 0.5 : 0,
  );
  const centres = relax(radii, area, density);
  middle(centres, radii, area);

  heaps.forEach((heap, bin) => {
    const [cx, cy] = centres[bin];
    const from = starts[bin];
    heap.x = cx - radii[bin];
    heap.y = cy - radii[bin];
    heap.width = heap.height = radii[bin] * 2;
    for (let k = 0; k < heap.count; k++) {
      const at = Math.floor(k / each);
      const r = spread * Math.sqrt(at + 0.5);
      const a = at * SUNFLOWER;
      const i = order[from + k] * 2;
      places[i] = Math.max(0, (cx + r * Math.cos(a)) * PARTS);
      places[i + 1] = Math.max(0, (cy + r * Math.sin(a)) * PARTS);
    }
  });
  return { kind: "discs", across: 0, step, rise: step, each, ...base, centres };
}

/** With only a few countries, a map says nothing. They stand in a row in the middle. */
function middle(centres: [number, number][], radii: number[], area: Area) {
  const shown = radii.flatMap((r, i) => (r ? [i] : []));
  if (!shown.length || shown.length > 4) return;
  shown.sort((a, b) => centres[a][0] - centres[b][0]);
  const wide = shown.reduce((sum, i) => sum + radii[i] * 2, 0);
  const gap = Math.min(area.width * 0.08, (area.width - wide) / shown.length);
  let x = area.x + (area.width - wide - gap * (shown.length - 1)) / 2;
  for (const i of shown) {
    centres[i] = [x + radii[i], area.y + area.height * 0.48];
    x += radii[i] * 2 + gap;
  }
}

/** Pushes the countries apart until none lies on another. */
function relax(radii: number[], area: Area, density: number) {
  const gap = 5 * density;
  const home = COUNTRIES.map(({ at: [lat, lon] }) => {
    // Bends the map a little, so that the far north does not take all the space.
    const y = Math.asin(Math.sin((lat * Math.PI) / 180) * 0.92);
    return [
      area.x + ((lon + 124) / 306) * area.width,
      area.y + (0.5 - (y - 0.33) / 1.62) * area.height,
    ];
  });
  const at = home.map(([x, y]) => [x, y] as [number, number]);
  for (let round = 0; round < 420; round++) {
    const pull = 0.03 * (1 - round / 420);
    for (let i = 0; i < at.length; i++) {
      if (!radii[i]) continue;
      at[i][0] += (home[i][0] - at[i][0]) * pull;
      at[i][1] += (home[i][1] - at[i][1]) * pull;
      for (let j = i + 1; j < at.length; j++) {
        if (!radii[j]) continue;
        const dx = at[j][0] - at[i][0];
        const dy = at[j][1] - at[i][1];
        const far = Math.hypot(dx, dy) || 0.01;
        const over = radii[i] + radii[j] + gap - far;
        if (over <= 0) continue;
        // The smaller one gives way.
        const share = radii[j] ** 2 / (radii[i] ** 2 + radii[j] ** 2);
        const push = over * 0.62;
        at[i][0] -= (dx / far) * push * share;
        at[i][1] -= (dy / far) * push * share;
        at[j][0] += (dx / far) * push * (1 - share);
        at[j][1] += (dy / far) * push * (1 - share);
      }
      const r = radii[i];
      at[i][0] = Math.min(
        area.x + area.width - r,
        Math.max(area.x + r, at[i][0]),
      );
      at[i][1] = Math.min(
        area.y + area.height - r,
        Math.max(area.y + r, at[i][1]),
      );
    }
  }
  return at;
}

function kindReader(p: Payments, colour: Colour): (row: number) => number {
  if (colour === "plan") return (i) => p.plan[i];
  if (colour === "status") return (i) => p.status[i];
  if (colour === "method") return (i) => p.method[i];
  return (i) => REGION_OF[p.country[i]];
}

type Plan = {
  bins: number;
  binOf: (row: number) => number;
  heaps: { name: string; into?: Partial<Filter> }[];
  /** The space for one heap, the gap beside it and the room above it. */
  cell: { width: number; height: number; gap: number; above: number };
  /** The left end of the ground of a heap. */
  corner: (bin: number) => [number, number];
  labels: (shape: Shape, heaps: Heap[], most: number) => Label[];
};

/** Lines and numbers beside columns that all stand on one ground. */
function scale(
  area: Area,
  shape: Shape,
  most: number,
  ground: number,
): Label[] {
  const perPixel = (shape.across * shape.each) / shape.rise;
  if (most < 4) return [];
  const step = Math.max(1, niceStep(most, 4));
  const list: Label[] = [];
  for (let value = step; value <= most * 1.02; value += step) {
    const y = ground - value / perPixel;
    if (y < area.y) break;
    list.push({
      x: area.x,
      y,
      text: compact.format(value),
      side: "axis",
      line: true,
    });
  }
  return list;
}

type Box = [x0: number, y0: number, x1: number, y1: number];

/** How wide a name gets, in CSS pixels. The worker has no letters to measure. */
export function nameWidth(name: string) {
  let width = 0;
  for (const letter of name) {
    if ("iIl ".includes(letter)) width += 3.8;
    else if ("frt".includes(letter)) width += 5.3;
    else if ("mw".includes(letter)) width += 11;
    else width += letter < "a" ? 9.1 : 7.4;
  }
  return width;
}

/** Writes a name into a heap, or beside it where there is room, or not at all. */
function countryNames(
  heaps: Heap[],
  density: number,
  area: Area,
  step: number,
): Label[] {
  const list: Label[] = [];
  const taken: Box[] = [];
  const free = ([x0, y0, x1, y1]: Box, own: Heap) =>
    x0 >= 0 &&
    y0 >= area.y - 6 * density &&
    x1 <= area.x + area.width + 20 * density &&
    y1 <= area.y + area.height + 12 * density &&
    taken.every((b) => x1 < b[0] || x0 > b[2] || y1 < b[1] || y0 > b[3]) &&
    heaps.every((heap) => {
      if (heap === own || !heap.count) return true;
      const r = heap.width / 2;
      const [cx, cy] = [heap.x + r, heap.y + r];
      const dx = cx - Math.max(x0, Math.min(cx, x1));
      const dy = cy - Math.max(y0, Math.min(cy, y1));
      return dx * dx + dy * dy > r * r;
    });

  for (const heap of [...heaps].sort((a, b) => b.count - a.count)) {
    if (!heap.count) break;
    const r = heap.width / 2;
    const [cx, cy] = [heap.x + r, heap.y + r];
    const half = (nameWidth(heap.name) / 2) * density;
    // The name stands a little above the middle, where the heap is narrower.
    const room = Math.sqrt(Math.max(0, r * r - (11 * density) ** 2));
    // Large grains leave gaps, in which a name could not be read.
    if (step < 7 * density && room > half && r > 24 * density) {
      list.push({
        x: cx,
        y: cy,
        text: heap.name,
        more: compact.format(heap.count),
        side: "middle",
        over: true,
      });
      continue;
    }
    const high = 15 * density;
    const near = 5 * density;
    const places: [Box, Omit<Label, "text">][] = [
      [
        [cx - half, cy + r + near, cx + half, cy + r + near + high],
        { x: cx, y: cy + r + near, side: "middle" },
      ],
      [
        [cx - half, cy - r - near - high, cx + half, cy - r - near],
        { x: cx, y: cy - r - near - high, side: "middle" },
      ],
      [
        [cx + r + near, cy - high / 2, cx + r + near + half * 2, cy + high / 2],
        { x: cx + r + near, y: cy - high / 2, side: "start" },
      ],
    ];
    const place = places.find(([box]) => free(box, heap));
    if (!place) continue;
    taken.push(place[0]);
    list.push({
      ...place[1],
      text: heap.name,
      more: step < 7 * density ? undefined : compact.format(heap.count),
    });
  }
  return list;
}

const HOUR = 60;

const PLANNERS: Record<Arrangement, (options: Options) => Plan> = {
  when({ payments: p, filter, area, density }) {
    const { from, to } = filter;
    const long = to - from;
    const unit = long <= 3 * DAY ? HOUR : long <= 130 * DAY ? DAY : 7 * DAY;
    // Weeks start on Monday, also when the range does not.
    const first =
      unit === 7 * DAY
        ? Math.floor((from + FIRST_WEEKDAY * DAY) / unit) * unit -
          FIRST_WEEKDAY * DAY
        : Math.floor(from / unit) * unit;
    const bins = Math.max(1, Math.ceil((to - first) / unit));
    const width = area.width / bins;
    const ground = area.y + area.height;

    return {
      bins,
      binOf: (i) => Math.floor((p.time[i] - first) / unit),
      heaps: Array.from({ length: bins }, (_, bin) => {
        const a = Math.max(from, first + bin * unit);
        const b = Math.min(to, first + (bin + 1) * unit);
        const name =
          unit === HOUR
            ? `${dayName(a)}, ${String(dateOf(a).getUTCHours()).padStart(2, "0")}:00`
            : rangeName(a, b);
        return { name, into: unit === HOUR ? undefined : { from: a, to: b } };
      }),
      cell: {
        width,
        height: area.height,
        gap: Math.max(2, Math.min(3 * density, width * 0.12)),
        above: 0,
      },
      corner: (bin) => [area.x + bin * width, ground],
      labels: (shape, _, most) => {
        const list = scale(area, shape, most, ground);
        const y = ground + 9 * density;
        const put = (x: number, text: string, side: Label["side"] = "start") =>
          list.push({ x, y, text, side });
        // Names stand under the left edge of the column in which their time begins.
        const edge = (minute: number) =>
          area.x + Math.max(0, Math.floor((minute - first) / unit)) * width;

        if (unit === HOUR) {
          for (
            let minute = Math.ceil(from / (6 * HOUR)) * 6 * HOUR;
            minute < to;
            minute += 6 * HOUR
          ) {
            const hour = (minute % DAY) / HOUR;
            put(edge(minute), hour ? `${hour}:00` : dayName(minute, false));
          }
          return list;
        }
        if (long <= 45 * DAY) {
          const start = Math.ceil(from / DAY);
          const every = Math.max(1, Math.round((52 * density) / width));
          let month = -1;
          for (let day = start; day * DAY < to; day += every) {
            const date = dateOf(day * DAY);
            const named = date.getUTCMonth() !== month;
            month = date.getUTCMonth();
            put(
              edge(day * DAY),
              named
                ? `${date.getUTCDate()} ${MONTHS[month].slice(0, 3)}`
                : String(date.getUTCDate()),
            );
          }
          return list;
        }
        const months = MONTH_STARTS.slice(0, 24)
          .map((minute, i) => ({ minute, i }))
          .filter(({ minute }) => minute >= from - DAY && minute < to);
        const room = area.width / months.length / density;
        const every = room > 34 ? 1 : room > 17 ? 2 : 3;
        for (const { minute, i } of months) {
          if ((i % 12) % every) continue;
          put(
            edge(minute),
            i % 12 ? MONTHS[i % 12].slice(0, 3) : String(2025 + i / 12),
          );
        }
        return list;
      },
    };
  },

  where({ payments: p, area, density }) {
    return {
      bins: COUNTRIES.length,
      binOf: (i) => p.country[i],
      heaps: COUNTRIES.map(({ name }, i) => ({ name, into: { country: [i] } })),
      cell: { width: 1, height: 1, gap: 0, above: 0 },
      corner: () => [0, 0],
      labels: ({ step }, heaps) => countryNames(heaps, density, area, step),
    };
  },

  amount({ payments: p, rows, area, density }) {
    // Every column is a few percent wider than the one before.
    let low = Infinity;
    let high = 0;
    for (let k = 0; k < rows.length; k++) {
      const cents = p.cents[rows[k]];
      if (cents < low) low = cents;
      if (cents > high) high = cents;
    }
    if (!rows.length) [low, high] = [1_00, 1000_00];
    const a = Math.log10(low) - 0.02;
    const b = Math.max(Math.log10(high) + 0.02, a + 0.5);
    const bins = Math.max(
      24,
      Math.min(110, Math.round(area.width / density / 9)),
    );
    const per = bins / (b - a);
    const edge = (bin: number) => 10 ** (a + bin / per);
    const width = area.width / bins;
    const ground = area.y + area.height;

    return {
      bins,
      binOf: (i) =>
        Math.min(bins - 1, Math.floor((Math.log10(p.cents[i]) - a) * per)),
      heaps: Array.from({ length: bins }, (_, bin) => {
        const least = Math.ceil(edge(bin));
        const most = Math.ceil(edge(bin + 1)) - 1;
        return {
          name: `${money(least)} to ${money(most)}`,
          into: { least, most },
        };
      }),
      cell: {
        width,
        height: area.height,
        gap: Math.max(2, Math.min(3 * density, width * 0.12)),
        above: 0,
      },
      corner: (bin) => [area.x + bin * width, ground],
      labels: (shape, _, most) => {
        const list = scale(area, shape, most, ground);
        const steps = b - a > 1.6 ? [1] : [1, 2, 5];
        for (let power = 2; power <= 7; power++) {
          for (const step of steps) {
            const cents = step * 10 ** power;
            const x = area.x + (Math.log10(cents) - a) * per * width;
            if (x < area.x || x > area.x + area.width) continue;
            list.push({
              x,
              y: ground + 9 * density,
              text: `$${compact.format(cents / 100)}`,
              side: "middle",
            });
          }
        }
        return list;
      },
    };
  },

  hour({ payments: p, area, density }) {
    const width = area.width / 24;
    const height = area.height / 7;
    return {
      bins: 168,
      binOf: (i) => Math.floor((p.time[i] + FIRST_WEEKDAY * DAY) / HOUR) % 168,
      heaps: Array.from({ length: 168 }, (_, bin) => {
        const day = Math.floor(bin / 24);
        const hour = bin % 24;
        return {
          name: `${WEEKDAYS[day]}, ${hour}:00 to ${hour + 1}:00 UTC`,
          into: { weekday: [day], hour: [hour] },
        };
      }),
      cell: { width, height, gap: 3 * density, above: 5 * density },
      corner: (bin) => [
        area.x + (bin % 24) * width,
        area.y + (Math.floor(bin / 24) + 1) * height,
      ],
      labels: () => [
        ...WEEKDAYS.map((day, i) => ({
          x: area.x,
          y: area.y + (i + 1) * height - 7 * density,
          text: day.slice(0, 3),
          side: "axis" as const,
        })),
        ...[0, 6, 12, 18].map((hour) => ({
          x: area.x + hour * width,
          y: area.y + area.height + 9 * density,
          text: hour ? `${hour}:00` : "0:00 UTC",
          side: "start" as const,
        })),
      ],
    };
  },

  plan({ payments: p, area, density }) {
    const width = area.width / PLANS.length;
    const ground = area.y + area.height;
    return {
      bins: PLANS.length,
      binOf: (i) => p.plan[i],
      heaps: PLANS.map((name, i) => ({ name, into: { plan: [i] } })),
      cell: { width, height: area.height, gap: width * 0.16, above: 0 },
      corner: (bin) => [area.x + bin * width, ground],
      labels: (shape, heaps, most) => [
        ...scale(area, shape, most, ground),
        ...heaps.map((heap) => ({
          x: heap.x,
          y: ground + 9 * density,
          text: heap.name,
          more: compact.format(heap.count),
          side: "start" as const,
        })),
      ],
    };
  },

  loyalty({ payments: p, customers, area, density }) {
    // Rows are the quarter in which customers came, columns how long ago that was.
    const down = 9;
    const across = 8;
    const width = area.width / across;
    const height = area.height / down;
    const quarterOf = (day: number) => Math.floor(MONTH_OF_DAY[day] / 3);
    const firsts = Uint8Array.from(customers.first, (day) =>
      day < 0 ? 0 : quarterOf(day) + 1,
    );
    const quarter = (i: number) =>
      `Q${(i % 4) + 1} ${2025 + Math.floor(i / 4)}`;
    return {
      bins: down * across,
      binOf: (i) => {
        const start = firsts[p.customer[i]];
        const now = quarterOf(Math.floor(p.time[i] / DAY));
        return start * across + Math.max(0, now - Math.max(0, start - 1));
      },
      heaps: Array.from({ length: down * across }, (_, bin) => {
        const start = Math.floor(bin / across);
        const now = Math.min(7, Math.max(0, start - 1) + (bin % across));
        return {
          name: `Customers from ${start ? quarter(start - 1) : "before 2025"}, paying in ${quarter(now)}`,
        };
      }),
      cell: { width, height, gap: 4 * density, above: 4 * density },
      corner: (bin) => [
        area.x + (bin % across) * width,
        area.y + (Math.floor(bin / across) + 1) * height,
      ],
      labels: () => [
        ...Array.from({ length: down }, (_, i) => ({
          x: area.x,
          y: area.y + (i + 1) * height - 7 * density,
          text: i ? quarter(i - 1) : "Before",
          side: "axis" as const,
        })),
        ...[0, 1, 2, 3, 4, 5, 6, 7]
          .filter((i) => width > 90 * density || i % 2 === 0)
          .map((i) => ({
            x: area.x + i * width,
            y: area.y + area.height + 9 * density,
            text: i ? `${i * 3} months later` : "First quarter",
            side: "start" as const,
          })),
      ],
    };
  },
};

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  trailingZeroDisplay: "stripIfInteger",
});
const money = (cents: number) => dollars.format(cents / 100);

/** The heap under the pointer, or -1. */
export function heapAt(
  { heaps, kind }: Pick<Found, "heaps" | "kind">,
  x: number,
  y: number,
) {
  if (kind === "discs") {
    return heaps.findIndex((heap) => {
      const r = heap.width / 2;
      return r > 0 && Math.hypot(x - heap.x - r, y - heap.y - r) <= r;
    });
  }
  return heaps.findIndex(
    (heap) =>
      heap.count > 0 &&
      x >= heap.x &&
      x < heap.x + heap.width &&
      y >= heap.y &&
      y < heap.y + heap.height,
  );
}

/** Finds the payment that lies here again. Turns the way it was placed round. */
export function paymentAt(found: Found, x: number, y: number): number {
  const bin = heapAt(found, x, y);
  if (bin < 0) return -1;
  const { heaps, starts, order, across, step, rise, each, kind, centres } =
    found;
  const heap = heaps[bin];
  const last = Math.ceil(heap.count / each) - 1;
  let at = -1;
  if (kind === "columns") {
    const column = Math.floor((x - heap.x) / step);
    const row = Math.floor((heap.y + heap.height - y) / rise);
    at = row * across + column;
    if (at > last) return -1;
  } else {
    const [cx, cy] = centres![bin];
    const spread = step * 0.564;
    const middle = (Math.hypot(x - cx, y - cy) / spread) ** 2;
    const wide = 4 * Math.sqrt(middle) + 14;
    let nearest = step * step;
    const end = Math.min(last, Math.ceil(middle + wide));
    for (let k = Math.max(0, Math.floor(middle - wide)); k <= end; k++) {
      const r = spread * Math.sqrt(k + 0.5);
      const dx = cx + r * Math.cos(k * SUNFLOWER) - x;
      const dy = cy + r * Math.sin(k * SUNFLOWER) - y;
      const far = dx * dx + dy * dy;
      if (far < nearest) {
        nearest = far;
        at = k;
      }
    }
    if (at < 0) return -1;
  }
  return order[starts[bin] + at * each];
}
