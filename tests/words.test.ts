import { describe, expect, it } from "vitest";
import { DAY, minuteOf } from "@/lib/data/calendar";
import { cell } from "@/lib/csv";
import { EVERYTHING, type Filter, type Summary } from "@/lib/engine/filter";
import { chips, details, headline, money, percent } from "@/lib/view/words";

const summary = (some: Partial<Summary>): Summary => ({
  count: 1200,
  counts: [1000, 50, 150],
  cents: [84_120_00, 900_00, 4_000_00],
  customers: 310,
  facets: { plan: [], status: [], method: [], country: [] },
  ...some,
});
const say = (filter: Partial<Filter>, some: Partial<Summary> = {}) =>
  headline({ ...EVERYTHING, ...filter }, summary(some));

describe("the title", () => {
  it("is one sentence", () => {
    expect(say({})).toBe("1,200 payments brought in $84,120.");
  });

  it("names what was chosen", () => {
    const from = minuteOf(2026, 9);
    const to = minuteOf(2026, 10);
    expect(say({ from, to, status: [2], method: [1], plan: [1] })).toBe(
      "In October 2026, 1,200 Team bank transfers failed, worth $4,000.",
    );
    expect(say({ weekday: [5, 6], least: 500_00 })).toBe(
      "1,200 payments of $500 or more at the weekend brought in $84,120.",
    );
  });

  it("can say that there is nothing", () => {
    expect(say({ status: [1] }, { count: 0 })).toBe("There were no payments.");
    expect(details(EVERYTHING, summary({ count: 0 }))).toMatch(/Take away/);
  });
});

it("has one button for every filter", () => {
  const filter = { ...EVERYTHING, plan: [0, 1], from: 10 * DAY, to: 20 * DAY };
  const list = chips(filter);
  expect(list.map(({ label }) => label)).toEqual([
    "11 to 20 January 2025",
    "Starter",
    "Team",
  ]);
  expect(list[1].without).toEqual({ plan: [1] });
});

it.each([
  [162_300_000_00, "$162 million"],
  [2_000_000_00, "$2 million"],
  [84_120_49, "$84,120"],
])("writes %i cents as %s", (cents, text) => {
  expect(money(cents)).toBe(text);
});

it("never rounds a small part down to nothing", () => {
  expect(percent(1, 100_000)).toBe("less than 0.1%");
  expect(percent(0, 10)).toBe("0%");
  expect(percent(259, 10_000)).toBe("2.6%");
});

it("writes files that a spreadsheet can not run", () => {
  expect(cell("=SUM(A1)")).toBe("'=SUM(A1)");
  expect(cell('Weber, "Jo"')).toBe('"Weber, ""Jo"""');
});
