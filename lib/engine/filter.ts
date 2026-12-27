import type { Payments } from "../data/make";
import { DAY, END, FIRST_WEEKDAY } from "../data/calendar";
import {
  COUNTRIES,
  METHODS,
  PLANS,
  REGION_OF,
  REGIONS,
  STATUSES,
} from "../data/lists";

/** What a visitor wants to see. Empty lists mean "all of them". */
export type Filter = {
  /** Minutes. The end is not part of it. */
  from: number;
  to: number;
  plan: number[];
  status: number[];
  method: number[];
  region: number[];
  country: number[];
  /** Cents. Null means no limit. */
  least: number | null;
  most: number | null;
  /** 0 is Monday. */
  weekday: number[];
  /** Hours of the day in UTC. */
  hour: number[];
  customer: number | null;
};

export const EVERYTHING: Filter = {
  from: 0,
  to: END,
  plan: [],
  status: [],
  method: [],
  region: [],
  country: [],
  least: null,
  most: null,
  weekday: [],
  hour: [],
  customer: null,
};

/** The lists beside the picture. Each shows its counts without its own filter. */
export const FACETS = ["plan", "status", "method", "country"] as const;
export type Facet = (typeof FACETS)[number];

const SIZES = {
  plan: PLANS.length,
  status: STATUSES.length,
  method: METHODS.length,
  country: COUNTRIES.length,
};

export type Summary = {
  count: number;
  /** Payments and cents for each status: paid, refunded, failed. */
  counts: number[];
  cents: number[];
  customers: number;
  facets: Record<Facet, number[]>;
};

/** The first row at or after this minute. */
export function rowAt(time: Uint32Array, minute: number) {
  let low = 0;
  let high = time.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (time[middle] < minute) low = middle + 1;
    else high = middle;
  }
  return low;
}

const table = (wanted: number[], size: number) => {
  const list = new Uint8Array(size);
  if (!wanted.length) return list.fill(1);
  for (const i of wanted) if (i < size) list[i] = 1;
  return list;
};

/** Which hours of the week are wanted, Monday 0:00 first. */
export function hoursOf({ weekday, hour }: Filter) {
  const days = table(weekday, 7);
  const hours = table(hour, 24);
  return Uint8Array.from(
    { length: 168 },
    (_, i) => days[Math.floor(i / 24)] & hours[i % 24],
  );
}

export const hourOfWeek = (minute: number) =>
  Math.floor((minute + FIRST_WEEKDAY * DAY) / 60) % 168;

/**
 * Finds all payments that fit, and counts them for every list, in one walk over
 * the columns.
 */
export function select(p: Payments, filter: Filter) {
  const start = rowAt(p.time, filter.from);
  const end = rowAt(p.time, filter.to);
  const rows = new Uint32Array(end - start);
  const plans = table(filter.plan, SIZES.plan);
  const statuses = table(filter.status, SIZES.status);
  const methods = table(filter.method, SIZES.method);
  const regions = table(filter.region, REGIONS.length);
  const picked = table(filter.country, SIZES.country);
  const countries = Uint8Array.from(
    picked,
    (x, i) => x & regions[REGION_OF[i]],
  );
  const hours = hoursOf(filter);
  const anyHour = !filter.weekday.length && !filter.hour.length;
  const least = filter.least ?? 0;
  const most = filter.most ?? 0xffffffff;
  const who = filter.customer ?? -1;

  const byPlan = new Uint32Array(SIZES.plan);
  const byStatus = new Uint32Array(SIZES.status);
  const byMethod = new Uint32Array(SIZES.method);
  const byCountry = new Uint32Array(SIZES.country);
  const counts = [0, 0, 0];
  const cents = [0, 0, 0];
  const seen = new Uint8Array(262_144);
  let customers = 0;
  let n = 0;

  for (let i = start; i < end; i++) {
    const amount = p.cents[i];
    if (amount < least || amount > most) continue;
    if (who >= 0 && p.customer[i] !== who) continue;
    if (!anyHour && !hours[hourOfWeek(p.time[i])]) continue;
    const plan = p.plan[i];
    const status = p.status[i];
    const method = p.method[i];
    const country = p.country[i];
    // A payment that only fails in one list still counts in that list.
    const a = plans[plan];
    const b = statuses[status];
    const c = methods[method];
    const d = countries[country];
    const fits = a + b + c + d;
    if (fits < 3) continue;
    if (fits === 4) {
      rows[n++] = i;
      byPlan[plan]++;
      byStatus[status]++;
      byMethod[method]++;
      byCountry[country]++;
      counts[status]++;
      cents[status] += amount;
      const one = p.customer[i];
      if (!seen[one]) {
        seen[one] = 1;
        customers++;
      }
    } else if (!a) byPlan[plan]++;
    else if (!b) byStatus[status]++;
    else if (!c) byMethod[method]++;
    else byCountry[country]++;
  }

  const summary: Summary = {
    count: n,
    counts,
    cents,
    customers,
    facets: {
      plan: [...byPlan],
      status: [...byStatus],
      method: [...byMethod],
      country: [...byCountry],
    },
  };
  return { rows: rows.subarray(0, n), summary };
}

export type Days = {
  /** For every day: money that arrived, payments, failed and refunded ones. */
  cents: Float64Array;
  count: Uint32Array;
  failed: Uint32Array;
  refunded: Uint32Array;
};

/** The strip under the picture: the days of all payments that fit, without the range itself. */
export function perDay(p: Payments, filter: Filter, days: number): Days {
  const { rows } = select(p, { ...filter, from: 0, to: days * DAY });
  const result: Days = {
    cents: new Float64Array(days),
    count: new Uint32Array(days),
    failed: new Uint32Array(days),
    refunded: new Uint32Array(days),
  };
  for (let k = 0; k < rows.length; k++) {
    const i = rows[k];
    const day = Math.floor(p.time[i] / DAY);
    result.count[day]++;
    if (p.status[i] === 0) result.cents[day] += p.cents[i];
    else if (p.status[i] === 1) result.refunded[day]++;
    else result.failed[day]++;
  }
  return result;
}
