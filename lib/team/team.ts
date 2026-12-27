export const ROLES = {
  owner: "Can do everything, and can close the account",
  admin: "Can change the team and export payments",
  viewer: "Can look at everything, but change nothing",
} as const;

export type Role = keyof typeof ROLES;

export const ROLE_NAMES: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  viewer: "Viewer",
};

export type Member = { id: string; name: string; email: string; role: Role };
export type Team = { members: Member[] };

export type Action =
  | { type: "changeRole"; memberId: string; role: Role }
  | { type: "removeMember"; memberId: string }
  | { type: "invite"; email: string; role: Role };

const PEOPLE: [name: string, mail: string, role: Role][] = [
  ["Muhammad Hammad", "hammad", "owner"],
  ["Ayesha Khan", "ayesha", "admin"],
  ["Jonas Weber", "jonas", "viewer"],
  ["Sofia Rossi", "sofia", "admin"],
  ["Bilal Ahmed", "bilal", "viewer"],
  ["Mei Tanaka", "mei", "viewer"],
  ["Lucas Silva", "lucas", "viewer"],
  ["Emma Clarke", "emma", "admin"],
  ["Omar Farooq", "omar", "viewer"],
  ["Ingrid Berg", "ingrid", "viewer"],
];

export const SAMPLE: Team = {
  members: PEOPLE.map(([name, mail, role], i) => ({
    id: `m${i + 1}`,
    name,
    email: `${mail}@example.com`,
    role,
  })),
};

/** Returns the same object when an action is not allowed or changes nothing. */
export function reducer(team: Team, action: Action): Team {
  switch (action.type) {
    case "changeRole":
      if (action.role !== "owner" && isLastOwner(team, action.memberId)) {
        return team;
      }
      return {
        members: team.members.map((member) =>
          member.id === action.memberId
            ? { ...member, role: action.role }
            : member,
        ),
      };

    case "removeMember":
      if (isLastOwner(team, action.memberId)) return team;
      return {
        members: team.members.filter(({ id }) => id !== action.memberId),
      };

    case "invite": {
      const email = cleanEmail(action.email);
      if (inviteProblem(team, email)) return team;
      return {
        members: [
          ...team.members,
          { id: email, name: email, email, role: action.role },
        ],
      };
    }

    default:
      // An older version of the demo may have saved something else.
      return team;
  }
}

/** An account always needs someone who can manage it. */
export function isLastOwner(team: Team, memberId: string): boolean {
  const owners = team.members.filter(({ role }) => role === "owner");
  return owners.length === 1 && owners[0].id === memberId;
}

/** Says why an address can't be invited. Undefined means that it can. */
export function inviteProblem(team: Team, input: string): string | undefined {
  const email = cleanEmail(input);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "Enter an email address, for example name@example.com.";
  }
  if (team.members.some((member) => member.email === email)) {
    return "This person is already in the team.";
  }
}

const cleanEmail = (input: string) => input.trim().toLowerCase();

/** Says what an action does. Needs the team from before the action. */
export function describe(team: Team, action: Action): string {
  const name = (id: string) =>
    team.members.find((member) => member.id === id)?.name ?? "Somebody";
  switch (action.type) {
    case "changeRole":
      return `${name(action.memberId)} is now ${action.role === "viewer" ? "a" : "an"} ${action.role}.`;
    case "removeMember":
      return `${name(action.memberId)} is removed from the team.`;
    case "invite":
      return `${action.email.trim()} is added to the team.`;
  }
}
