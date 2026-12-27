/** Round numbers for an axis from 0 up to at least the highest value. */
export function axisTicks(highest: number, count = 4): number[] {
  if (highest <= 0) return [0, 1];

  const rough = highest / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].find((size) => size * power >= rough)! * power;
  const steps = Math.ceil(highest / step);

  return Array.from({ length: steps + 1 }, (_, index) => index * step);
}

export type Point = { x: number; y: number };

export function linePath(points: Point[]): string {
  return points
    .map(({ x, y }, index) => `${index ? "L" : "M"}${round(x)} ${round(y)}`)
    .join("");
}

const round = (value: number) => Math.round(value * 10) / 10;
