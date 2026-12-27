/** Months are plain numbers: 0 is January 2025. That keeps the maths simple. */
const FIRST_YEAR = 2025;

export const CURRENT_MONTH = 23;
export const MONTHS = Array.from(
  { length: CURRENT_MONTH + 1 },
  (_, month) => month,
);

const toDate = (month: number) => new Date(Date.UTC(FIRST_YEAR, month, 1));

const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });

const short = formatter({ month: "short" });
const name = formatter({ month: "long" });
const long = formatter({ month: "long", year: "numeric" });

/** "Dec" */
export const shortMonth = (month: number) => short.format(toDate(month));

/** "December" */
export const monthName = (month: number) => name.format(toDate(month));

/** "December 2026" */
export const longMonth = (month: number) => long.format(toDate(month));

/** "2026-12" */
export const isoMonth = (month: number) =>
  toDate(month).toISOString().slice(0, 7);
