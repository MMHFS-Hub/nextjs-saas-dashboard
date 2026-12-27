import { describe, expect, it } from "vitest";
import { DAY } from "@/lib/data/calendar";
import { FAILED } from "@/lib/data/lists";
import { EVERYTHING, select, type Filter } from "@/lib/engine/filter";
import {
  arrange,
  ARRANGEMENTS,
  GONE,
  grainFor,
  niceStep,
  PARTS,
  paymentAt,
} from "@/lib/engine/layout";
import { customers, payments } from "./data";

const area = { x: 168, y: 32, width: 2160, height: 760 };
const picture = (
  by: (typeof ARRANGEMENTS)[number],
  change: Partial<Filter>,
) => {
  const filter = { ...EVERYTHING, ...change };
  const { rows } = select(payments, filter);
  const made = arrange({
    payments,
    customers,
    rows,
    filter,
    by,
    colour: "plan",
    area,
    density: 2,
  });
  return { rows, ...made };
};

describe.each(ARRANGEMENTS)("arranged by %s", (by) => {
  const { rows, layout } = picture(by, {});

  it("puts every payment into one heap", () => {
    const sum = layout.heaps.reduce((all, { count }) => all + count, 0);
    expect(sum).toBe(rows.length);
  });

  it("keeps every grain inside the picture", () => {
    let outside = 0;
    for (const row of rows) {
      const x = layout.places[row * 2] / PARTS;
      const y = layout.places[row * 2 + 1] / PARTS;
      if (x < area.x - 1 || x > area.x + area.width + 1) outside++;
      else if (y < area.y - 1 || y > area.y + area.height + 1) outside++;
    }
    expect(outside).toBe(0);
  });

  it("finds a payment again where it was put", () => {
    // Few payments, so that each has a grain of its own.
    const small = picture(by, {
      from: 500 * DAY,
      to: 520 * DAY,
      status: [FAILED],
    });
    expect(small.layout.each).toBe(1);
    let wrong = 0;
    for (const row of small.rows) {
      const x = small.layout.places[row * 2] / PARTS;
      const y = small.layout.places[row * 2 + 1] / PARTS;
      if (paymentAt(small.found, x, y) !== row) wrong++;
    }
    expect(wrong).toBe(0);
  });
});

it("hides the payments that do not fit", () => {
  const { rows, layout } = picture("when", { plan: [3] });
  const shown = new Set(rows);
  let wrong = 0;
  for (let i = 0; i < payments.count; i++) {
    if (shown.has(i) === (layout.places[i * 2] === GONE)) wrong++;
  }
  expect(wrong).toBe(0);
});

it("never lets two countries lie on each other", () => {
  const { layout } = picture("where", {});
  const discs = layout.heaps
    .filter(({ count }) => count)
    .map(({ x, y, width }) => ({
      x: x + width / 2,
      y: y + width / 2,
      r: width / 2,
    }));
  for (const [i, a] of discs.entries()) {
    for (const b of discs.slice(i + 1)) {
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 1);
    }
  }
});

it("takes the largest grain that still fits", () => {
  const { step, across, each } = grainFor(1000, 100, 100, 50);
  expect(each).toBe(1);
  expect(Math.ceil(1000 / across) * step).toBeLessThanOrEqual(100);
  const next = Math.floor(100 / (step + 1));
  expect(Math.ceil(1000 / next) * (step + 1)).toBeGreaterThan(100);
});

it.each([
  [19_000, 4, 5000],
  [87, 4, 50],
  [7, 4, 2],
])("marks %i in %i steps that are easy to read", (most, lines, step) => {
  expect(niceStep(most, lines)).toBe(step);
});
