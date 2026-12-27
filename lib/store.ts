"use client";

import { useSyncExternalStore } from "react";
import { createDemoState } from "./demo-data";
import { reducer, type Action } from "./state";
import { describeAction } from "./text";
import type { AppState } from "./types";

/**
 * The demo has no server, so your changes stay in this browser.
 *
 * It does not save the result but the list of your actions. The state is
 * always "the sample data plus these actions", which makes undo and reset easy.
 * In a real app, `dispatch` is the place that calls the API.
 */
const KEY = "dashboard-actions";
const DEMO = createDemoState();
const NOTICE_TIME = 10_000;

type Snapshot = {
  state: AppState;
  actions: Action[];
  /** What just happened, for the bar with the undo button. */
  notice: string | null;
};

const START: Snapshot = { state: DEMO, actions: [], notice: null };

let snapshot: Snapshot | null = null;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

const listeners = new Set<() => void>();

export function useStore(): Snapshot {
  // The server always renders the plain sample data.
  return useSyncExternalStore(subscribe, getSnapshot, () => START);
}

export function dispatch(action: Action) {
  const { state, actions } = getSnapshot();
  const next = reducer(state, action);
  if (next === state) return;

  save([...actions, action]);
  update({
    state: next,
    actions: [...actions, action],
    notice: describeAction(state, action),
  });

  noticeTimer = setTimeout(dismissNotice, NOTICE_TIME);
}

export function undo() {
  const actions = getSnapshot().actions.slice(0, -1);

  save(actions);
  update(replay(actions));
}

export function reset() {
  save([]);
  update(START);
}

export function dismissNotice() {
  update({ ...getSnapshot(), notice: null });
}

export function getSnapshot(): Snapshot {
  snapshot ??= replay(load());

  return snapshot;
}

function replay(actions: Action[]): Snapshot {
  return { state: actions.reduce(reducer, DEMO), actions, notice: null };
}

function update(next: Snapshot) {
  clearTimeout(noticeTimer);
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", onOtherTab);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onOtherTab);
  };
}

/** Keeps two open tabs in step with each other. */
function onOtherTab(event: StorageEvent) {
  if (event.key === KEY || event.key === null) update(replay(load()));
}

function load(): Action[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function save(actions: Action[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(actions));
  } catch {
    // Storage can be full or switched off. The change then lasts until reload.
  }
}
