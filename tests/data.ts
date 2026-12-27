import { makePayments } from "@/lib/data/make";

/** The million payments, made once for each file of tests. */
export const { payments, customers } = makePayments();
