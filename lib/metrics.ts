import { PLAN_IDS, PLANS, type Customer, type PlanId } from "./types";

/** The plan a customer had in a month, or null without a subscription. */
export function planAt(customer: Customer, month: number): PlanId | null {
  let plan: PlanId | null = null;

  for (const change of customer.history) {
    if (change.month > month) break;
    plan = change.plan;
  }

  return plan;
}

export const priceOf = (plan: PlanId | null) => (plan ? PLANS[plan].price : 0);

/** Monthly recurring revenue: what all subscriptions together pay in a month. */
export function revenueAt(customers: Customer[], month: number): number {
  return customers.reduce(
    (sum, customer) => sum + priceOf(planAt(customer, month)),
    0,
  );
}

export const CHANGE_KINDS = [
  "joined",
  "upgraded",
  "downgraded",
  "cancelled",
] as const;

export type ChangeKind = (typeof CHANGE_KINDS)[number];

export type Change = {
  customer: Customer;
  kind: ChangeKind;
  from: PlanId | null;
  to: PlanId | null;
  /** The effect on the monthly revenue, in cents. */
  amount: number;
};

/** Every customer whose plan changed in a month, the biggest effect first. */
export function changesIn(customers: Customer[], month: number): Change[] {
  const changes: Change[] = [];

  for (const customer of customers) {
    const from = planAt(customer, month - 1);
    const to = planAt(customer, month);
    if (from === to) continue;

    const amount = priceOf(to) - priceOf(from);
    const kind = !from
      ? "joined"
      : !to
        ? "cancelled"
        : amount > 0
          ? "upgraded"
          : "downgraded";

    changes.push({ customer, kind, from, to, amount });
  }

  return changes.toSorted((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
}

export type ChangeSum = { kind: ChangeKind; count: number; amount: number };

/**
 * Adds the changes up per kind. Together the four sums are always exactly the
 * difference with the month before, so the page can explain every dollar.
 */
export function sumByKind(changes: Change[]): ChangeSum[] {
  return CHANGE_KINDS.map((kind) => {
    const ofKind = changes.filter((change) => change.kind === kind);

    return {
      kind,
      count: ofKind.length,
      amount: ofKind.reduce((sum, change) => sum + change.amount, 0),
    };
  });
}

export type KeyFigures = {
  revenue: number;
  /** Difference with the month before, in cents. */
  change: number;
  customers: number;
  averagePerCustomer: number;
  /** The share of last month's customers that cancelled this month. */
  churn: number;
};

export function keyFigures(customers: Customer[], month: number): KeyFigures {
  const revenue = revenueAt(customers, month);
  const active = customers.filter((item) => planAt(item, month)).length;
  const before = customers.filter((item) => planAt(item, month - 1));
  const lost = before.filter((item) => !planAt(item, month)).length;

  return {
    revenue,
    change: revenue - revenueAt(customers, month - 1),
    customers: active,
    averagePerCustomer: Math.round(divide(revenue, active)),
    churn: divide(lost, before.length),
  };
}

export type PlanFigures = {
  plan: PlanId;
  customers: number;
  revenue: number;
  /** The part of all revenue: 0.5 is half. */
  share: number;
};

export function revenueByPlan(
  customers: Customer[],
  month: number,
): PlanFigures[] {
  const total = revenueAt(customers, month);

  return PLAN_IDS.map((plan) => {
    const count = customers.filter(
      (customer) => planAt(customer, month) === plan,
    ).length;
    const revenue = count * PLANS[plan].price;

    return { plan, customers: count, revenue, share: divide(revenue, total) };
  });
}

/** Answers 0 instead of NaN when there is nothing to divide by. */
function divide(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}
