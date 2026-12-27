import { COUNTRIES, METHODS, PLANS, REGIONS } from "../data/lists";
import {
  DAY,
  DAYS,
  MONTHS,
  MONTH_STARTS,
  minuteOf,
  WEEKDAYS,
} from "../data/calendar";
import type { Filter } from "../engine/filter";
import type { Arrangement, Colour } from "../engine/layout";

/**
 * Turns a question such as "failed bank transfers in Germany since October over
 * $100" into a filter. It knows a few hundred words and no more, and it says
 * which words it did not understand.
 */
export type Answer = {
  filter: Partial<Filter>;
  by?: Arrangement;
  colour?: Colour;
  /** Words that it does not know. */
  unknown: string[];
  /** How many words it did understand. */
  known: number;
};

type Sense =
  | {
      is: "status" | "plan" | "method" | "region" | "country" | "weekday";
      at: number[];
    }
  | { is: "hour"; at: number[] }
  | { is: "by"; value: Arrangement }
  | { is: "month"; at: number }
  | { is: "skip" };

const words = new Map<string, Sense>();
const learn = (sense: Sense, ...list: string[]) => {
  for (const word of list) words.set(word, sense);
};

learn(
  { is: "status", at: [0] },
  "paid",
  "successful",
  "succeeded",
  "collected",
);
learn({ is: "status", at: [1] }, "refunded", "refund", "refunds", "returned");
learn(
  { is: "status", at: [2] },
  "failed",
  "failing",
  "fail",
  "failures",
  "failure",
  "declined",
  "rejected",
  "errors",
);
PLANS.forEach((name, i) =>
  learn(
    { is: "plan", at: [i] },
    name.toLowerCase(),
    `${name.toLowerCase()}s`,
    `${name.toLowerCase()} plan`,
  ),
);
learn(
  { is: "method", at: [0] },
  "card",
  "cards",
  "credit card",
  "credit cards",
  "card payments",
);
learn(
  { is: "method", at: [1] },
  "bank",
  "banks",
  "bank transfer",
  "bank transfers",
  "transfer",
  "transfers",
  "wire",
);
learn(
  { is: "method", at: [2] },
  "wallet",
  "wallets",
  "mobile wallet",
  "mobile wallets",
  "mobile",
  "wallet payments",
);
COUNTRIES.forEach(({ name, people, code }, i) => {
  const sense: Sense = { is: "country", at: [i] };
  learn(sense, name.toLowerCase(), people, `${people}s`);
  // Codes that are also English words would only confuse.
  if (!["IN", "IT", "AT", "NO", "BE", "ID"].includes(code))
    learn(sense, code.toLowerCase());
});
learn(
  { is: "country", at: [COUNTRIES.findIndex(({ code }) => code === "US")] },
  "usa",
  "america",
  "states",
);
learn(
  { is: "country", at: [COUNTRIES.findIndex(({ code }) => code === "GB")] },
  "uk",
  "britain",
  "england",
  "great britain",
);
learn(
  { is: "country", at: [COUNTRIES.findIndex(({ code }) => code === "AE")] },
  "uae",
  "united arab emirates",
  "dubai",
);
learn(
  { is: "country", at: [COUNTRIES.findIndex(({ code }) => code === "KR")] },
  "korea",
);
learn({ is: "region", at: [0] }, "americas", "the americas", "latin america");
learn({ is: "region", at: [1] }, "europe", "european", "eu");
learn({ is: "region", at: [2] }, "asia", "asian");
learn(
  { is: "region", at: [3] },
  "africa",
  "african",
  "middle east",
  "africa and middle east",
);
learn({ is: "region", at: [4] }, "oceania");
WEEKDAYS.forEach((day, i) =>
  learn(
    { is: "weekday", at: [i] },
    day.toLowerCase(),
    `${day.toLowerCase()}s`,
    day.slice(0, 3).toLowerCase(),
  ),
);
learn({ is: "weekday", at: [5, 6] }, "weekend", "weekends", "the weekend");
learn(
  { is: "weekday", at: [0, 1, 2, 3, 4] },
  "weekday",
  "weekdays",
  "workdays",
);
learn(
  { is: "hour", at: [22, 23, 0, 1, 2, 3, 4, 5] },
  "night",
  "nights",
  "at night",
);
learn({ is: "hour", at: [6, 7, 8, 9, 10, 11] }, "morning", "mornings");
learn({ is: "hour", at: [12, 13, 14, 15, 16, 17] }, "afternoon", "afternoons");
learn({ is: "hour", at: [18, 19, 20, 21] }, "evening", "evenings");
MONTHS.forEach((name, i) =>
  learn(
    { is: "month", at: i },
    name.toLowerCase(),
    name.slice(0, 3).toLowerCase(),
  ),
);
learn({ is: "month", at: 8 }, "sept");

const BY: Record<string, Arrangement> = {
  time: "when",
  date: "when",
  day: "when",
  days: "when",
  week: "when",
  weeks: "when",
  month: "when",
  months: "when",
  when: "when",
  country: "where",
  countries: "where",
  map: "where",
  place: "where",
  region: "where",
  where: "where",
  amount: "amount",
  size: "amount",
  price: "amount",
  money: "amount",
  value: "amount",
  hour: "hour",
  hours: "hour",
  weekday: "hour",
  weekdays: "hour",
  plan: "plan",
  plans: "plan",
  loyalty: "loyalty",
  cohort: "loyalty",
  cohorts: "loyalty",
  age: "loyalty",
};
const COLOUR: Record<string, Colour> = {
  plan: "plan",
  plans: "plan",
  status: "status",
  result: "status",
  method: "method",
  methods: "method",
  region: "region",
  regions: "region",
  country: "region",
  countries: "region",
};
/** Small words that carry no meaning here. */
const SMALL = new Set(
  "a all an and any are at by customers did during for from how i in is it made many me much of on only or our over payment payments please show than that the their there these they to through us was we were what where which who with".split(
    " ",
  ),
);
SMALL.delete("us");

const MORE = new Set([
  "over",
  "above",
  "more than",
  "at least",
  "from",
  ">",
  ">=",
]);
const LESS = new Set([
  "under",
  "below",
  "less than",
  "at most",
  "up to",
  "<",
  "<=",
]);

/** "$1.5k", "100", "2,000 dollars" */
function amountIn(word: string): number | null {
  const match = word.match(/^\$?(\d[\d,]*(?:\.\d+)?)(k|m)?\$?$/);
  if (!match) return null;
  const value = Number(match[1].replaceAll(",", ""));
  const times = match[2] === "k" ? 1e3 : match[2] === "m" ? 1e6 : 1;
  return Math.round(value * times * 100);
}

const isDay = (word: string) => /^\d{1,2}(st|nd|rd|th)?$/.test(word);
const yearIn = (word?: string) =>
  word === "2025" || word === "2026" ? Number(word) : null;
const TODAY = DAYS * DAY;

export function ask(text: string): Answer {
  const list = text
    .toLowerCase()
    .replace(/[?!.;:"']+(?=\s|$)|["']/g, " ")
    .replace(/,(?!\d{3})/g, " ")
    .replace(/([<>]=?)/g, " $1 ")
    .split(/\s+/)
    .filter(Boolean);
  const answer: Answer = { filter: {}, unknown: [], known: 0 };
  const { filter } = answer;
  const add = (
    side:
      "status" | "plan" | "method" | "region" | "country" | "weekday" | "hour",
    at: number[],
  ) => {
    filter[side] = [...new Set([...(filter[side] ?? []), ...at])];
  };
  const range = (from: number, to: number) => {
    filter.from = Math.max(0, from);
    filter.to = Math.min(TODAY, to);
  };

  let i = 0;
  const phrase = (length: number) => list.slice(i, i + length).join(" ");
  const take = (length: number) => {
    i += length;
    answer.known += length;
  };

  /** A month, a year, a day or a time such as "last week", as minutes. */
  const period = (
    at: number,
  ): { from: number; to: number; used: number; closed?: true } | null => {
    const word = list[at];
    if (!word) return null;
    const year = yearIn(word);
    if (year)
      return { from: minuteOf(year, 0), to: minuteOf(year + 1, 0), used: 1 };
    if (word === "today") return { from: TODAY - DAY, to: TODAY, used: 1 };
    if (word === "yesterday")
      return { from: TODAY - 2 * DAY, to: TODAY - DAY, used: 1 };
    if (["last", "past", "this", "previous"].includes(word)) {
      const next = list[at + 1];
      const amount = Number(next);
      const unit = Number.isFinite(amount) ? list[at + 2] : next;
      const days = {
        day: 1,
        days: 1,
        week: 7,
        weeks: 7,
        month: 30,
        months: 30,
        quarter: 91,
        quarters: 91,
        year: 365,
        years: 365,
      }[unit ?? ""];
      if (!days) return null;
      const many = Number.isFinite(amount) ? amount : 1;
      return {
        from: TODAY - many * days * DAY,
        to: TODAY,
        used: Number.isFinite(amount) ? 3 : 2,
      };
    }
    const quarter = word.match(/^q([1-4])$/);
    if (quarter) {
      const other = yearIn(list[at + 1]);
      const start = (Number(quarter[1]) - 1) * 3;
      return {
        from: minuteOf(other ?? 2026, start),
        to: minuteOf(other ?? 2026, start + 3),
        used: other ? 2 : 1,
      };
    }
    // "14 to 16 october"
    if (isDay(word) && ["to", "until", "till", "and"].includes(list[at + 1])) {
      const month = words.get(list[at + 3] ?? "");
      if (isDay(list[at + 2] ?? "") && month?.is === "month") {
        const other = yearIn(list[at + 4]);
        const start = minuteOf(other ?? 2026, month.at, parseInt(word));
        const end = minuteOf(other ?? 2026, month.at, parseInt(list[at + 2]));
        // Both ends are named, so "from" adds nothing to it.
        return {
          from: start,
          to: end + DAY,
          used: other ? 5 : 4,
          closed: true,
        };
      }
    }
    // "14 october", "october 14", "october 2025", "october"
    const day = isDay(word) ? parseInt(word) : null;
    const month = words.get(day ? (list[at + 1] ?? "") : word);
    if (month?.is !== "month") return null;
    let used = day ? 2 : 1;
    let date = day;
    if (!date && isDay(list[at + 1] ?? "")) {
      date = parseInt(list[at + 1]);
      used++;
    }
    const other = yearIn(list[at + used]);
    if (other) used++;
    // Without a year it is the last one that has begun.
    const chosen = other ?? 2026;
    if (date && date <= 31) {
      const from = minuteOf(chosen, month.at, date);
      return { from, to: from + DAY, used };
    }
    const index = (chosen - 2025) * 12 + month.at;
    return { from: MONTH_STARTS[index], to: MONTH_STARTS[index + 1], used };
  };

  while (i < list.length) {
    const word = list[i];
    const two = phrase(2);

    if (
      word === "by" ||
      two === "group by" ||
      two === "sorted by" ||
      two === "arranged by"
    ) {
      const at = word === "by" ? 1 : 2;
      const by = BY[list[i + at]];
      if (by) {
        answer.by = by;
        take(at + 1);
        continue;
      }
    }
    if (
      word === "colour" ||
      word === "color" ||
      word === "coloured" ||
      word === "colored"
    ) {
      const at = list[i + 1] === "by" ? 2 : 1;
      const colour = COLOUR[list[i + at]];
      if (colour) {
        answer.colour = colour;
        take(at + 1);
        continue;
      }
    }
    if (word === "between") {
      const least = amountIn(list[i + 1] ?? "");
      const most = amountIn(list[i + 3] ?? "");
      if (least !== null && most !== null && list[i + 1].length > 0) {
        filter.least = Math.min(least, most);
        filter.most = Math.max(least, most);
        take(4);
        continue;
      }
      const a = period(i + 1);
      const b = a && period(i + 2 + a.used);
      if (a && b) {
        range(a.from, b.to);
        take(2 + a.used + b.used);
        continue;
      }
    }
    if (["since", "after", "from", "before", "until", "till"].includes(word)) {
      const a = period(i + 1);
      if (a) {
        const joint = list[i + 1 + a.used];
        const b =
          word === "from" && ["to", "until", "till"].includes(joint)
            ? period(i + 2 + a.used)
            : null;
        if (b) {
          range(a.from, b.to);
          take(2 + a.used + b.used);
        } else {
          if (a.closed) range(a.from, a.to);
          else if (word === "since" || word === "from")
            range(a.from, filter.to ?? TODAY);
          else if (word === "after") range(a.to, filter.to ?? TODAY);
          else range(filter.from ?? 0, word === "before" ? a.from : a.to);
          take(1 + a.used);
        }
        continue;
      }
    }
    const compare = MORE.has(two) || LESS.has(two) ? two : word;
    if (MORE.has(compare) || LESS.has(compare)) {
      const length = compare === two ? 2 : 1;
      const cents = amountIn(list[i + length] ?? "");
      if (cents !== null) {
        if (MORE.has(compare)) filter.least = cents;
        else filter.most = cents;
        take(length + 1);
        if (list[i] === "dollars" || list[i] === "dollar" || list[i] === "usd")
          take(1);
        continue;
      }
    }
    const when = period(i);
    if (when) {
      range(when.from, when.to);
      take(when.used);
      continue;
    }

    // The longest name wins: "south korea" before "south".
    let found = false;
    for (const length of [4, 3, 2, 1]) {
      if (i + length > list.length) continue;
      const sense = words.get(phrase(length));
      if (
        !sense ||
        sense.is === "month" ||
        sense.is === "by" ||
        sense.is === "skip"
      )
        continue;
      add(sense.is, sense.at);
      take(length);
      found = true;
      break;
    }
    if (found) continue;

    if (
      word === "biggest" ||
      word === "largest" ||
      word === "big" ||
      word === "large"
    ) {
      filter.least = 500_00;
      answer.by ??= "amount";
      take(1);
      continue;
    }
    if (!SMALL.has(word)) answer.unknown.push(word);
    i++;
  }
  return answer;
}

/** Words to offer while somebody types. */
export const EXAMPLES = [
  "failed bank transfers in Germany since October",
  "refunds in June 2026 by country",
  "Enterprise over $1,000 by hour",
  "wallets in Brazil by loyalty",
];

/** Everything that can follow the letters that are already there. */
const OFFERS = [
  "failed",
  "refunded",
  "paid",
  ...PLANS,
  ...METHODS,
  ...COUNTRIES.map(({ name }) => name),
  ...REGIONS,
  ...MONTHS,
  "weekends",
  "at night",
  "last week",
  "last 30 days",
  "over $500",
  "under $50",
  "by country",
  "by hour",
  "by amount",
  "by plan",
  "by loyalty",
  "colour by status",
  "colour by region",
];

export function offers(text: string) {
  const start = text.match(/[^\s]*$/)?.[0].toLowerCase() ?? "";
  if (start.length < 2) return [];
  return OFFERS.filter((offer) => {
    const low = offer.toLowerCase();
    return (
      low !== start && low.split(" ").some((part) => part.startsWith(start))
    );
  }).slice(0, 5);
}
