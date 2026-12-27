import { CURRENT_MONTH } from "./months";
import { planAt } from "./metrics";
import {
  PLANS,
  type AppState,
  type Customer,
  type Invoice,
  type Member,
  type PlanChange,
  type PlanId,
} from "./types";

/**
 * Sample data. It is made with a fixed start number, so every visitor sees the
 * same companies, and the server and the browser always agree.
 */
export function createDemoState(): AppState {
  const customers = createCustomers();

  return {
    company: "Example Inc.",
    customers,
    invoices: createInvoices(customers),
    members: MEMBERS,
  };
}

const MEMBERS: Member[] = [
  {
    id: "m1",
    name: "Muhammad Hammad",
    email: "hammad@example.com",
    role: "owner",
  },
  { id: "m2", name: "Ayesha Khan", email: "ayesha@example.com", role: "admin" },
  { id: "m3", name: "Jonas Weber", email: "jonas@example.com", role: "viewer" },
];

const FIRST =
  "Harbor Northlight Juniper Copperline Bluebird Maple Granite Sunrise Fernhill Oakdale Silver Meadow Lantern Cedar Willow Summit Riverside Marble Clover Beacon Amber Pinecone Skyline Orchard Pebble".split(
    " ",
  );
const SECOND =
  "Dental|Studio|Logistics|Bakery|Fitness|Legal|Travel|Clinic|Homes|Coffee|Media|Foods|Tutors|Repairs|Books".split(
    "|",
  );
const PEOPLE =
  "Sara Malik|Omar Haddad|Lina Novak|Tom Becker|Priya Nair|Diego Ruiz|Emma Clarke|Yusuf Demir|Chloe Martin|Ali Raza|Noah Jensen|Mei Tanaka|Fatima Noor|Lucas Moreau|Hana Kim|Bilal Ahmed|Olga Petrova|Sam Okafor|Ines Costa|Adam Novak".split(
    "|",
  );
const COUNTRIES =
  "United States|United Kingdom|Germany|Pakistan|Canada|Spain|Netherlands|Australia|United Arab Emirates".split(
    "|",
  );

const CUSTOMER_COUNT = 260;
const START_CUSTOMERS = 70;

function createCustomers(): Customer[] {
  const random = createRandom(2026);
  const pick = <T>(list: readonly T[]) =>
    list[Math.floor(random() * list.length)];

  return Array.from({ length: CUSTOMER_COUNT }, (_, index) => {
    // 7 and 11 share no factor with the list lengths, so no name comes twice.
    const company = `${FIRST[(index * 7) % FIRST.length]} ${
      SECOND[(index * 11 + Math.floor(index / 75)) % SECOND.length]
    }`;
    const contact = pick(PEOPLE);
    const [firstName] = contact.toLowerCase().split(" ");

    return {
      id: `c${String(index + 1).padStart(3, "0")}`,
      company,
      contact,
      email: `${firstName}@${company.toLowerCase().replace(" ", "-")}.example`,
      country: pick(COUNTRIES),
      history: createHistory(index, random),
    };
  });
}

function createHistory(index: number, random: () => number): PlanChange[] {
  const joined =
    index < START_CUSTOMERS
      ? 0
      : Math.round(
          (CURRENT_MONTH * (index - START_CUSTOMERS + 1)) /
            (CUSTOMER_COUNT - START_CUSTOMERS),
        );

  const start = random();
  let plan: PlanId =
    start < 0.5 ? "starter" : start < 0.87 ? "team" : "business";
  const history: PlanChange[] = [{ month: joined, plan }];

  for (let month = joined + 1; month <= CURRENT_MONTH; month += 1) {
    const chance = random();

    if (chance < 0.014) {
      history.push({ month, plan: null });
      break;
    }

    if (chance < 0.032 && plan !== "business") {
      plan = plan === "starter" ? "team" : "business";
      history.push({ month, plan });
    } else if (chance > 0.994 && plan !== "starter") {
      plan = plan === "business" ? "team" : "starter";
      history.push({ month, plan });
    }
  }

  return history;
}

function createInvoices(customers: Customer[]): Invoice[] {
  const random = createRandom(7);
  const invoices: Invoice[] = [];

  for (let month = CURRENT_MONTH; month > CURRENT_MONTH - 3; month -= 1) {
    for (const customer of customers) {
      const plan = planAt(customer, month);
      if (!plan) continue;

      const chance = random();
      const isCurrent = month === CURRENT_MONTH;

      invoices.push({
        id: `${month}-${customer.id}`,
        customerId: customer.id,
        month,
        amount: PLANS[plan].price,
        status: isCurrent
          ? chance < 0.82
            ? "paid"
            : "open"
          : chance < 0.975
            ? "paid"
            : "overdue",
      });
    }
  }

  return invoices;
}

/** Mulberry32: a small generator that always gives the same row of numbers. */
function createRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
