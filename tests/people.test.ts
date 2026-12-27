import { expect, it } from "vitest";
import { EVERYTHING, select } from "@/lib/engine/filter";
import { people, type PeopleQuery } from "@/lib/engine/people";
import { customers, payments } from "./data";

const ask = (change: Partial<PeopleQuery>) =>
  people(payments, customers, {
    search: "",
    plan: [],
    country: [],
    state: [],
    sort: "paid",
    up: false,
    from: 0,
    to: 50,
    ...change,
  });

it("adds up the same money as the payments", () => {
  const { summary } = select(payments, EVERYTHING);
  const all = ask({});
  expect(all.count).toBe(summary.customers);
  expect(all.paid).toBe(summary.cents[0]);
});

it("shows what one customer paid", () => {
  const [first] = ask({}).people;
  const { summary } = select(payments, { ...EVERYTHING, customer: first.id });
  expect(first.paid).toBe(summary.cents[0]);
  expect(first.failed).toBe(summary.counts[2]);
  const months = first.months.reduce((a, b) => a + b, 0);
  expect(months / first.paid).toBeCloseTo(1, 5);
});

it.each(["paid", "failed", "last", "since"] as const)("sorts by %s", (sort) => {
  for (const up of [true, false]) {
    const values = ask({ sort, up }).people.map((person) => person[sort]);
    const sorted = [...values].sort((a, b) => (up ? a - b : b - a));
    expect(values).toEqual(sorted);
  }
});

it("searches for parts of a name, in any order", () => {
  const [{ name }] = ask({}).people;
  const parts = name.toLowerCase().split(" ").reverse().join(" ");
  expect(ask({ search: parts }).people.map((one) => one.name)).toContain(name);
  expect(ask({ search: "zzzz" }).count).toBe(0);
});

it("gives the same lines however they are asked for", () => {
  const whole = ask({ to: 40 }).people.map(({ id }) => id);
  const second = ask({ from: 20, to: 40 }).people.map(({ id }) => id);
  expect(second).toEqual(whole.slice(20));
});

it("counts each list as if nothing were chosen in it", () => {
  const { counts } = ask({ plan: [0], state: [1] });
  for (const plan of [0, 1, 2, 3]) {
    expect(counts.plan[plan]).toBe(ask({ plan: [plan], state: [1] }).count);
  }
  for (const state of [0, 1]) {
    expect(counts.state[state]).toBe(ask({ plan: [0], state: [state] }).count);
  }
});
