import type { InvoiceStatus } from "@/lib/types";

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  open: "Open",
  overdue: "Overdue",
  paid: "Paid",
};

const STYLES: Record<InvoiceStatus, string> = {
  open: "",
  overdue: "font-semibold text-loss",
  paid: "text-muted",
};

export function InvoiceStatusText({ status }: { status: InvoiceStatus }) {
  return <span className={STYLES[status]}>{STATUS_LABELS[status]}</span>;
}
