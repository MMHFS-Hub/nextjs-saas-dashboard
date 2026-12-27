import { describe, expect, it } from "vitest";
import { axisTicks, linePath } from "@/lib/chart";
import { toCsv } from "@/lib/csv";
import { money, share, shortMoney, signedMoney } from "@/lib/format";
import { matches, paginate, sortRows } from "@/lib/table";

describe("tables", () => {
  const rows = [
    { name: "Beta", price: 10 },
    { name: "alpha", price: 9 },
    { name: "Gamma", price: 100 },
  ];

  it("sorts numbers as numbers and names without caring about capitals", () => {
    const byPrice = sortRows(rows, (row) => row.price, "descending");
    const byName = sortRows(rows, (row) => row.name, "ascending");

    expect(byPrice.map((row) => row.price)).toEqual([100, 10, 9]);
    expect(byName.map((row) => row.name)).toEqual(["alpha", "Beta", "Gamma"]);
  });

  it("cuts pages and says what they show", () => {
    expect(paginate([1, 2, 3, 4, 5], 2, 2)).toEqual({
      rows: [3, 4],
      page: 2,
      pageCount: 3,
      from: 3,
      to: 4,
      total: 5,
    });
  });

  it("goes to the last page when a filter makes the list shorter", () => {
    expect(paginate([1, 2, 3], 9, 2)).toMatchObject({ rows: [3], page: 2 });
    expect(paginate([], 4, 2)).toMatchObject({ page: 1, from: 0, to: 0 });
  });

  it("finds rows by several words in any order", () => {
    expect(matches("dental harbor", ["Harbor Dental", "Sara"])).toBe(true);
    expect(matches("harbor omar", ["Harbor Dental", "Sara"])).toBe(false);
    expect(matches("", ["anything"])).toBe(true);
  });
});

describe("toCsv", () => {
  it("quotes commas, quotes and new lines", () => {
    expect(toCsv([{ name: 'A "B", C', note: "one\ntwo", price: 5 }])).toBe(
      'name,note,price\r\n"A ""B"", C","one\ntwo",5',
    );
  });

  it("does not let a spreadsheet run a formula from a name", () => {
    expect(toCsv([{ name: "=1+1" }])).toBe("name\r\n'=1+1");
  });

  it("is empty without rows", () => {
    expect(toCsv([])).toBe("");
  });
});

describe("charts", () => {
  it.each([
    [2_400_000, [0, 1_000_000, 2_000_000, 3_000_000]],
    [87, [0, 25, 50, 75, 100]],
    [0, [0, 1]],
  ])("puts round numbers on the axis for %d", (highest, ticks) => {
    expect(axisTicks(highest)).toEqual(ticks);
  });

  it("draws a line through the points", () => {
    expect(
      linePath([
        { x: 0, y: 10 },
        { x: 5.123, y: 2 },
      ]),
    ).toBe("M0 10L5.1 2");
  });
});

describe("numbers as text", () => {
  it("formats money and shares", () => {
    expect(money(1_245_00)).toBe("$1,245");
    expect(shortMoney(20_000_00)).toBe("$20K");
    expect(signedMoney(-310_00)).toBe("−$310");
    expect(signedMoney(0)).toBe("$0");
    expect(share(0.052)).toBe("5.2%");
  });
});
