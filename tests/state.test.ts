import { describe, expect, it } from "vitest";
import { createDemoState } from "@/lib/demo-data";
import { planAt } from "@/lib/metrics";
import { CURRENT_MONTH } from "@/lib/months";
import { inviteProblem, reducer, type Action } from "@/lib/state";

const start = createDemoState();
const [first] = start.customers;

const planNow = (state: typeof start) =>
  planAt(state.customers[0], CURRENT_MONTH);

describe("changing a plan", () => {
  const other = planAt(first, CURRENT_MONTH) === "team" ? "business" : "team";
  const changed = reducer(start, {
    type: "changePlan",
    customerId: first.id,
    plan: other,
  });

  it("counts from this month and keeps the past", () => {
    expect(planNow(changed)).toBe(other);
    expect(planAt(changed.customers[0], CURRENT_MONTH - 1)).toBe(
      planAt(first, CURRENT_MONTH - 1),
    );
  });

  it("leaves no trace when it is taken back the same day", () => {
    const back = reducer(changed, {
      type: "changePlan",
      customerId: first.id,
      plan: planAt(first, CURRENT_MONTH),
    });

    expect(back.customers[0].history).toEqual(first.history);
  });

  it("does not touch the other customers", () => {
    expect(changed.customers.slice(1)).toEqual(start.customers.slice(1));
  });
});

describe("invoices", () => {
  it("can be marked as paid", () => {
    const open = start.invoices.find(({ status }) => status === "open")!;
    const state = reducer(start, { type: "markPaid", invoiceId: open.id });

    expect(state.invoices.find(({ id }) => id === open.id)?.status).toBe(
      "paid",
    );
  });
});

describe("the team", () => {
  const owner = start.members.find(({ role }) => role === "owner")!;
  const admin = start.members.find(({ role }) => role === "admin")!;

  it("always keeps one owner", () => {
    const demoted = reducer(start, {
      type: "changeRole",
      memberId: owner.id,
      role: "viewer",
    });
    const removed = reducer(start, {
      type: "removeMember",
      memberId: owner.id,
    });

    expect(demoted).toBe(start);
    expect(removed).toBe(start);
  });

  it("lets the first owner go when there is a second one", () => {
    const two = reducer(start, {
      type: "changeRole",
      memberId: admin.id,
      role: "owner",
    });
    const one = reducer(two, { type: "removeMember", memberId: owner.id });

    expect(one.members).toHaveLength(start.members.length - 1);
  });

  it("invites a person once", () => {
    const invite = {
      type: "invite",
      email: " New@Example.com ",
      role: "viewer",
    } as const;
    const once = reducer(start, invite);

    expect(once.members.at(-1)?.email).toBe("new@example.com");
    expect(reducer(once, invite)).toBe(once);
    expect(inviteProblem(once, "new@example.com")).toMatch(/already/);
    expect(inviteProblem(once, "new@example")).toMatch(/email address/);
  });
});

it("ignores an empty company name", () => {
  expect(reducer(start, { type: "renameCompany", name: "  " })).toBe(start);
});

it("ignores an action that it does not know", () => {
  const old = { type: "somethingOld" } as unknown as Action;

  expect(reducer(start, old)).toBe(start);
});
