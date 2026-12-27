import { expect, it } from "vitest";
import { DAY, DAYS } from "@/lib/data/calendar";
import { HAPPENED } from "@/lib/data/make";
import { EVERYTHING, perDay, select } from "@/lib/engine/filter";
import { findings } from "@/lib/engine/why";
import { payments } from "./data";

const found = findings(payments, perDay(payments, EVERYTHING, DAYS));

it.each(["bank", "wallet", "cards", "sale"] as const)(
  "finds the days on which something happened: %s",
  (name) => {
    const { from, to } = HAPPENED[name];
    const hit = found.find(
      (one) => one.from < (to + 1) * DAY && one.to > from * DAY,
    );
    expect(hit).toBeDefined();
  },
);

it("finds nothing on ordinary days", () => {
  expect(found).toHaveLength(4);
});

it("knows what the odd payments have in common", () => {
  const failures = found.find(({ text }) => /October/.test(text));
  expect(failures?.text).toMatch(/bank transfer.*Germany and Austria/);

  const refunds = found.find(({ kind }) => kind === "refunded");
  expect(refunds?.text).toMatch(/wallet/);
});

it("shows exactly the payments that it talks about", () => {
  for (const { filter, count } of found) {
    const { summary } = select(payments, { ...EVERYTHING, ...filter });
    expect(summary.count).toBeGreaterThan(0);
    expect(summary.count).toBeLessThanOrEqual(count);
  }
});
