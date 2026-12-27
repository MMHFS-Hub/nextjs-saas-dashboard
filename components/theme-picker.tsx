"use client";

import { setTheme, THEMES, useTheme, type Theme } from "@/lib/theme";

export function ThemePicker() {
  const theme = useTheme();

  return (
    <fieldset className="flex w-fit rounded border border-edge">
      <legend className="sr-only">Colours</legend>
      {Object.entries(THEMES).map(([value, label]) => (
        <label
          key={value}
          className="cursor-pointer px-2.5 py-1 has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gain"
        >
          <input
            type="radio"
            name="theme"
            value={value}
            checked={theme === value}
            onChange={() => setTheme(value as Theme)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
