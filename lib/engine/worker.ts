import { DAY, DAYS, dateOf } from "../data/calendar";
import { COUNTRIES, METHODS, PLANS, REGION_OF, STATUSES } from "../data/lists";
import { makePayments, type Customers, type Payments } from "../data/make";
import { customerName } from "../data/names";
import { cell } from "../csv";
import {
  EVERYTHING,
  perDay,
  select,
  type Days,
  type Filter,
  type Summary,
} from "./filter";
import {
  arrange,
  paymentAt,
  type Area,
  type Arrangement,
  type Colour,
  type Found,
  type Layout,
} from "./layout";
import { people, type PeopleQuery } from "./people";
import { findings, type Finding } from "./why";

/** Everything that takes longer than a blink happens here, beside the page. */
let payments: Payments;
let customers: Customers;
let found: Found | null = null;
let rowsNow = new Uint32Array();
let allDays: Days;

export type Opened = {
  count: number;
  customers: number;
  /** For every payment: plan, status, method and region. */
  kinds: Uint8Array;
  days: Days;
  findings: Finding[];
  took: number;
};
export type Look = {
  filter: Filter;
  by: Arrangement;
  colour: Colour;
  area: Area;
  density: number;
};
export type Seen = {
  layout: Layout;
  summary: Summary;
  days: Days;
  took: number;
};
export type Payment = {
  row: number;
  time: number;
  cents: number;
  plan: number;
  status: number;
  method: number;
  country: number;
  customer: number;
  name: string;
};

const payment = (row: number): Payment => ({
  row,
  time: payments.time[row],
  cents: payments.cents[row],
  plan: payments.plan[row],
  status: payments.status[row],
  method: payments.method[row],
  country: payments.country[row],
  customer: payments.customer[row],
  name: customerName(payments.customer[row]),
});

const sameTime = (filter: Filter) => ({ ...filter, from: 0, to: DAYS * DAY });
const isAll = (filter: Filter) =>
  JSON.stringify(sameTime(filter)) === JSON.stringify(EVERYTHING);

const jobs = {
  open(): Opened {
    const start = performance.now();
    ({ payments, customers } = makePayments());
    const { count } = payments;
    const kinds = new Uint8Array(count * 4);
    for (let i = 0; i < count; i++) {
      kinds[i * 4] = payments.plan[i];
      kinds[i * 4 + 1] = payments.status[i];
      kinds[i * 4 + 2] = payments.method[i];
      kinds[i * 4 + 3] = REGION_OF[payments.country[i]];
    }
    allDays = perDay(payments, EVERYTHING, DAYS);
    return {
      count,
      customers: customers.count,
      kinds,
      days: allDays,
      findings: findings(payments, allDays),
      took: performance.now() - start,
    };
  },

  look({ filter, by, colour, area, density }: Look): Seen {
    const start = performance.now();
    const { rows, summary } = select(payments, filter);
    const made = arrange({
      payments,
      customers,
      rows,
      filter,
      by,
      colour,
      area,
      density,
    });
    found = made.found;
    rowsNow = rows;
    return {
      layout: made.layout,
      summary,
      days: isAll(filter) ? allDays : perDay(payments, filter, DAYS),
      took: performance.now() - start,
    };
  },

  pick({ x, y }: { x: number; y: number }): Payment | null {
    const row = found ? paymentAt(found, x, y) : -1;
    return row < 0 ? null : payment(row);
  },

  people: (query: PeopleQuery) => people(payments, customers, query),

  /** All payments of one customer, newest first. */
  person(id: number) {
    const { rows, summary } = select(payments, { ...EVERYTHING, customer: id });
    return {
      id,
      name: customerName(id),
      plan: customers.plan[id],
      country: customers.country[id],
      method: customers.method[id],
      seats: customers.seats[id],
      first: customers.first[id],
      last: customers.last[id],
      summary,
      payments: [...rows].reverse().map(payment),
    };
  },

  /** The payments on the screen as a file for Excel. */
  csv(): Blob {
    const { time, cents, plan, status, method, country, customer } = payments;
    const parts: string[] = [
      "\uFEFFTime (UTC),Customer,Country,Plan,Method,Status,Amount (USD)\r\n",
    ];
    let lines: string[] = [];
    for (const i of rowsNow) {
      const when = dateOf(time[i]).toISOString().slice(0, 16).replace("T", " ");
      lines.push(
        `${when},${cell(customerName(customer[i]))},${COUNTRIES[country[i]].name},${PLANS[plan[i]]},${METHODS[method[i]]},${STATUSES[status[i]]},${(cents[i] / 100).toFixed(2)}`,
      );
      if (lines.length === 20_000) {
        parts.push(lines.join("\r\n"), "\r\n");
        lines = [];
      }
    }
    parts.push(lines.join("\r\n"));
    return new Blob(parts, { type: "text/csv;charset=utf-8" });
  },
};

export type Jobs = typeof jobs;

self.onmessage = ({ data }: MessageEvent) => {
  const { id, job, input } = data as {
    id: number;
    job: keyof Jobs;
    input: never;
  };
  try {
    const result = jobs[job](input);
    // Large lists move to the page instead of being copied.
    const moved: ArrayBuffer[] = [];
    if (job === "look") {
      moved.push((result as Seen).layout.places.buffer as ArrayBuffer);
    }
    if (job === "open")
      moved.push((result as Opened).kinds.buffer as ArrayBuffer);
    self.postMessage({ id, result }, { transfer: moved });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
