import { COUNTRIES, PAID, PLANS } from "../data/lists";
import { DAY, DAYS } from "../data/calendar";
import type { Customers, Payments } from "../data/make";
import { customerName } from "../data/names";

export const SORTS = ["name", "paid", "last", "failed", "since"] as const;
export type Sort = (typeof SORTS)[number];

export type PeopleQuery = {
  search: string;
  /** Empty means all. */
  plan: number[];
  country: number[];
  /** 0 still pays, 1 has left. */
  state: number[];
  sort: Sort;
  up: boolean;
  /** Which lines of the list are wanted. */
  from: number;
  to: number;
};

export type Person = {
  id: number;
  name: string;
  plan: number;
  country: number;
  /** Cents that arrived, payments that failed, the day of the last payment. */
  paid: number;
  failed: number;
  last: number;
  since: number;
  active: boolean;
  /** Cents for each month, for the small line. */
  months: number[];
};

type Totals = {
  names: string[];
  low: string[];
  paid: Float64Array;
  failed: Uint16Array;
  last: Int16Array;
  since: Int16Array;
  months: Float32Array;
};

/** How many customers there are for every line of the lists beside the table. */
export type PeopleCounts = {
  plan: number[];
  country: number[];
  state: number[];
};

let totals: Totals | null = null;
let order: {
  key: string;
  ids: Uint32Array;
  paid: number;
  active: number;
  counts: PeopleCounts;
} | null = null;

const MONTHS = 24;

/** Adds up every customer once. After that, sorting and searching is quick. */
function addUp(p: Payments, customers: Customers): Totals {
  const { count } = customers;
  const paid = new Float64Array(count);
  const failed = new Uint16Array(count);
  const last = new Int16Array(count).fill(-1);
  const since = new Int16Array(count).fill(DAYS);
  const months = new Float32Array(count * MONTHS);
  for (let i = 0; i < p.count; i++) {
    const who = p.customer[i];
    const day = Math.floor(p.time[i] / DAY);
    if (p.status[i] === PAID) {
      paid[who] += p.cents[i];
      months[who * MONTHS + Math.min(23, Math.floor(day / 30.42))] +=
        p.cents[i];
    } else if (p.status[i] === 2) failed[who]++;
    last[who] = day;
    if (day < since[who]) since[who] = day;
  }
  for (let who = 0; who < count; who++) {
    if (customers.first[who] < 0) since[who] = customers.first[who];
  }
  const names = Array.from({ length: count }, (_, id) => customerName(id));
  return {
    names,
    low: names.map((name) => name.toLowerCase()),
    paid,
    failed,
    last,
    since,
    months,
  };
}

export function people(p: Payments, customers: Customers, query: PeopleQuery) {
  const start = performance.now();
  totals ??= addUp(p, customers);
  const { names, low, paid, failed, last, since, months } = totals;
  const { search, plan, country, state, sort, up, from, to } = query;
  const isActive = (id: number) => customers.last[id] >= DAYS && last[id] >= 0;

  const key = JSON.stringify([search, plan, country, state, sort, up]);
  if (order?.key !== key) {
    const parts = search.toLowerCase().split(/\s+/).filter(Boolean);
    const ids: number[] = [];
    const counts: PeopleCounts = {
      plan: new Array(PLANS.length).fill(0),
      country: new Array(COUNTRIES.length).fill(0),
      state: [0, 0],
    };
    let sum = 0;
    let active = 0;
    for (let id = 0; id < customers.count; id++) {
      if (last[id] < 0) continue;
      if (!parts.every((part) => low[id].includes(part))) continue;
      const inPlan = customers.plan[id];
      const inCountry = customers.country[id];
      const inState = isActive(id) ? 0 : 1;
      const a = !plan.length || plan.includes(inPlan);
      const b = !country.length || country.includes(inCountry);
      const c = !state.length || state.includes(inState);
      // Each list counts as if nothing were chosen in it.
      if (b && c) counts.plan[inPlan]++;
      if (a && c) counts.country[inCountry]++;
      if (a && b) counts.state[inState]++;
      if (!(a && b && c)) continue;
      ids.push(id);
      sum += paid[id];
      active += 1 - inState;
    }
    const list = Uint32Array.from(ids);
    const turn = up ? 1 : -1;
    const values = { paid, failed, last, since };
    if (sort === "name") {
      list.sort((a, b) =>
        low[a] < low[b] ? -turn : low[a] > low[b] ? turn : a - b,
      );
    } else {
      const value = values[sort];
      list.sort((a, b) => (value[a] - value[b]) * turn || a - b);
    }
    order = { key, ids: list, paid: sum, active, counts };
  }
  const { ids } = order;
  return {
    count: ids.length,
    paid: order.paid,
    active: order.active,
    counts: order.counts,
    from,
    people: Array.from(ids.slice(from, to), (id): Person => ({
      id,
      name: names[id],
      plan: customers.plan[id],
      country: customers.country[id],
      paid: paid[id],
      failed: failed[id],
      last: last[id],
      since: since[id],
      active: isActive(id),
      months: Array.from(months.subarray(id * MONTHS, (id + 1) * MONTHS)),
    })),
    took: performance.now() - start,
  };
}
