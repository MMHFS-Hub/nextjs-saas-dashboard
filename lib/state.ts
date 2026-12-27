import { planAt } from "./metrics";
import { CURRENT_MONTH } from "./months";
import type { AppState, Customer, PlanId, Role } from "./types";

export type Action =
  | { type: "changePlan"; customerId: string; plan: PlanId | null }
  | { type: "markPaid"; invoiceId: string }
  | { type: "changeRole"; memberId: string; role: Role }
  | { type: "removeMember"; memberId: string }
  | { type: "invite"; email: string; role: Role }
  | { type: "renameCompany"; name: string };

/** Returns the same object when an action is not allowed or changes nothing. */
export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "changePlan":
      return {
        ...state,
        customers: state.customers.map((customer) =>
          customer.id === action.customerId
            ? changePlan(customer, action.plan)
            : customer,
        ),
      };

    case "markPaid":
      return {
        ...state,
        invoices: state.invoices.map((invoice) =>
          invoice.id === action.invoiceId
            ? { ...invoice, status: "paid" }
            : invoice,
        ),
      };

    case "changeRole":
      if (action.role !== "owner" && isLastOwner(state, action.memberId)) {
        return state;
      }

      return {
        ...state,
        members: state.members.map((member) =>
          member.id === action.memberId
            ? { ...member, role: action.role }
            : member,
        ),
      };

    case "removeMember":
      if (isLastOwner(state, action.memberId)) return state;

      return {
        ...state,
        members: state.members.filter(({ id }) => id !== action.memberId),
      };

    case "invite": {
      const email = cleanEmail(action.email);
      if (inviteProblem(state, email)) return state;

      return {
        ...state,
        members: [
          ...state.members,
          { id: email, name: email, email, role: action.role },
        ],
      };
    }

    case "renameCompany": {
      const company = action.name.trim();
      return company ? { ...state, company } : state;
    }

    default:
      // An older version of the demo may have saved something else.
      return state;
  }
}

/** An account always needs someone who can manage it. */
export function isLastOwner(state: AppState, memberId: string): boolean {
  const owners = state.members.filter(({ role }) => role === "owner");

  return owners.length === 1 && owners[0].id === memberId;
}

/** Says why an address can't be invited. Undefined means that it can. */
export function inviteProblem(
  state: AppState,
  input: string,
): string | undefined {
  const email = cleanEmail(input);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "Enter an email address, for example name@example.com.";
  }

  if (state.members.some((member) => member.email === email)) {
    return "This person is already in the team.";
  }
}

const cleanEmail = (input: string) => input.trim().toLowerCase();

/** A change counts from this month on. A second one replaces the first. */
function changePlan(customer: Customer, plan: PlanId | null): Customer {
  const earlier = customer.history.filter(({ month }) => month < CURRENT_MONTH);
  const planBefore = planAt({ ...customer, history: earlier }, CURRENT_MONTH);

  return {
    ...customer,
    history:
      planBefore === plan
        ? earlier
        : [...earlier, { month: CURRENT_MONTH, plan }],
  };
}
