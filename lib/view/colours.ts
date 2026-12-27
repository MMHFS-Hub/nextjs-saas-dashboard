import type { Colour } from "../engine/layout";
import type { Facet } from "../engine/filter";

/**
 * Rice, chickpeas, red lentils, mung beans and kidney beans. The order matters:
 * colours that lie next to each other stay different for people who see red and
 * green alike.
 */
export const PULSES = ["#f0e6cc", "#f0a91f", "#e8603a", "#2f8f83", "#9a7be0"];

const parts = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];

export const COLOUR_LIST = PULSES.flatMap(parts);
export const CLOTH = parts("#161b36");

/** The list whose names explain the colours. */
export const FACET_OF: Record<Colour, Facet> = {
  plan: "plan",
  status: "status",
  method: "method",
  region: "country",
};
export const COLOUR_OF: Record<Facet, Colour> = {
  plan: "plan",
  status: "status",
  method: "method",
  country: "region",
};
