export type Direction = "ascending" | "descending";

export function sortRows<Row>(
  rows: Row[],
  getValue: (row: Row) => string | number,
  direction: Direction,
): Row[] {
  const factor = direction === "ascending" ? 1 : -1;

  return rows.toSorted((a, b) => {
    const left = getValue(a);
    const right = getValue(b);

    const order =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right));

    return order * factor;
  });
}

export type Page<Row> = {
  rows: Row[];
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
};

/** A page that does not exist (any more) becomes the nearest one that does. */
export function paginate<Row>(
  rows: Row[],
  wantedPage: number,
  size: number,
): Page<Row> {
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(Math.max(1, wantedPage), pageCount);
  const start = (page - 1) * size;
  const visible = rows.slice(start, start + size);

  return {
    rows: visible,
    page,
    pageCount,
    from: visible.length === 0 ? 0 : start + 1,
    to: start + visible.length,
    total: rows.length,
  };
}

/** True when every word of the search is somewhere in the texts. */
export function matches(search: string, texts: string[]): boolean {
  const text = texts.join(" ").toLowerCase();

  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
