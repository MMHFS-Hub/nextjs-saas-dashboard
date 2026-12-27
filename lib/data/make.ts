import { COUNTRIES, FAILED, PAID, REFUNDED } from "./lists";
import { DAY, DAYS, END, FIRST_WEEKDAY } from "./calendar";

/**
 * One million payments of a company that does not exist. They are made in the
 * browser from a few rules and one seed, so nothing has to be downloaded, and
 * every visitor sees the same data. Some things go wrong on some days, for the
 * dashboard to find.
 */
export type Payments = {
  count: number;
  /** Minutes since the first of January 2025, oldest first. */
  time: Uint32Array;
  cents: Uint32Array;
  customer: Uint32Array;
  plan: Uint8Array;
  status: Uint8Array;
  method: Uint8Array;
  country: Uint8Array;
};

export type Customers = {
  count: number;
  plan: Uint8Array;
  method: Uint8Array;
  country: Uint8Array;
  seats: Uint16Array;
  /** The day of the first payment. It can be before the data starts. */
  first: Int16Array;
  /** The day on which the subscription ended, or a day after the data. */
  last: Int16Array;
};

export const PAYMENTS = 1_000_000;

/** Days on which something happened. The tests check that the finder finds them. */
export const HAPPENED = {
  /** A bank in Germany and Austria is down. */
  bank: { from: 651, to: 654 },
  /** Wallet payments are booked twice and have to be paid back. */
  wallet: { from: 524, to: 525 },
  /** Stolen card numbers are tried out with payments of one dollar. */
  cards: { from: 609, to: 610 },
  /** The sale at the end of November. */
  sale: { from: 695, to: 699 },
  /** The Team plan goes from 49 to 59 dollars. */
  price: 426,
} as const;

const PLAN_SHARE = [0.58, 0.29, 0.105, 0.025];
/** How many months a customer stays, on average. */
const STAYS = [9, 17, 27, 44];
/** Payments besides the subscription, for each month. */
const EXTRAS = [0.22, 0.8, 1.9, 3.2];
const EXTRA_CENTS = [14_00, 38_00, 110_00, 520_00];
const FAILS = [0.021, 0.011, 0.028];
/** Plans cost less where people earn less. */
const LEVELS = [0.72, 0.98, 0.6, 0.66, 0.96];
/** Sales tax, which is different in every state of the USA. */
const STATE_TAX = [0, 0, 0.045, 0.0625, 0.0725, 0.0825, 0.0888];

/** Small, quick and always the same (sfc32). */
export function randomFrom(seed: number) {
  let a = 0x9e3779b9;
  let b = 0x243f6a88;
  let c = 0xb7e15162;
  let d = seed | 0;
  const next = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

/** Picks an index as often as its weight says. */
function picker(weights: number[]) {
  const sums: number[] = [];
  let sum = 0;
  for (const weight of weights) sums.push((sum += weight));
  return (x: number) => {
    const at = x * sum;
    let i = 0;
    while (sums[i] < at) i++;
    return i;
  };
}

/** How busy the hours of a day are, in local time. */
const HOURS = [
  2, 1, 1, 1, 1, 2, 4, 8, 15, 22, 25, 24, 20, 21, 23, 22, 20, 17, 14, 13, 13,
  11, 7, 4,
];

export function makePayments(count = PAYMENTS, seed = 2026) {
  const random = randomFrom(seed);
  const pickCountry = picker(COUNTRIES.map(({ share }) => share));
  const pickPlan = picker(PLAN_SHARE);
  const pickHour = picker(HOURS);
  const normal = () =>
    Math.sqrt(-2 * Math.log(random() + 1e-12)) *
    Math.cos(2 * Math.PI * random());

  const time = new Uint32Array(count);
  const cents = new Uint32Array(count);
  const customer = new Uint32Array(count);
  const plan = new Uint8Array(count);
  const status = new Uint8Array(count);
  const method = new Uint8Array(count);
  const country = new Uint8Array(count);

  const most = Math.ceil(count / 4) + 1000;
  const people = {
    plan: new Uint8Array(most),
    method: new Uint8Array(most),
    country: new Uint8Array(most),
    seats: new Uint16Array(most),
    first: new Int16Array(most),
    last: new Int16Array(most),
  };

  let n = 0;
  let who = 0;
  const { bank, wallet, cards, sale, price } = HAPPENED;

  const pay = (minute: number, amount: number, state: number, way: number) => {
    if (n >= count || minute < 0 || minute >= END) return;
    time[n] = minute;
    cents[n] = Math.max(100, Math.round(amount));
    customer[n] = who;
    plan[n] = people.plan[who];
    status[n] = state;
    method[n] = way;
    country[n] = people.country[who];
    n++;
  };

  /** What becomes of a payment on this day. */
  const result = (day: number, way: number, where: number) => {
    const { code } = COUNTRIES[where];
    if (way === 1 && day >= bank.from && day < bank.to) {
      if ((code === "DE" || code === "AT") && random() < 0.88) return FAILED;
    }
    if (way === 2 && day === wallet.from && random() < 0.62) return REFUNDED;
    if (random() < FAILS[way]) return FAILED;
    return random() < 0.009 ? REFUNDED : PAID;
  };

  while (n < count && who < most) {
    const where = pickCountry(random());
    const { zone, from = -400, ...shares } = COUNTRIES[where];
    // Some customers are older than the data. Later, more arrive every month.
    const first =
      random() < 0.13
        ? Math.floor(-360 * random())
        : Math.floor(DAYS * Math.pow(random(), 0.66));
    if (first < from) continue;

    const what = pickPlan(random());
    const x = random();
    const way = x < shares.bank ? 1 : x < shares.bank + shares.wallet ? 2 : 0;
    const seats =
      what === 0
        ? 1
        : what === 1
          ? 1 + Math.min(39, Math.floor(-Math.log(1 - random()) * 3.4))
          : what === 2
            ? 5 + Math.min(200, Math.floor(-Math.log(1 - random()) * 16))
            : 40 + Math.min(1400, Math.floor(-Math.log(1 - random()) * 210));
    const months = 0.6 - Math.log(1 - random()) * STAYS[what];
    const last = Math.min(DAYS + 400, Math.floor(first + months * 30.44));
    if (last < 0) continue;

    people.plan[who] = what;
    people.method[who] = way;
    people.country[who] = where;
    people.seats[who] = seats;
    people.first[who] = first;
    people.last[who] = last;

    const hour = pickHour(random());
    const minute = Math.floor(random() * 60);
    const clock = ((((hour - zone) * 60 + minute) % DAY) + DAY) % DAY;
    const before = n;

    const home = where === 0;
    const tax = home
      ? STATE_TAX[Math.floor(random() * STATE_TAX.length)]
      : shares.region === 1
        ? 0.17 + (where % 9) / 100
        : (where % 5) * 0.04;
    const level = home ? 1 : LEVELS[shares.region] + (where % 7) * 0.02;
    // Outside the USA the amounts in dollars move with the exchange rate.
    const inDollars = (amount: number, day: number) =>
      amount *
      level *
      (1 + tax) *
      (home ? 1 : 1 + 0.045 * Math.sin(day / 61 + where));
    const yearly = what > 0 && random() < 0.13;
    const every = yearly ? 365 : 30.44;

    for (let k = first < 0 ? Math.ceil(-first / every) : 0; ; k++) {
      const day = Math.floor(first + k * every);
      if (day >= last || day >= DAYS) break;
      const listPrice =
        what === 0
          ? 19_00
          : what === 1
            ? (day < price ? 49_00 : 59_00) * Math.ceil(seats / 5)
            : what === 2
              ? 149_00 + (seats - 5) * 8_00
              : 600_00 + seats * 6_50;
      const amount = inDollars(listPrice * (yearly ? 10 : 1), day);
      const state = result(day, way, where);
      const at = day * DAY + clock + Math.floor(random() * 4);
      pay(at, amount, state, way);
      // A payment that failed is tried again three days later.
      if (state === FAILED) {
        pay(at + 3 * DAY, amount, random() < 0.82 ? PAID : FAILED, way);
      }
    }

    const active = Math.min(last, DAYS) - Math.max(first, 0);
    const wanted = (active / 30.44) * EXTRAS[what];
    let extras = Math.floor(wanted) + (random() < wanted % 1 ? 1 : 0);
    while (extras > 0) {
      const day = Math.max(first, 0) + Math.floor(random() * active);
      // Most extra payments are made at work, so not at the weekend.
      if ((day + FIRST_WEEKDAY) % 7 > 4 && random() < 0.68) continue;
      extras--;
      const local = pickHour(random()) * 60 + Math.floor(random() * 60);
      pay(
        day * DAY + local - zone * 60,
        inDollars(EXTRA_CENTS[what] * Math.exp(normal() * 0.62), day),
        result(day, way, where),
        way,
      );
    }

    if (first < sale.from && last > sale.to && random() < 0.085) {
      const day = sale.from + Math.floor(Math.pow(random(), 1.5) * 4);
      const local = pickHour(random()) * 60 + Math.floor(random() * 60);
      const amount = inDollars(
        EXTRA_CENTS[what] * 0.6 * Math.exp(normal() * 0.3),
        day,
      );
      pay(day * DAY + local - zone * 60, amount, result(day, way, where), way);
    }
    if (n > before) who++;
  }

  // Somebody tries out stolen cards during one night, with some new accounts.
  const tries = Math.round(count * 0.0031);
  const accounts = Math.min(36, most - who);
  for (let i = 0; i < accounts; i++) {
    people.plan[who + i] = 0;
    people.method[who + i] = 0;
    people.country[who + i] = 0;
    people.seats[who + i] = 1;
    people.first[who + i] = cards.from;
    people.last[who + i] = cards.to;
  }
  for (let i = 0; i < tries; i++) {
    const at = Math.floor(random() * count);
    time[at] = cards.from * DAY + 90 + Math.floor(Math.sqrt(random()) * 200);
    cents[at] = 1_00;
    plan[at] = 0;
    status[at] = random() < 0.97 ? FAILED : PAID;
    method[at] = 0;
    country[at] = 0;
    customer[at] = who + (i % accounts);
  }
  who += accounts;

  const payments: Payments = byTime({
    count: n,
    time,
    cents,
    customer,
    plan,
    status,
    method,
    country,
  });
  const customers: Customers = {
    count: who,
    plan: people.plan.slice(0, who),
    method: people.method.slice(0, who),
    country: people.country.slice(0, who),
    seats: people.seats.slice(0, who),
    first: people.first.slice(0, who),
    last: people.last.slice(0, who),
  };
  return { payments, customers };
}

/** Sorts all columns by time. There are only a million minutes, so counting is quickest. */
function byTime(p: Payments): Payments {
  const { count } = p;
  const starts = new Uint32Array(END + 1);
  for (let i = 0; i < count; i++) starts[p.time[i] + 1]++;
  for (let i = 0; i < END; i++) starts[i + 1] += starts[i];
  const to = new Uint32Array(count);
  for (let i = 0; i < count; i++) to[i] = starts[p.time[i]]++;

  const move = <T extends Uint32Array | Uint8Array>(from: T): T => {
    const next = new (from.constructor as new (length: number) => T)(count);
    for (let i = 0; i < count; i++) next[to[i]] = from[i];
    return next;
  };
  return {
    count,
    time: move(p.time),
    cents: move(p.cents),
    customer: move(p.customer),
    plan: move(p.plan),
    status: move(p.status),
    method: move(p.method),
    country: move(p.country),
  };
}
