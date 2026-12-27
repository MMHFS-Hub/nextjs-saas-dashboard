import { money } from "./format";
import type { ChangeKind, KeyFigures } from "./metrics";
import { CURRENT_MONTH, isoMonth, longMonth, monthName } from "./months";
import type { Action } from "./state";
import {
  PLANS,
  type AppState,
  type Invoice,
  type PlanId,
  type Role,
} from "./types";

export const CHANGE_LABELS: Record<ChangeKind, string> = {
  joined: "New customers",
  upgraded: "Upgrades",
  downgraded: "Downgrades",
  cancelled: "Cancellations",
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  viewer: "Viewer",
};

export const planName = (plan: PlanId | null) =>
  plan ? PLANS[plan].name : "No plan";

/** The month in one sentence. */
export function headline(month: number, figures: KeyFigures): string {
  const revenue = `${money(figures.revenue)} a month`;

  if (month === 0) return `The books open in ${longMonth(0)} with ${revenue}.`;

  // The year is only needed when it is not this year.
  const isThisYear = month > CURRENT_MONTH - 12;
  const name = isThisYear ? monthName(month) : longMonth(month);
  const change = money(Math.abs(figures.change));

  if (figures.change > 0) {
    return `In ${name}, revenue grew by ${change} to ${revenue}.`;
  }

  if (figures.change < 0) {
    return `In ${name}, revenue fell by ${change} to ${revenue}.`;
  }

  return `In ${name}, revenue stayed at ${revenue}.`;
}

export function describeChange(from: PlanId | null, to: PlanId | null): string {
  if (!from) return `Started on ${planName(to)}`;
  if (!to) return `Cancelled ${planName(from)}`;

  return `Moved from ${planName(from)} to ${planName(to)}`;
}

/** INV-2612-014: the year, the month and the number of the customer. */
export function invoiceNumber({ month, customerId }: Invoice): string {
  const yearAndMonth = isoMonth(month).slice(2).replace("-", "");

  return `INV-${yearAndMonth}-${customerId.slice(1)}`;
}

/** Says what an action does. Needs the state from before the action. */
export function describeAction(state: AppState, action: Action): string {
  switch (action.type) {
    case "changePlan": {
      const { company } = find(state.customers, action.customerId);

      return action.plan
        ? `${company} is now on the ${planName(action.plan)} plan.`
        : `The plan of ${company} is cancelled.`;
    }

    case "markPaid": {
      const invoice = find(state.invoices, action.invoiceId);
      return `${invoiceNumber(invoice)} is marked as paid.`;
    }

    case "changeRole": {
      const { name } = find(state.members, action.memberId);
      return `The role of ${name} is now ${ROLE_LABELS[action.role]}.`;
    }

    case "removeMember":
      return `${find(state.members, action.memberId).name} is removed from the team.`;

    case "invite":
      return `${action.email.trim()} is added to the team.`;

    case "renameCompany":
      return `The company is now called ${action.name.trim()}.`;
  }
}

function find<Item extends { id: string }>(items: Item[], id: string): Item {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Nothing found with the id ${id}`);

  return item;
}
