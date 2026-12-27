import type { Metadata } from "next";
import { InvoicesView } from "@/components/invoices-view";

export const metadata: Metadata = { title: "Invoices" };

export default function InvoicesPage() {
  return <InvoicesView />;
}
