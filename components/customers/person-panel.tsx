"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COUNTRIES, METHODS, PLANS, STATUSES } from "@/lib/data/lists";
import { DAYS, dayName } from "@/lib/data/calendar";
import { run } from "@/lib/engine/client";
import { count, exactMoney } from "@/lib/view/words";
import { sinceWords } from "./customers";

type Details = Awaited<ReturnType<typeof run<"person">>>;

/** One customer: who it is, and every payment. */
export function PersonPanel({
  id,
  onClose,
}: {
  id: number;
  onClose: () => void;
}) {
  const [person, setPerson] = useState<Details | null>(null);

  useEffect(() => {
    let gone = false;
    void run("person", id).then((found) => {
      if (!gone) setPerson(found);
    });
    return () => {
      gone = true;
    };
  }, [id]);

  if (!person) return null;
  const { name, plan, country, method, seats, first, last, summary } = person;
  const facts = [
    [
      "Plan",
      `${PLANS[plan]}, ${count(seats)} ${seats === 1 ? "seat" : "seats"}`,
    ],
    ["Country", COUNTRIES[country].name],
    ["Pays by", METHODS[method].toLowerCase()],
    ["Customer since", sinceWords(first)],
    ["Now", last >= DAYS ? "Still paying" : `Left on ${sinceWords(last)}`],
  ];
  return (
    <div className="px-(--gutter) py-5 lg:px-6">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-[1.375rem]">{name}</h2>
        <button
          type="button"
          onClick={onClose}
          className="pt-0.5 text-soft text-link hover:text-ink"
        >
          Close
        </button>
      </div>
      <p className="mt-1 text-soft">
        {exactMoney(summary.cents[0])} from {count(summary.counts[0])}{" "}
        {summary.counts[0] === 1 ? "payment" : "payments"}
      </p>
      <dl className="mt-4 border-t border-line">
        {facts.map(([term, value]) => (
          <div
            key={term}
            className="grid grid-cols-[7.5rem_1fr] border-b border-line pt-2 pb-1.5"
          >
            <dt className="text-soft">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Link href={`/?customer=${id}`} className="mt-4 button w-full">
        See these payments as grains
      </Link>
      <h3 className="mt-6 font-[560] [font-stretch:112%]">
        All payments, newest first
      </h3>
      <ul className="mt-1.5">
        {person.payments.map((payment) => (
          <li
            key={payment.row}
            className="grid grid-cols-[1fr_auto] gap-x-3 border-b border-line pt-2 pb-1.5"
          >
            <span>
              {dayName(payment.time)}
              {payment.status > 0 && (
                <span
                  className={`ml-2 ${payment.status === 2 ? "text-masoor-light" : "text-chana"}`}
                >
                  {STATUSES[payment.status]}
                </span>
              )}
            </span>
            <span
              className={payment.status ? "text-soft line-through" : undefined}
            >
              {exactMoney(payment.cents)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
