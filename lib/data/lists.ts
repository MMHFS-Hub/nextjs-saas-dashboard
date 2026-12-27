/** The words behind the numbers in the columns. A payment only keeps an index. */

export const PLANS = ["Starter", "Team", "Business", "Enterprise"] as const;
export const STATUSES = ["Paid", "Refunded", "Failed"] as const;
export const METHODS = ["Card", "Bank transfer", "Mobile wallet"] as const;
export const REGIONS = [
  "Americas",
  "Europe",
  "Asia",
  "Africa and Middle East",
  "Oceania",
] as const;

export const PAID = 0;
export const REFUNDED = 1;
export const FAILED = 2;

export type Country = {
  code: string;
  name: string;
  /** For questions such as "failed german cards". */
  people: string;
  region: number;
  /** Latitude and longitude of the middle. */
  at: [number, number];
  /** Hours ahead of UTC. */
  zone: number;
  /** Part of all new customers, in thousandths. */
  share: number;
  /** Parts of its customers who pay by bank transfer and by wallet. */
  bank: number;
  wallet: number;
  /** The shop opened here on this day of the data. */
  from?: number;
};

const row = (
  code: string,
  name: string,
  people: string,
  region: number,
  at: [number, number],
  zone: number,
  share: number,
  bank: number,
  wallet: number,
  from?: number,
): Country => ({
  code,
  name,
  people,
  region,
  at,
  zone,
  share,
  bank,
  wallet,
  from,
});

export const COUNTRIES: Country[] = [
  row("US", "United States", "american", 0, [39, -98], -6, 262, 0.05, 0.05),
  row("CA", "Canada", "canadian", 0, [54, -102], -5, 38, 0.08, 0.04),
  row("MX", "Mexico", "mexican", 0, [23, -102], -6, 20, 0.14, 0.22),
  row("BR", "Brazil", "brazilian", 0, [-11, -53], -3, 74, 0.16, 0.62, 181),
  row("AR", "Argentina", "argentinian", 0, [-35, -65], -3, 9, 0.12, 0.38),
  row("CO", "Colombia", "colombian", 0, [4, -73], -5, 9, 0.18, 0.34),
  row("CL", "Chile", "chilean", 0, [-31, -71], -4, 7, 0.16, 0.24),
  row("GB", "United Kingdom", "british", 1, [54, -2], 0, 82, 0.12, 0.08),
  row("DE", "Germany", "german", 1, [51, 10], 1, 71, 0.52, 0.1),
  row("FR", "France", "french", 1, [46.5, 2.5], 1, 44, 0.18, 0.09),
  row("NL", "Netherlands", "dutch", 1, [52.3, 5.5], 1, 33, 0.56, 0.05),
  row("ES", "Spain", "spanish", 1, [40, -4], 1, 25, 0.16, 0.18),
  row("IT", "Italy", "italian", 1, [42.8, 12.8], 1, 23, 0.2, 0.14),
  row("SE", "Sweden", "swedish", 1, [62, 15], 1, 17, 0.2, 0.22),
  row("NO", "Norway", "norwegian", 1, [61, 9], 1, 9, 0.18, 0.2),
  row("DK", "Denmark", "danish", 1, [56, 9.5], 1, 10, 0.14, 0.24),
  row("FI", "Finland", "finnish", 1, [64, 26], 2, 7, 0.34, 0.12),
  row("PL", "Poland", "polish", 1, [52, 19.4], 1, 18, 0.4, 0.26),
  row("AT", "Austria", "austrian", 1, [47.6, 14.1], 1, 13, 0.5, 0.06),
  row("CH", "Switzerland", "swiss", 1, [46.8, 8.2], 1, 14, 0.34, 0.18),
  row("BE", "Belgium", "belgian", 1, [50.6, 4.6], 1, 10, 0.4, 0.06),
  row("IE", "Ireland", "irish", 1, [53.2, -8], 0, 11, 0.1, 0.08),
  row("PT", "Portugal", "portuguese", 1, [39.6, -8], 0, 7, 0.3, 0.24),
  row("IN", "India", "indian", 2, [22, 79], 5.5, 58, 0.1, 0.66),
  row("PK", "Pakistan", "pakistani", 2, [30, 69.4], 5, 24, 0.24, 0.48),
  row("BD", "Bangladesh", "bangladeshi", 2, [24, 90], 6, 9, 0.16, 0.6),
  row("ID", "Indonesia", "indonesian", 2, [-2.5, 118], 7, 40, 0.2, 0.64, 181),
  row("MY", "Malaysia", "malaysian", 2, [4, 102], 8, 11, 0.34, 0.36),
  row("SG", "Singapore", "singaporean", 2, [1.4, 103.8], 8, 15, 0.16, 0.26),
  row("VN", "Vietnam", "vietnamese", 2, [16, 108], 7, 11, 0.24, 0.5),
  row("JP", "Japan", "japanese", 2, [36.5, 138], 9, 36, 0.22, 0.16),
  row("KR", "South Korea", "korean", 2, [36.5, 127.8], 9, 22, 0.1, 0.44),
  row("TR", "Turkey", "turkish", 3, [39, 35], 3, 15, 0.16, 0.14),
  row("AE", "Emirates", "emirati", 3, [24, 54], 4, 17, 0.1, 0.2),
  row("SA", "Saudi Arabia", "saudi", 3, [24, 45], 3, 14, 0.12, 0.3),
  row("EG", "Egypt", "egyptian", 3, [27, 30], 2, 9, 0.12, 0.46),
  row("NG", "Nigeria", "nigerian", 3, [9.6, 8], 1, 15, 0.44, 0.22),
  row("KE", "Kenya", "kenyan", 3, [0.5, 38], 3, 9, 0.08, 0.78),
  row("ZA", "South Africa", "south african", 3, [-29, 24], 2, 13, 0.24, 0.16),
  row("AU", "Australia", "australian", 4, [-25, 134], 10, 38, 0.1, 0.1),
  row("NZ", "New Zealand", "new zealander", 4, [-42, 173], 12, 9, 0.12, 0.08),
];

/** The region of every country, for quick loops. */
export const REGION_OF = Uint8Array.from(COUNTRIES, ({ region }) => region);
