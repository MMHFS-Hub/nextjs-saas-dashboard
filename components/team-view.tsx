"use client";

import { useState, type FormEvent } from "react";
import { inviteProblem, isLastOwner } from "@/lib/state";
import { dispatch, useStore } from "@/lib/store";
import { ROLE_LABELS } from "@/lib/text";
import { ROLES, type Role } from "@/lib/types";

const ROLE_IDS = Object.keys(ROLES) as Role[];

export function TeamView() {
  const { state } = useStore();
  const { members } = state;

  return (
    <>
      <h1>
        {members.length === 1
          ? "You are the only one in the team."
          : `${members.length} people work in this account.`}
      </h1>

      <table className="mt-8 ledger">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Role</th>
            <th>
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => {
            const mustStay = isLastOwner(state, member.id);

            return (
              <tr key={member.id}>
                <th scope="row">
                  <span className="font-semibold wrap-anywhere">
                    {member.name}
                  </span>
                  <span className="block text-muted wrap-anywhere max-sm:text-sm">
                    {member.name === member.email ? "Invited" : member.email}
                  </span>
                </th>
                <td>
                  <select
                    className="field"
                    aria-label={`Role of ${member.name}`}
                    value={member.role}
                    disabled={mustStay}
                    onChange={(event) =>
                      dispatch({
                        type: "changeRole",
                        memberId: member.id,
                        role: event.target.value as Role,
                      })
                    }
                  >
                    {ROLE_IDS.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="text-end">
                  {mustStay ? (
                    <span className="text-muted max-sm:hidden">
                      The last owner can&apos;t leave
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="text-link"
                      aria-label={`Remove ${member.name}`}
                      onClick={() =>
                        dispatch({ type: "removeMember", memberId: member.id })
                      }
                    >
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-14 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <InviteForm />
        <section>
          <h2>What each role can do</h2>
          <dl className="mt-3 border-t border-ink">
            {ROLE_IDS.map((role) => (
              <div
                key={role}
                className="grid grid-cols-[6rem_1fr] border-b border-rule py-2.5"
              >
                <dt className="font-semibold">{ROLE_LABELS[role]}</dt>
                <dd>{ROLES[role]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

function InviteForm() {
  const { state } = useStore();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [problem, setProblem] = useState<string>();

  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const found = inviteProblem(state, email);
    setProblem(found);

    if (found) {
      event.currentTarget.querySelector("input")?.focus();
      return;
    }

    dispatch({ type: "invite", email, role });
    setEmail("");
  }

  return (
    <form onSubmit={invite} noValidate>
      <h2>Invite someone</h2>
      <p className="mt-1 text-muted">This demo does not send a real email.</p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="grid grow gap-1">
          Email address
          <input
            type="email"
            autoComplete="off"
            className="field"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(problem)}
            aria-describedby="invite-problem"
          />
        </label>
        <label className="grid gap-1">
          Role
          <select
            className="field"
            value={role}
            onChange={(event) => setRole(event.target.value as Role)}
          >
            {ROLE_IDS.map((option) => (
              <option key={option} value={option}>
                {ROLE_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-main">Invite</button>
      </div>
      <p id="invite-problem" role="alert" className="mt-2 text-loss">
        {problem}
      </p>
    </form>
  );
}
