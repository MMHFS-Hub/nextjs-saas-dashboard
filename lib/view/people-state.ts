import { COUNTRIES, PLANS } from "../data/lists";
import { SORTS, type Sort } from "../engine/people";

/** What the page with the customers shows. All of it is in the address. */
export type PeopleView = {
  search: string;
  plan: number[];
  country: number[];
  /** 0 still pays, 1 has left. */
  state: number[];
  sort: Sort;
  up: boolean;
  /** The customer whose page is open. */
  who: number | null;
};

export const ALL_PEOPLE: PeopleView = {
  search: "",
  plan: [],
  country: [],
  state: [],
  sort: "paid",
  up: false,
  who: null,
};

const LISTS = { plan: PLANS.length, country: COUNTRIES.length, state: 2 };
type List = keyof typeof LISTS;

export function peopleToQuery(view: PeopleView) {
  const query = new URLSearchParams();
  if (view.search.trim()) query.set("search", view.search.trim());
  for (const name of Object.keys(LISTS) as List[]) {
    if (view[name].length) query.set(name, view[name].join("."));
  }
  if (view.sort !== ALL_PEOPLE.sort || view.up) {
    query.set("sort", `${view.sort}${view.up ? ".up" : ""}`);
  }
  if (view.who !== null) query.set("who", String(view.who));
  return query.toString();
}

/** Anything that makes no sense is left out. */
export function peopleFromQuery(text: string): PeopleView {
  const query = new URLSearchParams(text);
  const list = (name: List) => [
    ...new Set(
      (query.get(name) ?? "")
        .split(".")
        .filter((part) => /^\d{1,2}$/.test(part))
        .map(Number)
        .filter((value) => value < LISTS[name]),
    ),
  ];
  const [sort, way] = (query.get("sort") ?? "").split(".");
  const known = SORTS.includes(sort as Sort);
  const who = query.get("who");
  return {
    search: (query.get("search") ?? "").slice(0, 60),
    plan: list("plan"),
    country: list("country"),
    state: list("state"),
    sort: known ? (sort as Sort) : ALL_PEOPLE.sort,
    up: known && way === "up",
    who: who && /^\d{1,6}$/.test(who) ? Number(who) : null,
  };
}
