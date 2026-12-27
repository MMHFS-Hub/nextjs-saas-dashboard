"use client";

import { useState } from "react";
import { downloadCsv } from "@/lib/csv";
import { money } from "@/lib/format";
import { planAt, priceOf } from "@/lib/metrics";
import { CURRENT_MONTH, isoMonth, longMonth } from "@/lib/months";
import { useStore } from "@/lib/store";
import { matches, paginate, sortRows } from "@/lib/table";
import { planName } from "@/lib/text";
import { PLAN_IDS, type Customer, type PlanId } from "@/lib/types";
import { CustomerPanel } from "./customer-panel";
import { Pager, SortHeader, type Sort } from "./table-controls";

const PAGE_SIZE = 12;

type Row = Customer & { plan: PlanId | null; price: number; since: number };
type Column = "company" | "country" | "plan" | "since" | "price";
type PlanFilter = "all" | "none" | PlanId;

export function CustomersView() {
  const { state } = useStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PlanFilter>("all");
  const [page, setPage] = useState(1);
  const [openCustomer, setOpenCustomer] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort<Column>>({
    column: "company",
    direction: "ascending",
  });

  const all: Row[] = state.customers.map((customer) => {
    const plan = planAt(customer, CURRENT_MONTH);
    const [{ month: since }] = customer.history;

    return { ...customer, plan, price: priceOf(plan), since };
  });
  const withPlan = all.filter(({ plan }) => plan).length;

  const found = all.filter(
    ({ company, contact, email, country, plan }) =>
      (filter === "all" || filter === (plan ?? "none")) &&
      matches(search, [company, contact, email, country]),
  );
  const rows = sortRows(found, getValue(sort.column), sort.direction);
  const visible = paginate(rows, page, PAGE_SIZE);

  function exportRows() {
    downloadCsv(
      "customers.csv",
      rows.map((row) => ({
        Company: row.company,
        Contact: row.contact,
        Email: row.email,
        Country: row.country,
        Plan: planName(row.plan),
        "Monthly price (USD)": row.price / 100,
        "Customer since": isoMonth(row.since),
      })),
    );
  }

  return (
    <>
      <h1>
        {withPlan} customers have a plan, and {all.length - withPlan} have
        cancelled.
      </h1>

      <search className="mt-8 flex flex-wrap items-end gap-4">
        <label className="grid grow gap-1 sm:max-w-xs">
          Company, person or country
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
        <label className="grid grow gap-1 sm:grow-0">
          Plan
          <select
            className="field"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as PlanFilter);
              setPage(1);
            }}
          >
            <option value="all">All customers</option>
            {PLAN_IDS.map((plan) => (
              <option key={plan} value={plan}>
                {planName(plan)}
              </option>
            ))}
            <option value="none">No plan</option>
          </select>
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
          <p>No customer fits this search and plan.</p>
          <button
            type="button"
            className="mt-3 text-link"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            Show all customers
          </button>
        </div>
      ) : (
        <>
          <table className="mt-8 ledger">
            <thead>
              <tr>
                <SortHeader column="company" sort={sort} onSort={setSort}>
                  Company
                </SortHeader>
                <SortHeader
                  column="country"
                  sort={sort}
                  onSort={setSort}
                  className="max-lg:hidden"
                >
                  Country
                </SortHeader>
                <SortHeader
                  column="since"
                  sort={sort}
                  onSort={setSort}
                  className="max-md:hidden"
                >
                  Customer since
                </SortHeader>
                <SortHeader
                  column="plan"
                  sort={sort}
                  onSort={setSort}
                  className="max-sm:hidden"
                >
                  Plan
                </SortHeader>
                <SortHeader
                  column="price"
                  sort={sort}
                  onSort={setSort}
                  className="number"
                >
                  A month
                </SortHeader>
              </tr>
            </thead>
            <tbody>
              {visible.rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">
                    <button
                      type="button"
                      className="text-start font-semibold text-link"
                      onClick={() => setOpenCustomer(row.id)}
                    >
                      {row.company}
                    </button>
                    <span className="block text-muted">{row.contact}</span>
                  </th>
                  <td className="max-lg:hidden">{row.country}</td>
                  <td className="max-md:hidden">{longMonth(row.since)}</td>
                  <td className="max-sm:hidden">
                    <PlanText plan={row.plan} />
                  </td>
                  <td className="number">
                    {money(row.price)}
                    <span className="block sm:hidden">
                      <PlanText plan={row.plan} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={visible} onChange={setPage} />
        </>
      )}

      {openCustomer && (
        <CustomerPanel
          customerId={openCustomer}
          onClose={() => setOpenCustomer(null)}
        />
      )}
    </>
  );
}

function PlanText({ plan }: { plan: PlanId | null }) {
  return <span className={plan ? "" : "text-muted"}>{planName(plan)}</span>;
}

/** Plans are sorted by price: the order people expect, not the alphabet. */
function getValue(column: Column) {
  return (row: Row) => (column === "plan" ? row.price : row[column]);
}
