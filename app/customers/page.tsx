import type { Metadata } from "next";
import { CustomersLoader } from "@/components/customers/loader";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return <CustomersLoader />;
}
