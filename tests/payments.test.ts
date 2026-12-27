import { expect, it } from "vitest";
import { PAYMENTS } from "@/lib/data/make";
import { DAY, DAYS, END } from "@/lib/data/calendar";
import { FAILED, METHODS, PAID, PLANS, REFUNDED } from "@/lib/data/lists";
import {
  EVERYTHING,
  hourOfWeek,
  perDay,
  select,
  type Filter,
} from "@/lib/engine/filter";
import { customers, payments as p } from "./data";

it("makes one million payments, oldest first", () => {
  expect(p.count).toBe(PAYMENTS);
  let sorted = true;
  for (let i = 1; i < p.count; i++) sorted &&= p.time[i] >= p.time[i - 1];
  expect(sorted).toBe(true);
  expect(p.time[p.count - 1]).toBeLessThan(END);
});

it("only knows customers that exist", () => {
  const most = p.customer.reduce((high, x) => Math.max(high, x), 0);
  expect(most).toBeLessThan(customers.count);
});

/** The slow and obvious way to filter, to check the quick one. */
const slow = (f: Filter) => {
  const rows: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const hour = hourOfWeek(p.time[i]);
    if (p.time[i] < f.from || p.time[i] >= f.to) continue;
    if (f.plan.length && !f.plan.includes(p.plan[i])) continue;
    if (f.status.length && !f.status.includes(p.status[i])) continue;
    if (f.method.length && !f.method.includes(p.method[i])) continue;
    if (f.country.length && !f.country.includes(p.country[i])) continue;
    if (f.weekday.length && !f.weekday.includes(Math.floor(hour / 24)))
      continue;
    if (f.hour.length && !f.hour.includes(hour % 24)) continue;
    if (f.least !== null && p.cents[i] < f.least) continue;
    if (f.most !== null && p.cents[i] > f.most) continue;
    if (f.customer !== null && p.customer[i] !== f.customer) continue;
    rows.push(i);
  }
  return rows;
};

it.each<[string, Partial<Filter>]>([
  ["everything", {}],
  ["a week", { from: 300 * DAY, to: 307 * DAY }],
  ["failed bank transfers", { status: [FAILED], method: [1] }],
  ["two plans on weekends", { plan: [1, 3], weekday: [5, 6] }],
  ["nights in one country", { country: [0], hour: [22, 23, 0, 1] }],
  ["an amount", { least: 50_00, most: 99_99 }],
  ["one customer", { customer: 17 }],
])("finds the same payments as a slow search: %s", (_, change) => {
  const filter = { ...EVERYTHING, ...change };
  const { rows, summary } = select(p, filter);
  const expected = slow(filter);

  expect(rows.length).toBe(expected.length);
  expect(rows.every((row, k) => row === expected[k])).toBe(true);
  expect(summary.count).toBe(expected.length);
  expect(summary.counts.reduce((a, b) => a + b)).toBe(expected.length);
  expect(summary.customers).toBe(
    new Set(expected.map((row) => p.customer[row])).size,
  );
});

it("counts each list as if nothing were chosen in it", () => {
  const { summary } = select(p, { ...EVERYTHING, plan: [0], method: [1] });

  for (const plan of PLANS.keys()) {
    const other = select(p, { ...EVERYTHING, plan: [plan], method: [1] });
    expect(summary.facets.plan[plan]).toBe(other.summary.count);
  }
  for (const method of METHODS.keys()) {
    const other = select(p, { ...EVERYTHING, plan: [0], method: [method] });
    expect(summary.facets.method[method]).toBe(other.summary.count);
  }
});

it("adds up the same money for days as for everything", () => {
  const days = perDay(p, EVERYTHING, DAYS);
  const { summary } = select(p, EVERYTHING);
  const sum = (list: Uint32Array | Float64Array) =>
    Array.from(list).reduce((a, b) => a + b, 0);

  expect(sum(days.cents)).toBe(summary.cents[PAID]);
  expect(sum(days.count)).toBe(summary.count);
  expect(sum(days.refunded)).toBe(summary.counts[REFUNDED]);
  expect(sum(days.failed)).toBe(summary.counts[FAILED]);
});
