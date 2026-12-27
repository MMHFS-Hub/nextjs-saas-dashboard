"use client";

import { useState, type FormEvent } from "react";
import { dispatch, useStore } from "@/lib/team/store";
import {
  inviteProblem,
  isLastOwner,
  ROLE_NAMES,
  ROLES,
  type Role,
} from "@/lib/team/team";

const ROLE_IDS = Object.keys(ROLES) as Role[];

export function TeamView() {
  const { state } = useStore();
  const { members } = state;

  return (
    <div className="frame">
      <div className="min-w-0 overflow-y-auto pb-6 lg:row-span-2">
        <div className="px-(--gutter) pt-5 pb-4">
          <h1>
            {members.length === 1
              ? "You are the only one in the team."
              : `${members.length} people work in this account.`}
          </h1>
          <p className="mt-1 text-[1.0625rem] text-soft">
            Change a role and it counts at once. Everything can be undone.
          </p>
        </div>

        <table className="team">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col" className="max-sm:hidden">
                Email address
              </th>
              <th scope="col">Role</th>
              <th>
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => {
              const mustStay = isLastOwner(state, member.id);
              const invited = member.name === member.email;
              return (
                <tr key={member.id}>
                  <th scope="row">
                    <span className="font-semibold wrap-anywhere">
                      {member.name}
                    </span>
                    <span className="block text-[0.9375rem] font-normal wrap-anywhere text-soft sm:hidden">
                      {invited ? "Invited" : member.email}
                    </span>
                  </th>
                  <td className="wrap-anywhere text-soft max-sm:hidden">
                    {invited ? "Invited, no answer yet" : member.email}
                  </td>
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
                          {ROLE_NAMES[role]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {mustStay ? (
                      <span className="text-soft max-md:hidden">
                        The last owner stays
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="text-link"
                        aria-label={`Remove ${member.name}`}
                        onClick={() =>
                          dispatch({
                            type: "removeMember",
                            memberId: member.id,
                          })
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
      </div>

      <aside
        aria-label="Invite and roles"
        className="frame-side px-(--gutter) py-5 max-lg:border-t max-lg:border-line lg:row-span-2 lg:border-l lg:border-line lg:px-6"
      >
        <InviteForm />
        <h2 className="mt-8">What each role can do</h2>
        <dl className="mt-3 border-t border-line">
          {ROLE_IDS.map((role) => (
            <div key={role} className="border-b border-line pt-2.5 pb-2">
              <dt className="font-semibold">{ROLE_NAMES[role]}</dt>
              <dd className="text-soft">{ROLES[role]}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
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
    <form onSubmit={invite} noValidate className="grid gap-3">
      <div>
        <h2>Invite someone</h2>
        <p className="mt-1 text-soft">This demo does not send a real email.</p>
      </div>
      <label className="grid gap-1">
        Email address
        <input
          type="email"
          autoComplete="off"
          className="field"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setProblem(undefined);
          }}
          aria-invalid={Boolean(problem)}
          aria-describedby="invite-problem"
        />
        <span
          id="invite-problem"
          role="alert"
          className="text-[0.9375rem] text-masoor-light empty:hidden"
        >
          {problem}
        </span>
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
              {ROLE_NAMES[option]}
            </option>
          ))}
        </select>
      </label>
      <button className="button button-main mt-1">Send the invitation</button>
    </form>
  );
}
