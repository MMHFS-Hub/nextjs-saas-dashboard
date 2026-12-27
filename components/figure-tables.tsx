import { money, share, signedMoney } from "@/lib/format";
import {
  changesIn,
  keyFigures,
  revenueByPlan,
  sumByKind,
  type KeyFigures,
} from "@/lib/metrics";
import { longMonth, MONTHS } from "@/lib/months";
import { CHANGE_LABELS, planName } from "@/lib/text";
import type { Customer } from "@/lib/types";

export function KeyFigureTable({ figures }: { figures: KeyFigures }) {
  const rows = [
    ["Customers with a plan", figures.customers],
    ["Average per customer", money(figures.averagePerCustomer)],
    ["Share that cancelled this month", share(figures.churn)],
  ];

  return (
    <table className="mt-3 ledger border-t border-ink">
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td className="number font-semibold">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type PlanTableProps = { customers: Customer[]; month: number };

export function PlanTable({ customers, month }: PlanTableProps) {
  return (
    <table className="mt-3 ledger">
      <thead>
        <tr>
          <th scope="col">Plan</th>
          <th scope="col" className="number">
            Customers
          </th>
          <th scope="col" className="number">
            Revenue
          </th>
          <th scope="col" className="w-2/5">
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {revenueByPlan(customers, month).map((item) => (
          <tr key={item.plan}>
            <th scope="row">{planName(item.plan)}</th>
            <td className="number">{item.customers}</td>
            <td className="number">{money(item.revenue)}</td>
            <td>
              <div className="flex items-center gap-2">
                <div
                  className="h-3 rounded-r bg-gain"
                  // The text beside the bar needs about 2.75rem.
                  style={{ width: `calc((100% - 2.75rem) * ${item.share})` }}
                />
                {Math.round(item.share * 100)}%
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The same figures as in the chart, for people who prefer to read them. */
export function MonthTable({ customers }: { customers: Customer[] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="ledger">
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col" className="number">
              Revenue
            </th>
            {Object.values(CHANGE_LABELS).map((label) => (
              <th key={label} scope="col" className="number">
                {label}
              </th>
            ))}
            <th scope="col" className="number">
              Difference
            </th>
          </tr>
        </thead>
        <tbody>
          {MONTHS.toReversed().map((month) => {
            const { revenue, change } = keyFigures(customers, month);
            const sums = sumByKind(changesIn(customers, month));
            const isFirst = month === 0;

            return (
              <tr key={month}>
                <th scope="row" className="whitespace-nowrap">
                  {longMonth(month)}
                </th>
                <td className="number">{money(revenue)}</td>
                {sums.map(({ kind, amount }) => (
                  <td key={kind} className="number">
                    {isFirst ? "" : signedMoney(amount)}
                  </td>
                ))}
                <td className="number font-semibold">
                  {isFirst ? "" : signedMoney(change)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
