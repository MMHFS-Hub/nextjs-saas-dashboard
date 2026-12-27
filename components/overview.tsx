"use client";

import { useState } from "react";
import { signedMoney } from "@/lib/format";
import { changesIn, keyFigures, revenueAt, sumByKind } from "@/lib/metrics";
import { CURRENT_MONTH, longMonth, MONTHS, monthName } from "@/lib/months";
import { useStore } from "@/lib/store";
import { describeChange, headline } from "@/lib/text";
import { ChangeTable } from "./change-table";
import { CustomerPanel } from "./customer-panel";
import { KeyFigureTable, MonthTable, PlanTable } from "./figure-tables";
import { RevenueChart } from "./revenue-chart";

const VISIBLE_CHANGES = 6;

/** Everything on this page follows the month that is picked in the chart. */
export function Overview() {
  const { customers } = useStore().state;
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [showsAll, setShowsAll] = useState(false);
  const [openCustomer, setOpenCustomer] = useState<string | null>(null);

  const revenue = MONTHS.map((item) => revenueAt(customers, item));
  const figures = keyFigures(customers, month);
  const changes = changesIn(customers, month);
  const visibleChanges = showsAll ? changes : changes.slice(0, VISIBLE_CHANGES);

  function selectMonth(next: number) {
    setMonth(next);
    setShowsAll(false);
  }

  return (
    <>
      <h1 aria-live="polite" className="max-w-3xl">
        {headline(month, figures)}
      </h1>

      <div className="mt-5 mb-12">
        <RevenueChart
          revenue={revenue}
          selected={month}
          onSelect={selectMonth}
        />
        {month !== CURRENT_MONTH && (
          <button
            type="button"
            onClick={() => selectMonth(CURRENT_MONTH)}
            className="mt-3 text-link"
          >
            Back to {monthName(CURRENT_MONTH)}
          </button>
        )}
      </div>

      <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[3fr_2fr]">
        <section>
          <h2>What changed in {longMonth(month)}</h2>
          {month === 0 ? (
            <p className="mt-3 text-muted">
              This is the first month, so there is nothing to compare it with.
            </p>
          ) : (
            <>
              <ChangeTable sums={sumByKind(changes)} month={month} />

              <h2 className="mt-12">Who changed</h2>
              <table className="mt-3 ledger">
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col" className="max-sm:hidden">
                      Change
                    </th>
                    <th scope="col">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleChanges.map(({ customer, from, to, amount }) => (
                    <tr key={customer.id}>
                      <th scope="row">
                        <button
                          type="button"
                          className="text-start text-link"
                          onClick={() => setOpenCustomer(customer.id)}
                        >
                          {customer.company}
                        </button>
                        <span className="block text-muted sm:hidden">
                          {describeChange(from, to)}
                        </span>
                      </th>
                      <td className="text-muted max-sm:hidden">
                        {describeChange(from, to)}
                      </td>
                      <td className="number">{signedMoney(amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {changes.length > visibleChanges.length && (
                <button
                  type="button"
                  onClick={() => setShowsAll(true)}
                  className="mt-4 text-link"
                >
                  Show all {changes.length}
                </button>
              )}
            </>
          )}
        </section>

        <section>
          <h2>Customers</h2>
          <KeyFigureTable figures={figures} />

          <h2 className="mt-12">Revenue by plan</h2>
          <PlanTable customers={customers} month={month} />
        </section>
      </div>

      <details className="mt-12">
        <summary className="w-fit cursor-pointer font-semibold">
          All months in one table
        </summary>
        <MonthTable customers={customers} />
      </details>

      {openCustomer && (
        <CustomerPanel
          customerId={openCustomer}
          onClose={() => setOpenCustomer(null)}
        />
      )}
    </>
  );
}
