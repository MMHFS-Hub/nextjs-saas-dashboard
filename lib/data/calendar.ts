/** Time in the data is counted in minutes since the first of January 2025, UTC. */

export const START = Date.UTC(2025, 0, 1);
export const DAY = 1440;
export const DAYS = 730;
export const END = DAYS * DAY;
/** The first of January 2025 was a Wednesday. Weeks start on Monday. */
export const FIRST_WEEKDAY = 2;

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const dateOf = (minute: number) => new Date(START + minute * 60_000);

export const minuteOf = (year: number, month: number, day = 1) =>
  Math.round((Date.UTC(year, month, day) - START) / 60_000);

/** Which month of the data a day is in, 0 to 23. */
export const MONTH_OF_DAY = Uint8Array.from({ length: DAYS + 1 }, (_, day) => {
  const date = dateOf(day * DAY);
  return (date.getUTCFullYear() - 2025) * 12 + date.getUTCMonth();
});

/** The first minute of every month, and the end. */
export const MONTH_STARTS = Array.from({ length: 25 }, (_, i) =>
  minuteOf(2025, i),
);

/** "14 October 2026" */
export function dayName(minute: number, year = true) {
  const date = dateOf(minute);
  const text = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
  return year ? `${text} ${date.getUTCFullYear()}` : text;
}

/** "14 to 16 October 2026". The end is not part of the range. */
export function rangeName(from: number, to: number) {
  const last = to - 1;
  if (Math.floor(from / DAY) === Math.floor(last / DAY)) return dayName(from);
  const a = dateOf(from);
  const b = dateOf(last);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  if (sameYear && a.getUTCMonth() === b.getUTCMonth()) {
    const whole = a.getUTCDate() === 1 && dateOf(to).getUTCDate() === 1;
    if (whole && to % DAY === 0) {
      return `${MONTHS[a.getUTCMonth()]} ${a.getUTCFullYear()}`;
    }
    return `${a.getUTCDate()} to ${dayName(last)}`;
  }
  return `${dayName(from, !sameYear)} to ${dayName(last)}`;
}
