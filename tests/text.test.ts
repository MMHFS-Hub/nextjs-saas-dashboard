import { describe, expect, it } from "vitest";
import { createDemoState } from "@/lib/demo-data";
import {
  describeAction,
  describeChange,
  headline,
  invoiceNumber,
} from "@/lib/text";

describe("headline", () => {
  const figures = {
    revenue: 23_007_00,
    change: 1_027_00,
    customers: 213,
    averagePerCustomer: 108_00,
    churn: 0.01,
  };

  it.each([
    [23, 1_027_00, "In December, revenue grew by $1,027 to $23,007 a month."],
    [19, -5_00, "In August, revenue fell by $5 to $23,007 a month."],
    [3, 0, "In April 2025, revenue stayed at $23,007 a month."],
    [0, 23_007_00, "The books open in January 2025 with $23,007 a month."],
  ])("tells the story of month %d", (month, change, sentence) => {
    expect(headline(month, { ...figures, change })).toBe(sentence);
  });
});

it("describes a change of plan", () => {
  expect(describeChange(null, "team")).toBe("Started on Team");
  expect(describeChange("starter", "team")).toBe("Moved from Starter to Team");
  expect(describeChange("team", null)).toBe("Cancelled Team");
});

it("numbers an invoice by month and customer", () => {
  const invoice = {
    id: "",
    customerId: "c014",
    month: 23,
    amount: 0,
    status: "open",
  } as const;

  expect(invoiceNumber(invoice)).toBe("INV-2612-014");
});

it("says what an action does, with names instead of ids", () => {
  const state = createDemoState();
  const [customer] = state.customers;

  expect(
    describeAction(state, {
      type: "changePlan",
      customerId: customer.id,
      plan: null,
    }),
  ).toBe(`The plan of ${customer.company} is cancelled.`);

  expect(
    describeAction(state, {
      type: "changeRole",
      memberId: "m2",
      role: "owner",
    }),
  ).toBe("The role of Ayesha Khan is now Owner.");
});
