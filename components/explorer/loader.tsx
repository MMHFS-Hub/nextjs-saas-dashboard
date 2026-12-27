"use client";

import dynamic from "next/dynamic";

/** The picture depends on the address and on the window, so only the browser can make it. */
export const ExplorerLoader = dynamic(() => import("./explorer"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[calc(100dvh-var(--header))] px-(--gutter) pt-5">
      <h1>1,000,000 payments, one grain for each.</h1>
      <p className="mt-1 text-[1.0625rem] text-soft">They are on their way.</p>
    </div>
  ),
});
