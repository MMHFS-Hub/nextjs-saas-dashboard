import { describe, expect, it } from "vitest";
import { inviteProblem, reducer, SAMPLE, type Action } from "@/lib/team/team";

const owner = SAMPLE.members.find(({ role }) => role === "owner")!;
const admin = SAMPLE.members.find(({ role }) => role === "admin")!;

describe("the team", () => {
  it("always keeps one owner", () => {
    const demoted = reducer(SAMPLE, {
      type: "changeRole",
      memberId: owner.id,
      role: "viewer",
    });
    const removed = reducer(SAMPLE, {
      type: "removeMember",
      memberId: owner.id,
    });

    expect(demoted).toBe(SAMPLE);
    expect(removed).toBe(SAMPLE);
  });

  it("lets the first owner go when there is a second one", () => {
    const two = reducer(SAMPLE, {
      type: "changeRole",
      memberId: admin.id,
      role: "owner",
    });
    const one = reducer(two, { type: "removeMember", memberId: owner.id });

    expect(one.members).toHaveLength(SAMPLE.members.length - 1);
  });

  it("invites a person once", () => {
    const invite = {
      type: "invite",
      email: " New@Example.com ",
      role: "viewer",
    } as const;
    const once = reducer(SAMPLE, invite);

    expect(once.members.at(-1)?.email).toBe("new@example.com");
    expect(reducer(once, invite)).toBe(once);
    expect(inviteProblem(once, "new@example.com")).toMatch(/already/);
    expect(inviteProblem(once, "new@example")).toMatch(/email address/);
  });

  it("ignores an action that it does not know", () => {
    const old = { type: "somethingOld" } as unknown as Action;

    expect(reducer(SAMPLE, old)).toBe(SAMPLE);
  });
});
