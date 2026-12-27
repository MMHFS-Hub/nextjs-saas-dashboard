"use client";

import type { FormEvent } from "react";
import { dispatch, reset, useStore } from "@/lib/store";

export function SettingsView() {
  const { state, actions } = useStore();

  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = new FormData(event.currentTarget).get("company");
    dispatch({ type: "renameCompany", name: String(name) });
  }

  return (
    <>
      <h1>Settings</h1>

      <form onSubmit={rename} className="mt-8 border-t border-ink py-6">
        <label className="grid max-w-md gap-1">
          Name of the company
          <input
            // A new key fills in the new name after undo and reset.
            key={state.company}
            name="company"
            defaultValue={state.company}
            required
            maxLength={40}
            className="field"
          />
        </label>
        <button className="mt-4 button button-main">Save the name</button>
      </form>

      <section className="border-t border-rule py-6">
        <h2>Your changes</h2>
        <p className="mt-1 mb-4 max-w-prose text-muted">
          {actions.length === 0
            ? "You have not changed anything yet. Try a new plan for a customer, or mark an invoice as paid."
            : `You made ${actions.length} ${actions.length === 1 ? "change" : "changes"} to the sample data. They are saved in this browser only.`}
        </p>
        <button
          type="button"
          className="button"
          disabled={actions.length === 0}
          onClick={reset}
        >
          Bring back the sample data
        </button>
      </section>
    </>
  );
}
