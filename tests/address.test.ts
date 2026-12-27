import { expect, it } from "vitest";
import { DAY, END } from "@/lib/data/calendar";
import { EVERYTHING } from "@/lib/engine/filter";
import { FIRST, fromQuery, toQuery, type View } from "@/lib/view/state";
import {
  ALL_PEOPLE,
  peopleFromQuery,
  peopleToQuery,
} from "@/lib/view/people-state";

it("keeps the address short while nothing is chosen", () => {
  expect(toQuery(FIRST)).toBe("");
  expect(peopleToQuery(ALL_PEOPLE)).toBe("");
});

it("brings everything back from a link", () => {
  const view: View = {
    by: "where",
    colour: "status",
    filter: {
      ...EVERYTHING,
      from: 30 * DAY,
      to: 60 * DAY,
      plan: [1, 2],
      country: [4],
      hour: [22, 23],
      least: 5_00,
      customer: 77,
    },
  };
  expect(fromQuery(toQuery(view))).toEqual(view);

  const people = {
    ...ALL_PEOPLE,
    search: "north & co",
    plan: [3],
    state: [1],
    sort: "since" as const,
    up: true,
    who: 12,
  };
  expect(peopleFromQuery(peopleToQuery(people))).toEqual(people);
});

it("leaves out what makes no sense", () => {
  expect(fromQuery("by=nowhere&plan=9.1.x&from=900&to=20&least=abc")).toEqual({
    ...FIRST,
    filter: { ...EVERYTHING, plan: [1] },
  });
  expect(fromQuery(`from=0&to=${END * 9}`).filter.to).toBe(END);
  expect(peopleFromQuery("sort=evil&who=-3&country=99")).toEqual(ALL_PEOPLE);
});
