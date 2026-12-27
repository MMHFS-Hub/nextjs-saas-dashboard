"use client";

import { dismissNotice, undo, useStore } from "@/lib/store";

/** Says what just happened, and offers to take it back. */
export function UndoBar() {
  const { notice } = useStore();

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center p-4 md:left-56"
    >
      {notice && (
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1 rounded bg-ink py-2 pr-2 pl-4 text-paper">
          <p className="py-1.5">{notice}</p>
          <div className="flex">
            <button
              type="button"
              onClick={undo}
              className="rounded px-3 py-1.5 font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-paper"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={dismissNotice}
              className="rounded px-3 py-1.5 hover:underline focus-visible:outline-paper"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
