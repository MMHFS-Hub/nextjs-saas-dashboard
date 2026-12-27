"use client";

import { useSyncExternalStore } from "react";
import { EVERYTHING, type Filter } from "../engine/filter";
import {
  ARRANGEMENTS,
  COLOURS,
  type Arrangement,
  type Colour,
} from "../engine/layout";
import { END } from "../data/calendar";

/** What is on the screen. All of it is in the address, so a link brings it back. */
export type View = {
  filter: Filter;
  by: Arrangement;
  colour: Colour;
};

export const FIRST: View = { filter: EVERYTHING, by: "when", colour: "plan" };

const LISTS = [
  "plan",
  "status",
  "method",
  "region",
  "country",
  "weekday",
  "hour",
] as const;
const NUMBERS = ["least", "most", "customer"] as const;

export function toQuery({ filter, by, colour }: View) {
  const query = new URLSearchParams();
  if (by !== FIRST.by) query.set("by", by);
  if (colour !== FIRST.colour) query.set("colour", colour);
  if (filter.from > 0) query.set("from", String(filter.from));
  if (filter.to < END) query.set("to", String(filter.to));
  for (const name of LISTS) {
    if (filter[name].length) query.set(name, filter[name].join("."));
  }
  for (const name of NUMBERS) {
    const value = filter[name];
    if (value !== null) query.set(name, String(value));
  }
  return query.toString();
}

const LIMITS = {
  plan: 4,
  status: 3,
  method: 3,
  region: 5,
  country: 41,
  weekday: 7,
  hour: 24,
};

/** Reads an address. Anything that makes no sense is left out. */
export function fromQuery(text: string): View {
  const query = new URLSearchParams(text);
  const number = (name: string) => {
    const value = query.get(name);
    return value !== null && /^\d{1,9}$/.test(value) ? Number(value) : null;
  };
  const filter: Filter = { ...EVERYTHING };
  for (const name of LISTS) {
    const list = (query.get(name) ?? "")
      .split(".")
      .filter((part) => /^\d{1,2}$/.test(part))
      .map(Number)
      .filter((value) => value < LIMITS[name]);
    filter[name] = [...new Set(list)];
  }
  for (const name of NUMBERS) filter[name] = number(name);
  const from = number("from") ?? 0;
  const to = number("to") ?? END;
  if (from < to && to <= END) Object.assign(filter, { from, to });
  const by = query.get("by") as Arrangement;
  const colour = query.get("colour") as Colour;
  return {
    filter,
    by: ARRANGEMENTS.includes(by) ? by : FIRST.by,
    colour: COLOURS.includes(colour) ? colour : FIRST.colour,
  };
}

let view: View | null = null;
const listeners = new Set<() => void>();

function current() {
  view ??= fromQuery(window.location.search);
  return view;
}

function subscribe(listener: () => void) {
  if (!listeners.size) {
    // Somebody may have come here through a link with a question in it.
    view = fromQuery(window.location.search);
    window.addEventListener("popstate", back);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("popstate", back);
  };
}

function back() {
  view = fromQuery(window.location.search);
  listeners.forEach((listener) => listener());
}

export const useView = () =>
  useSyncExternalStore(subscribe, current, () => FIRST);

/**
 * Changes the picture.
 * @param step false while something is dragged, so that "back" skips the way there
 */
export function setView(change: Partial<View>, step = true) {
  const next = { ...current(), ...change };
  const query = toQuery(next);
  view = next;
  const address = query ? `?${query}` : window.location.pathname;
  if (step) window.history.pushState(null, "", address);
  else window.history.replaceState(null, "", address);
  listeners.forEach((listener) => listener());
}

export const setFilter = (change: Partial<Filter>, step = true) =>
  setView({ filter: { ...current().filter, ...change } }, step);
