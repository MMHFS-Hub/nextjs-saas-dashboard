import type { ReactNode } from "react";
import type { Direction, Page } from "@/lib/table";

export type Sort<Column extends string> = {
  column: Column;
  direction: Direction;
};

type SortHeaderProps<Column extends string> = {
  column: Column;
  sort: Sort<Column>;
  onSort: (sort: Sort<Column>) => void;
  className?: string;
  children: ReactNode;
};

/** A column title that sorts the table. A second click turns it around. */
export function SortHeader<Column extends string>({
  column,
  sort,
  onSort,
  className,
  children,
}: SortHeaderProps<Column>) {
  const isActive = sort.column === column;
  const next =
    isActive && sort.direction === "ascending" ? "descending" : "ascending";

  return (
    <th
      scope="col"
      aria-sort={isActive ? sort.direction : undefined}
      className={className}
    >
      <button
        type="button"
        onClick={() => onSort({ column, direction: next })}
        className={`relative hover:text-ink ${isActive ? "font-semibold text-ink" : ""}`}
      >
        {children}
        {isActive && (
          <span aria-hidden="true" className="absolute start-full ps-1">
            {sort.direction === "ascending" ? "↑" : "↓"}
          </span>
        )}
      </button>
    </th>
  );
}

type PagerProps = {
  page: Page<unknown>;
  onChange: (page: number) => void;
};

export function Pager({ page, onChange }: PagerProps) {
  return (
    <div className="mt-5 flex items-center justify-between gap-4">
      <p className="text-muted">
        {page.from} to {page.to} of {page.total}
      </p>
      <div className={`flex gap-2 ${page.pageCount === 1 ? "invisible" : ""}`}>
        <button
          type="button"
          className="button"
          disabled={page.page === 1}
          onClick={() => onChange(page.page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="button"
          disabled={page.page === page.pageCount}
          onClick={() => onChange(page.page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
