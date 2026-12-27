import {
  COUNTRIES,
  FAILED,
  METHODS,
  PAID,
  PLANS,
  REFUNDED,
  REGIONS,
} from "../data/lists";
import { DAY, END, dayName, rangeName, WEEKDAYS } from "../data/calendar";
import type { Filter, Summary } from "../engine/filter";
import { nameOf } from "../engine/why";

/** The dashboard speaks in sentences. This is where they are made. */

const whole = new Intl.NumberFormat("en-US");
const short = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export const count = (value: number) => whole.format(value);
export const shortCount = (value: number) =>
  value < 10_000 ? whole.format(value) : short.format(value);
export const exactMoney = (cents: number) => dollars.format(cents / 100);

/** "$162 million", "$84,120", "$12" */
export function money(cents: number) {
  const value = cents / 100;
  if (value >= 1e6) {
    const millions = value / 1e6;
    return `$${millions >= 100 ? Math.round(millions) : millions.toFixed(1).replace(".0", "")} million`;
  }
  return `$${whole.format(Math.round(value))}`;
}

/** "$162M", "$84K" */
export const shortMoney = (cents: number) => `$${short.format(cents / 100)}`;

export function percent(part: number, all: number) {
  if (!all) return "0%";
  const value = (part / all) * 100;
  if (value === 0 || value === 100) return `${value}%`;
  if (value < 0.1) return "less than 0.1%";
  return `${value < 10 ? value.toFixed(1).replace(".0", "") : Math.round(value)}%`;
}

export const and = (words: string[]) =>
  words.length < 2
    ? (words[0] ?? "")
    : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

const NOUNS = ["card payment", "bank transfer", "wallet payment"];

/** "In October 2026", "Since 1 October 2026", or nothing for all of the time. */
export function timeWords({ from, to }: Filter) {
  if (from <= 0 && to >= END) return "";
  if (from <= 0) return `Before ${dayName(to)}`;
  if (to >= END) return `Since ${dayName(from)}`;
  if (to - from <= DAY) return `On ${rangeName(from, to)}`;
  const name = rangeName(from, to);
  return / to /.test(name) ? `From ${name}` : `In ${name}`;
}

function hourWords({ weekday, hour }: Filter) {
  const days = [...weekday].sort((a, b) => a - b);
  const text =
    days.join() === "5,6"
      ? "at the weekend"
      : days.join() === "0,1,2,3,4"
        ? "on weekdays"
        : days.length
          ? `on ${and(days.map((i) => `${WEEKDAYS[i]}s`))}`
          : "";
  if (!hour.length) return text;
  // The start of the hours, also when they go over midnight.
  const start = hour.find((h) => !hour.includes((h + 23) % 24)) ?? hour[0];
  const end = (start + hour.length) % 24;
  const clock =
    hour.length === 1
      ? `at ${start}:00 UTC`
      : `from ${start}:00 to ${end}:00 UTC`;
  return `${text} ${clock}`.trim();
}

function amountWords({ least, most }: Filter) {
  const tidy = (cents: number) => exactMoney(cents).replace(".00", "");
  if (least !== null && most !== null) {
    return `of ${tidy(least)} to ${tidy(most)}`;
  }
  if (least !== null) return `of ${tidy(least)} or more`;
  if (most !== null) return `of up to ${tidy(most)}`;
  return "";
}

/** The title of the page: what the grains on the screen are. */
export function headline(filter: Filter, summary: Summary, customer?: string) {
  const { plan, method, region, country, status } = filter;
  const many = summary.count;
  const one = many === 1;
  const noun = method.length === 1 ? NOUNS[method[0]] : "payment";
  const what = [
    plan.length ? and(plan.map((i) => PLANS[i])) : "",
    one ? noun : `${noun}s`,
    amountWords(filter),
    method.length === 2
      ? `by ${and(method.map((i) => METHODS[i].toLowerCase()))}`
      : "",
    country.length
      ? country.length <= 3
        ? `in ${and(country.map(nameOf))}`
        : `in ${country.length} countries`
      : region.length
        ? `in ${and(region.map((i) => (i ? REGIONS[i] : "the Americas")))}`
        : "",
    customer ? `by ${customer}` : "",
    hourWords(filter),
  ]
    .filter(Boolean)
    .join(" ");

  const only = status.length === 1 ? status[0] : -1;
  const end =
    only === FAILED
      ? `failed, worth ${money(summary.cents[FAILED])}`
      : only === REFUNDED
        ? `${one ? "was" : "were"} refunded, ${money(summary.cents[REFUNDED])} in all`
        : `brought in ${money(summary.cents[PAID])}`;
  const time = timeWords(filter);
  if (!many) return `${time ? `${time}, there` : "There"} were no ${what}.`;
  const start = time ? `${time}, ` : "";
  return `${start}${count(many)} ${what} ${end}.`;
}

/** A second sentence with the numbers that matter most. */
export function details(filter: Filter, summary: Summary) {
  const { count: all, counts, cents, customers } = summary;
  if (!all) return "Take away a filter to see more.";
  const parts: string[] = [];
  if (filter.status.length !== 1) {
    parts.push(
      `${percent(counts[FAILED], all)} failed and ${percent(counts[REFUNDED], all)} were refunded.`,
    );
  }
  const sum = cents[0] + cents[1] + cents[2];
  const people = `${count(customers)} ${customers === 1 ? "customer" : "customers"}`;
  parts.push(`${exactMoney(sum / all)} on average, from ${people}.`);
  return parts.join(" ");
}

export type Chip = { label: string; without: Partial<Filter> };

/** One button for every filter, to take it away again. */
export function chips(filter: Filter, customer?: string): Chip[] {
  const list: Chip[] = [];
  const lists = [
    ["plan", PLANS],
    ["status", ["Paid", "Refunded", "Failed"]],
    ["method", METHODS],
    ["region", REGIONS],
    ["country", COUNTRIES.map(({ name }) => name)],
  ] as const;
  const time = timeWords(filter);
  if (time) {
    list.push({
      label: time.replace(/^(In|On|From) /, ""),
      without: { from: 0, to: END },
    });
  }
  for (const [side, names] of lists) {
    for (const i of filter[side]) {
      list.push({
        label: names[i],
        without: { [side]: filter[side].filter((x) => x !== i) },
      });
    }
  }
  const amount = amountWords(filter);
  if (amount) {
    list.push({
      label: amount.replace(/^of /, ""),
      without: { least: null, most: null },
    });
  }
  const hours = hourWords(filter);
  if (hours) {
    list.push({
      label: hours.replace(/^(on|at the|at) /, ""),
      without: { weekday: [], hour: [] },
    });
  }
  if (customer) list.push({ label: customer, without: { customer: null } });
  return list;
}
