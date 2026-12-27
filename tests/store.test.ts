import { beforeEach, expect, it, vi } from "vitest";
import { SAMPLE, type Action } from "@/lib/team/team";

const KEY = "daana-team";
const promote: Action = { type: "changeRole", memberId: "m2", role: "owner" };

/** A new copy of the store, as after a reload of the page. */
async function openPage(saved?: string) {
  const storage = new Map(saved === undefined ? [] : [[KEY, saved]]);

  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.resetModules();

  const store = await import("@/lib/team/store");
  return { ...store, saved: () => storage.get(KEY) };
}

beforeEach(() => {
  vi.useFakeTimers();
});

it("keeps a change after a reload", async () => {
  const first = await openPage();
  first.dispatch(promote);
  expect(first.getSnapshot().state.members[1].role).toBe("owner");

  const second = await openPage(first.saved());
  expect(second.getSnapshot().state.members[1].role).toBe("owner");
});

it("takes back only the last change", async () => {
  const { dispatch, undo, getSnapshot } = await openPage();

  dispatch(promote);
  dispatch({ type: "removeMember", memberId: "m3" });
  undo();

  expect(getSnapshot().state.members[1].role).toBe("owner");
  expect(getSnapshot().state.members).toHaveLength(SAMPLE.members.length);
});

it("says what happened, for ten seconds", async () => {
  const { dispatch, getSnapshot } = await openPage();

  dispatch(promote);
  expect(getSnapshot().notice).toBe("Ayesha Khan is now an owner.");

  vi.advanceTimersByTime(10_000);
  expect(getSnapshot().notice).toBeNull();
});

it.each(["{broken", '"text"', "null"])(
  "starts with the sample data when %s is saved",
  async (saved) => {
    const { getSnapshot } = await openPage(saved);

    expect(getSnapshot().state.members).toHaveLength(SAMPLE.members.length);
  },
);
