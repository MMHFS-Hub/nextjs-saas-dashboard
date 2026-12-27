import {
  COUNTRIES,
  FAILED,
  METHODS,
  PLANS,
  REFUNDED,
  PAID,
} from "../data/lists";
import { DAY, FIRST_WEEKDAY, rangeName } from "../data/calendar";
import type { Payments } from "../data/make";
import { rowAt, type Days, type Filter } from "./filter";

/**
 * Looks for days on which something was different, and works out what the
 * payments behind it have in common. Nobody tells it where to look.
 */
export type Finding = {
  kind: "failed" | "refunded" | "more" | "fewer";
  /** Minutes. */
  from: number;
  to: number;
  /** How many payments there were, and how many there usually are. */
  count: number;
  usual: number;
  /** "Bank transfers in Germany and Austria" */
  who: string;
  /** Part of the extra payments that fit this description. */
  share: number;
  /** Shows exactly these payments. */
  filter: Partial<Filter>;
  text: string;
};

const median = (list: number[]) => {
  const sorted = [...list].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};

type Spell = {
  kind: Finding["kind"];
  first: number;
  last: number;
  score: number;
};

/** Days that stand out from the same days in the weeks before and after. */
export function oddDays(days: Days): Spell[] {
  const size = days.count.length;
  const total = days.count.reduce((sum, x) => sum + x, 0);
  if (total < size * 8) return [];

  const look = (
    kind: Finding["kind"],
    value: (day: number) => number,
    needed: number,
  ) => {
    const found: Spell[] = [];
    for (let day = 0; day < size; day++) {
      const around: number[] = [];
      for (const weeks of [-5, -4, -3, -2, 2, 3, 4, 5]) {
        const other = day + weeks * 7;
        if (other >= 0 && other < size) around.push(value(other));
      }
      if (around.length < 4) continue;
      const usual = median(around);
      const spread = median(around.map((x) => Math.abs(x - usual))) * 1.48;
      const over = value(day) - usual;
      const score = over / Math.max(spread, Math.sqrt(usual + 4), usual * 0.04);
      const fits = kind === "fewer" ? -score : score;
      if (fits < needed || Math.abs(over) < Math.max(12, usual * 0.35))
        continue;
      const before = found.at(-1);
      if (before && before.last === day - 1) {
        before.last = day;
        before.score = Math.max(before.score, fits);
      } else found.push({ kind, first: day, last: day, score: fits });
    }
    return found;
  };

  const spells = [
    ...look("failed", (day) => days.failed[day], 7),
    ...look("refunded", (day) => days.refunded[day], 7),
    ...look(
      "more",
      (day) => days.count[day] - days.failed[day] - days.refunded[day],
      5,
    ),
    ...look("fewer", (day) => days.count[day], 6),
  ];
  return spells.sort((a, b) => b.score - a.score).slice(0, 5);
}

const AMOUNTS = [
  { name: "of less than $5", least: null, most: 4_99 },
  { name: "of $5 to $50", least: 5_00, most: 50_00 },
  { name: "of $50 to $500", least: 50_01, most: 500_00 },
  { name: "of more than $500", least: 500_01, most: null },
];
const amountOf = (cents: number) =>
  cents < 5_00 ? 0 : cents <= 50_00 ? 1 : cents <= 500_00 ? 2 : 3;

const SIDES = ["method", "country", "plan", "amount"] as const;
type Side = (typeof SIDES)[number];
const LENGTHS: Record<Side, number> = {
  method: METHODS.length,
  country: COUNTRIES.length,
  plan: PLANS.length,
  amount: AMOUNTS.length,
};

/** What the odd payments of these days have in common. */
export function explain(p: Payments, { kind, first, last }: Spell): Finding {
  const from = first * DAY;
  const to = (last + 1) * DAY;
  const status =
    kind === "failed" ? FAILED : kind === "refunded" ? REFUNDED : -1;
  const read: Record<Side, (row: number) => number> = {
    method: (i) => p.method[i],
    country: (i) => p.country[i],
    plan: (i) => p.plan[i],
    amount: (i) => amountOf(p.cents[i]),
  };
  const fits = (i: number) =>
    status < 0 ? p.status[i] === 0 || kind === "fewer" : p.status[i] === status;
  const rowsOf = (a: number, b: number) => {
    const rows: number[] = [];
    const end = rowAt(p.time, b);
    for (let i = rowAt(p.time, a); i < end; i++) if (fits(i)) rows.push(i);
    return rows;
  };

  // The same weekdays, two to five weeks before.
  let now = rowsOf(from, to);
  let before: number[] = [];
  let weeks = 0;
  for (const week of [2, 3, 4, 5]) {
    const back = week * 7 * DAY;
    if (from - back < 0) continue;
    before = before.concat(rowsOf(from - back, to - back));
    weeks++;
  }
  const count = now.length;
  const usual = before.length / Math.max(1, weeks);
  const all = count - usual;
  let extra = all;

  // Takes one side after another, and keeps it only if a few of its values
  // explain nearly everything that is unusual.
  const chosen: Partial<Record<Side, number[]>> = {};
  if (kind !== "fewer") {
    const open = new Set<Side>(SIDES);
    for (;;) {
      let best: {
        side: Side;
        values: number[];
        share: number;
        gain: number;
      } | null = null;
      for (const side of open) {
        const size = LENGTHS[side];
        const here = new Float64Array(size);
        const there = new Float64Array(size);
        for (const i of now) here[read[side](i)]++;
        for (const i of before) there[read[side](i)] += 1 / Math.max(1, weeks);
        const order = Array.from({ length: size }, (_, v) => v).sort(
          (a, b) => here[b] - there[b] - (here[a] - there[a]),
        );
        let explained = 0;
        let normal = 0;
        const values: number[] = [];
        for (const v of order.slice(0, 3)) {
          if (here[v] - there[v] < extra * 0.06) break;
          values.push(v);
          explained += here[v] - there[v];
          normal += there[v];
          if (explained >= extra * 0.9) break;
        }
        const share = explained / extra;
        const usualShare =
          normal / Math.max(1, before.length / Math.max(1, weeks));
        // It has to say something new: few payments are like this on other days.
        const gain = share - usualShare;
        if (share < 0.84 || gain < 0.3 || values.length === size) continue;
        if (!best || gain > best.gain) best = { side, values, share, gain };
      }
      if (!best) break;
      const { side, values } = best;
      chosen[side] = values;
      open.delete(side);
      const same = (i: number) => values.includes(read[side](i));
      now = now.filter(same);
      before = before.filter(same);
      extra = now.length - before.length / Math.max(1, weeks);
    }
  }

  const share = all ? Math.min(1, extra / all) : 1;
  const who = describe(chosen);
  const amount = chosen.amount?.length === 1 ? AMOUNTS[chosen.amount[0]] : null;
  const filter: Partial<Filter> = {
    from,
    to,
    ...(chosen.method && { method: chosen.method }),
    ...(chosen.country && { country: chosen.country }),
    ...(chosen.plan && { plan: chosen.plan }),
    ...(amount && { least: amount.least, most: amount.most }),
    ...(status >= 0 && { status: [status] }),
    // Payments that arrived are the ones that were paid.
    ...(kind === "more" && { status: [PAID] }),
  };
  return {
    kind,
    from,
    to,
    count,
    usual: Math.round(usual),
    who,
    share,
    filter,
    text: tell({
      kind,
      from,
      to,
      count,
      usual: Math.round(usual),
      who,
      share,
    }),
  };
}

const and = (words: string[]) =>
  words.length < 2
    ? (words[0] ?? "")
    : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

function describe(chosen: Partial<Record<Side, number[]>>) {
  const { method, country, plan, amount } = chosen;
  const parts = [
    plan ? `${and(plan.map((i) => PLANS[i]))} payments` : "",
    amount?.length === 1 ? AMOUNTS[amount[0]].name : "",
    method
      ? plan || amount
        ? `by ${and(method.map((i) => METHODS[i].toLowerCase()))}`
        : and(method.map((i) => PLURALS[i]))
      : "",
    country ? `in ${and(country.map((i) => nameOf(i)))}` : "",
  ].filter(Boolean);
  if (!plan && !method && parts.length) parts.unshift("payments");
  if (!plan && amount && method) parts.unshift("payments");
  return parts.join(" ");
}

const PLURALS = ["card payments", "bank transfers", "wallet payments"];

/** Some countries need an article: "in the United States". */
export const nameOf = (country: number) => {
  const { name, code } = COUNTRIES[country];
  return ["US", "GB", "NL", "AE"].includes(code) ? `the ${name}` : name;
};

const number = new Intl.NumberFormat("en-US");

function tell(
  finding: Pick<
    Finding,
    "kind" | "from" | "to" | "count" | "usual" | "who" | "share"
  >,
) {
  const { kind, from, to, count, usual, who, share } = finding;
  const when = rangeName(from, to);
  const times = count / Math.max(1, usual);
  const compare =
    kind === "fewer"
      ? `${Math.round((1 - times) * 100)}% fewer than usual`
      : times >= 2
        ? `${times >= 10 ? Math.round(times) : times.toFixed(1).replace(".0", "")} times as many as usual`
        : `${Math.round((times - 1) * 100)}% more than usual`;
  const what = {
    failed: "payments failed",
    refunded: "payments were refunded",
    more: "payments arrived",
    fewer: "payments arrived",
  }[kind];
  const first = `${when}: ${number.format(count)} ${what}, ${compare}.`;
  if (!who) return first;
  return `${first} ${Math.round(share * 100)}% of the extra ones are ${who}.`;
}

export function findings(p: Payments, days: Days): Finding[] {
  return oddDays(days)
    .map((spell) => explain(p, spell))
    .sort((a, b) => a.from - b.from);
}

/** Only for the tests: which weekday a day is. */
export const weekdayOf = (day: number) => (day + FIRST_WEEKDAY) % 7;
