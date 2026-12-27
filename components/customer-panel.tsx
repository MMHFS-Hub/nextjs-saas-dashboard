"use client";

import { useState, type FormEvent } from "react";
import { money, signedMoney } from "@/lib/format";
import { planAt, priceOf } from "@/lib/metrics";
import { CURRENT_MONTH, longMonth } from "@/lib/months";
import { dispatch, useStore } from "@/lib/store";
import { describeChange, invoiceNumber } from "@/lib/text";
import { PLAN_IDS, PLANS, type PlanId } from "@/lib/types";
import { InvoiceStatusText } from "./invoice-status";

type Props = { customerId: string; onClose: () => void };

/** Outside the component, so React runs it once: when the dialog appears. */
const openDialog = (dialog: HTMLDialogElement | null) => dialog?.showModal();

export function CustomerPanel({ customerId, onClose }: Props) {
  const { state } = useStore();
  const customer = state.customers.find(({ id }) => id === customerId);
  const currentPlan = customer ? planAt(customer, CURRENT_MONTH) : null;
  const [plan, setPlan] = useState<PlanId | null>(currentPlan);

  if (!customer) return null;

  const invoices = state.invoices.filter(
    (invoice) => invoice.customerId === customerId,
  );

  function changePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.closest("dialog")?.close();
    dispatch({ type: "changePlan", customerId, plan });
  }

  return (
    <dialog
      ref={openDialog}
      onClose={onClose}
      // The dialog has no padding, so a click on itself is one on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      aria-labelledby="customer-name"
      className="ml-auto h-dvh max-h-none w-full max-w-md bg-paper text-ink backdrop:bg-black/50"
    >
      <div className="grid min-h-full content-start gap-9 p-6 md:p-8">
        <header className="flex items-start justify-between gap-6">
          <div>
            <h2 id="customer-name" className="text-2xl">
              {customer.company}
            </h2>
            <p className="mt-1">
              {customer.contact}, {customer.country}
            </p>
            <p className="text-muted wrap-anywhere">{customer.email}</p>
          </div>
          <form method="dialog">
            <button className="button">Close</button>
          </form>
        </header>

        <form onSubmit={changePlan}>
          <fieldset>
            <legend className="text-[1.1875rem] font-semibold">Plan</legend>
            <div className="mt-3 grid border-t border-ink">
              {[...PLAN_IDS, null].map((option) => (
                <label
                  key={option ?? "none"}
                  className="flex cursor-pointer items-center gap-3 border-b border-rule py-2.5"
                >
                  <input
                    type="radio"
                    name="plan"
                    checked={plan === option}
                    onChange={() => setPlan(option)}
                    className="size-4 accent-gain"
                  />
                  {option ? PLANS[option].name : "No plan"}
                  <span className="ml-auto text-muted">
                    {option
                      ? `${money(PLANS[option].price)} a month`
                      : "Cancelled"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <button
            className="mt-4 button button-main"
            disabled={plan === currentPlan}
          >
            {plan === null ? "Cancel the plan" : "Change the plan"}
          </button>
        </form>

        <section>
          <h2>History</h2>
          <ol className="mt-3 border-t border-ink">
            {customer.history
              .map((entry, index) => {
                const from = customer.history[index - 1]?.plan ?? null;

                return (
                  <li
                    key={entry.month}
                    className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-rule py-2.5"
                  >
                    <span>{describeChange(from, entry.plan)}</span>
                    <span className="tabular-nums">
                      {signedMoney(priceOf(entry.plan) - priceOf(from))}
                    </span>
                    <span className="text-muted">{longMonth(entry.month)}</span>
                  </li>
                );
              })
              .reverse()}
          </ol>
        </section>

        {invoices.length > 0 && (
          <section>
            <h2>Latest invoices</h2>
            <table className="mt-3 ledger border-t border-ink">
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <th scope="row">{invoiceNumber(invoice)}</th>
                    <td>
                      <InvoiceStatusText status={invoice.status} />
                    </td>
                    <td className="number">{money(invoice.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </dialog>
  );
}
