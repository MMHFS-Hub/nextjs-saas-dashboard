import { describe, expect, it } from "vitest";
import { ask, EXAMPLES, offers } from "@/lib/ask/ask";
import { COUNTRIES } from "@/lib/data/lists";
import { DAY, END, minuteOf } from "@/lib/data/calendar";

const country = (code: string) =>
  COUNTRIES.findIndex((one) => one.code === code);

describe("a question", () => {
  it("knows results, ways to pay and countries", () => {
    const { filter, unknown } = ask("failed bank transfers in Germany?");
    expect(filter).toEqual({
      status: [2],
      method: [1],
      country: [country("DE")],
    });
    expect(unknown).toEqual([]);
  });

  it("knows a month without its year", () => {
    const { filter } = ask("refunds since October");
    expect(filter.from).toBe(minuteOf(2026, 9));
    expect(filter.to).toBe(END);
  });

  it("knows a range of days", () => {
    const { filter } = ask("payments from 14 to 16 october 2026");
    expect(filter.from).toBe(minuteOf(2026, 9, 14));
    expect(filter.to).toBe(minuteOf(2026, 9, 16) + DAY);
  });

  it("knows amounts", () => {
    expect(ask("over $1,000").filter.least).toBe(1000_00);
    expect(ask("under 1.5k").filter.most).toBe(1500_00);
    const { least, most } = ask("between $50 and $20").filter;
    expect([least, most]).toEqual([20_00, 50_00]);
  });

  it("knows how to arrange and to colour", () => {
    const { by, colour, filter } = ask(
      "cards at night by country colour by result",
    );
    expect(by).toBe("where");
    expect(colour).toBe("status");
    expect(filter.hour).toEqual([22, 23, 0, 1, 2, 3, 4, 5]);
  });

  it("takes the longest name", () => {
    expect(ask("south korea").filter.country).toEqual([country("KR")]);
    expect(ask("united kingdom").filter.country).toEqual([country("GB")]);
  });

  it("says which words it does not know", () => {
    const { unknown, known } = ask("bananas in France");
    expect(unknown).toEqual(["bananas"]);
    expect(known).toBeGreaterThan(0);
  });

  it.each(EXAMPLES)("understands its own example: %s", (example) => {
    expect(ask(example).unknown).toEqual([]);
  });
});

it("offers words that can follow", () => {
  expect(offers("failed ger")).toContain("Germany");
  expect(offers("x")).toEqual([]);
});
