import { signedMoney } from "@/lib/format";
import type { ChangeSum } from "@/lib/metrics";
import { monthName } from "@/lib/months";
import { CHANGE_LABELS } from "@/lib/text";

type Props = { sums: ChangeSum[]; month: number };

/** Explains the difference between two months, down to the last dollar. */
export function ChangeTable({ sums, month }: Props) {
  const amounts = sums.map(({ amount }) => amount);
  const total = amounts.reduce((sum, amount) => sum + amount, 0);

  return (
    <table className="mt-3 ledger">
      <thead>
        <tr>
          <th scope="col">Change</th>
          <th scope="col" className="number">
            Customers
          </th>
          <th className="w-2/5 max-sm:hidden" />
          <th scope="col" className="number">
            Revenue
          </th>
        </tr>
      </thead>
      <tbody>
        {sums.map(({ kind, count, amount }) => (
          <tr key={kind}>
            <th scope="row">{CHANGE_LABELS[kind]}</th>
            <td className="number">{count}</td>
            <td className="max-sm:hidden">
              <Bar
                amount={amount}
                lowest={Math.min(0, ...amounts)}
                highest={Math.max(0, ...amounts)}
              />
            </td>
            <td className="number">{signedMoney(amount)}</td>
          </tr>
        ))}
        <tr className="total-row">
          <th scope="row">Difference with {monthName(month - 1)}</th>
          <td />
          <td className="max-sm:hidden" />
          <td className="number">{signedMoney(total)}</td>
        </tr>
      </tbody>
    </table>
  );
}

type BarProps = { amount: number; lowest: number; highest: number };

/** Gains go to the right of the zero line, losses to the left. */
function Bar({ amount, lowest, highest }: BarProps) {
  const percent = (value: number) =>
    `${(value / (highest - lowest || 1)) * 100}%`;

  return (
    <div className="relative h-3">
      <div
        className="absolute -inset-y-4.5 border-l border-edge"
        style={{ left: percent(-lowest) }}
      />
      <div
        className={`absolute inset-y-0 ${
          amount > 0 ? "rounded-r bg-gain" : "rounded-l bg-loss"
        }`}
        style={{
          left: percent(Math.min(0, amount) - lowest),
          width: percent(Math.abs(amount)),
        }}
      />
    </div>
  );
}
