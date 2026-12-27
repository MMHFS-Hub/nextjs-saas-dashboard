"use client";

import { useState } from "react";
import { downloadCsv } from "@/lib/csv";
import { money } from "@/lib/format";
import { isoMonth, longMonth } from "@/lib/months";
import { dispatch, useStore } from "@/lib/store";
import { matches, paginate, sortRows } from "@/lib/table";
import { invoiceNumber } from "@/lib/text";
import type { Invoice, InvoiceStatus } from "@/lib/types";
import { InvoiceStatusText, STATUS_LABELS } from "./invoice-status";
import { Pager, SortHeader, type Sort } from "./table-controls";

const PAGE_SIZE = 12;
const FILTERS = ["overdue", "open", "paid", "all"] as const;

type Filter = (typeof FILTERS)[number];
type Column = "number" | "company" | "month" | "amount";
type Row = Invoice & { number: string; company: string };

export function InvoicesView() {
  const { state } = useStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("overdue");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<Sort<Column>>({
    column: "month",
    direction: "descending",
  });

  const companies = new Map(
    state.customers.map(({ id, company }) => [id, company]),
  );
  const all: Row[] = state.invoices.map((invoice) => ({
    ...invoice,
    number: invoiceNumber(invoice),
    company: companies.get(invoice.customerId) ?? "",
  }));

  const found = all.filter(
    ({ status, number, company }) =>
      (filter === "all" || filter === status) &&
      matches(search, [number, company]),
  );
  const rows = sortRows(found, (row) => row[sort.column], sort.direction);
  const visible = paginate(rows, page, PAGE_SIZE);

  function exportRows() {
    downloadCsv(
      "invoices.csv",
      rows.map((row) => ({
        Number: row.number,
        Company: row.company,
        Month: isoMonth(row.month),
        "Amount (USD)": row.amount / 100,
        Status: STATUS_LABELS[row.status],
      })),
    );
  }

  return (
    <>
      <h1 className="max-w-3xl">
        {summary(sumOf(all, "open"), sumOf(all, "overdue"))}
      </h1>

      <search className="mt-8 flex flex-wrap items-end gap-4">
        <fieldset className="flex flex-wrap">
          <legend className="mb-1">Status</legend>
          {FILTERS.map((option) => (
            <label
              key={option}
              className="-ml-px flex min-h-10 cursor-pointer items-center border border-edge px-3.5 first-of-type:ml-0 first-of-type:rounded-l last-of-type:rounded-r has-checked:bg-ink has-checked:text-paper has-focus-visible:z-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gain"
            >
              <input
                type="radio"
                name="status"
                checked={filter === option}
                onChange={() => {
                  setFilter(option);
                  setPage(1);
                }}
                className="sr-only"
              />
              {option === "all" ? "All" : STATUS_LABELS[option]}
            </label>
          ))}
        </fieldset>
        <label className="grid grow gap-1 sm:max-w-xs">
          Company or number
          <input
            type="search"
            className="field"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <button
          type="button"
          className="button sm:ml-auto"
          disabled={rows.length === 0}
          onClick={exportRows}
        >
          Export as CSV
        </button>
      </search>

      {visible.total === 0 ? (
        <div className="mt-8 border-y border-rule py-12">
          <p>
            {search
              ? "No invoice fits this search and status."
              : `There are no ${filter} invoices.`}
          </p>
          <button
            type="button"
            className="mt-3 text-link"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            Show all invoices
          </button>
        </div>
      ) : (
        <>
          <table className="mt-8 ledger">
            <thead>
              <tr>
                <SortHeader
                  column="number"
                  sort={sort}
                  onSort={setSort}
                  className="max-md:hidden"
                >
                  Number
                </SortHeader>
                <SortHeader column="company" sort={sort} onSort={setSort}>
                  Company
                </SortHeader>
                <SortHeader
                  column="month"
                  sort={sort}
                  onSort={setSort}
                  className="max-md:hidden"
                >
                  Month
                </SortHeader>
                <SortHeader
                  column="amount"
                  sort={sort}
                  onSort={setSort}
                  className="number"
                >
                  Amount
                </SortHeader>
                <th scope="col" className="max-md:hidden">
                  Status
                </th>
                <th>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.rows.map((row) => (
                <tr key={row.id}>
                  <td className="tabular-nums max-md:hidden">{row.number}</td>
                  <th scope="row">
                    <span className="font-semibold">{row.company}</span>
                    <span className="block text-muted md:hidden">
                      {longMonth(row.month)}
                    </span>
                  </th>
                  <td className="max-md:hidden">{longMonth(row.month)}</td>
                  <td className="number">
                    {money(row.amount)}
                    <span className="block md:hidden">
                      <InvoiceStatusText status={row.status} />
                    </span>
                  </td>
                  <td className="max-md:hidden">
                    <InvoiceStatusText status={row.status} />
                  </td>
                  <td className="text-end whitespace-nowrap">
                    {row.status !== "paid" && (
                      <button
                        type="button"
                        className="text-link"
                        aria-label={`Mark ${row.number} as paid`}
                        onClick={() =>
                          dispatch({ type: "markPaid", invoiceId: row.id })
                        }
                      >
                        Mark as paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={visible} onChange={setPage} />
        </>
      )}
    </>
  );
}

function sumOf(invoices: Invoice[], status: InvoiceStatus): number {
  return invoices
    .filter((invoice) => invoice.status === status)
    .reduce((sum, invoice) => sum + invoice.amount, 0);
}

function summary(open: number, overdue: number): string {
  if (open + overdue === 0) return "Every invoice is paid.";

  const total = `${money(open + overdue)} is not paid yet`;
  if (overdue === 0) return `${total}, and nothing is overdue.`;

  return `${total}, and ${money(overdue)} of it is overdue.`;
}
