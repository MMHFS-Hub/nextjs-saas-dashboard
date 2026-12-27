const exact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

/** 124500 -> "$1,245" */
export const money = (cents: number) => exact.format(cents / 100);

/** 2000000 -> "$20K", for the axis of a chart */
export const shortMoney = (cents: number) => compact.format(cents / 100);

/** -31000 -> "−$310" */
export function signedMoney(cents: number): string {
  const sign = cents > 0 ? "+" : cents < 0 ? "−" : "";

  return sign + money(Math.abs(cents));
}

/** 0.052 -> "5.2%" */
export const share = (value: number) => percent.format(value);
