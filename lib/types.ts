export const PLANS = {
  starter: { name: "Starter", price: 29_00 },
  team: { name: "Team", price: 99_00 },
  business: { name: "Business", price: 249_00 },
} as const;

export type PlanId = keyof typeof PLANS;

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/** One change of a subscription. A plan of null means it was cancelled. */
export type PlanChange = { month: number; plan: PlanId | null };

export type Customer = {
  id: string;
  company: string;
  contact: string;
  email: string;
  country: string;
  /** Oldest change first. The first entry is the day the customer joined. */
  history: PlanChange[];
};

export type InvoiceStatus = "paid" | "open" | "overdue";

export type Invoice = {
  id: string;
  customerId: string;
  month: number;
  /** In cents. */
  amount: number;
  status: InvoiceStatus;
};

export const ROLES = {
  owner: "Can do everything, and can close the account",
  admin: "Can change customers, invoices and the team",
  viewer: "Can look at everything, but change nothing",
} as const;

export type Role = keyof typeof ROLES;

export type Member = { id: string; name: string; email: string; role: Role };

export type AppState = {
  company: string;
  customers: Customer[];
  invoices: Invoice[];
  members: Member[];
};
