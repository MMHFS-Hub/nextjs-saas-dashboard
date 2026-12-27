import { beforeEach, expect, it, vi } from "vitest";
import type { Action } from "@/lib/state";

const KEY = "dashboard-actions";
const rename: Action = { type: "renameCompany", name: "Mine" };

/** A new copy of the store, as after a reload of the page. */
async function openPage(saved?: string) {
  const storage = new Map(saved === undefined ? [] : [[KEY, saved]]);

  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.resetModules();

  const store = await import("@/lib/store");
  return { ...store, saved: () => storage.get(KEY) };
}

beforeEach(() => {
  vi.useFakeTimers();
});

it("keeps a change after a reload", async () => {
  const first = await openPage();
  first.dispatch(rename);
  expect(first.getSnapshot().state.company).toBe("Mine");

  const second = await openPage(first.saved());
  expect(second.getSnapshot().state.company).toBe("Mine");
});

it("takes back only the last change", async () => {
  const { dispatch, undo, getSnapshot } = await openPage();

  dispatch(rename);
  dispatch({ type: "removeMember", memberId: "m3" });
  undo();

  expect(getSnapshot().state.company).toBe("Mine");
  expect(getSnapshot().state.members).toHaveLength(3);
});

it("says what happened, for ten seconds", async () => {
  const { dispatch, getSnapshot } = await openPage();

  dispatch(rename);
  expect(getSnapshot().notice).toBe("The company is now called Mine.");

  vi.advanceTimersByTime(10_000);
  expect(getSnapshot().notice).toBeNull();
});

it.each(["{broken", '"text"', "null"])(
  "starts with the sample data when %s is saved",
  async (saved) => {
    const { getSnapshot } = await openPage(saved);

    expect(getSnapshot().state.company).toBe("Example Inc.");
  },
);
