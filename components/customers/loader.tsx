"use client";

import dynamic from "next/dynamic";

export const CustomersLoader = dynamic(() => import("./customers"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[calc(100dvh-var(--header))] px-(--gutter) pt-5">
      <h1>Customers</h1>
      <p className="mt-1 text-[1.0625rem] text-soft">They are on their way.</p>
    </div>
  ),
});
