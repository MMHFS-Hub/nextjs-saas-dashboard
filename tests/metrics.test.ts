import { describe, expect, it } from "vitest";
import { createDemoState } from "@/lib/demo-data";
import {
  changesIn,
  keyFigures,
  planAt,
  revenueAt,
  revenueByPlan,
  sumByKind,
} from "@/lib/metrics";
import { CURRENT_MONTH, MONTHS } from "@/lib/months";
import type { Customer, PlanChange } from "@/lib/types";

const customer = (id: string, ...history: PlanChange[]): Customer => ({
  id,
  company: id,
  contact: "",
  email: "",
  country: "",
  history,
});

const stays = customer("stays", { month: 0, plan: "starter" });
const upgrades = customer(
  "upgrades",
  { month: 0, plan: "starter" },
  { month: 2, plan: "team" },
);
const leaves = customer(
  "leaves",
  { month: 0, plan: "team" },
  { month: 2, plan: null },
);
const joins = customer("joins", { month: 2, plan: "business" });

const everyone = [stays, upgrades, leaves, joins];

describe("planAt", () => {
  it("knows the plan before and after a change", () => {
    expect(planAt(upgrades, 1)).toBe("starter");
    expect(planAt(upgrades, 2)).toBe("team");
    expect(planAt(leaves, 2)).toBeNull();
    expect(planAt(joins, 1)).toBeNull();
  });
});

describe("the changes of a month", () => {
  it("lists who changed, the biggest effect first", () => {
    const changes = changesIn(everyone, 2);

    expect(
      changes.map(({ customer, kind, amount }) => [customer.id, kind, amount]),
    ).toEqual([
      ["joins", "joined", 249_00],
      ["leaves", "cancelled", -99_00],
      ["upgrades", "upgraded", 70_00],
    ]);
  });

  it("explains every dollar, in every month of the sample data", () => {
    const { customers } = createDemoState();

    for (const month of MONTHS.slice(1)) {
      const sums = sumByKind(changesIn(customers, month));
      const explained = sums.reduce((total, { amount }) => total + amount, 0);
      const difference =
        revenueAt(customers, month) - revenueAt(customers, month - 1);

      expect(explained).toBe(difference);
    }
  });
});

describe("keyFigures", () => {
  it("counts customers, the average and the share that left", () => {
    expect(keyFigures(everyone, 2)).toEqual({
      revenue: 377_00,
      change: 220_00,
      customers: 3,
      averagePerCustomer: 125_67,
      churn: 1 / 3,
    });
  });

  it("shows zeros instead of NaN without customers", () => {
    expect(Object.values(keyFigures([], 5))).toEqual([0, 0, 0, 0, 0]);
  });
});

describe("revenueByPlan", () => {
  it("adds up to all revenue", () => {
    const { customers } = createDemoState();
    const plans = revenueByPlan(customers, CURRENT_MONTH);

    const revenue = plans.reduce((sum, plan) => sum + plan.revenue, 0);
    const shares = plans.reduce((sum, plan) => sum + plan.share, 0);

    expect(revenue).toBe(revenueAt(customers, CURRENT_MONTH));
    expect(shares).toBeCloseTo(1);
  });
});

describe("the sample data", () => {
  it("is the same on every visit", () => {
    expect(createDemoState()).toEqual(createDemoState());
  });

  it("has no company twice", () => {
    const names = createDemoState().customers.map(({ company }) => company);

    expect(new Set(names).size).toBe(names.length);
  });
});
