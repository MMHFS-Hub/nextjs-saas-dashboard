"use client";

import { useSyncExternalStore } from "react";

export const THEMES = { system: "System", light: "Light", dark: "Dark" };

export type Theme = keyof typeof THEMES;

/** The colours follow <html data-theme>. Without it, the system decides. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, readTheme, () => "system");
}

export function setTheme(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;

  try {
    localStorage.setItem("dashboard-theme", theme);
  } catch {
    // Without storage the choice lasts until the page is closed.
  }
}

function readTheme(): Theme {
  const theme = document.documentElement.dataset.theme;

  return theme === "light" || theme === "dark" ? theme : "system";
}

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });

  return () => observer.disconnect();
}
