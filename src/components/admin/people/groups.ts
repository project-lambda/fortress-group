import type { PeopleGroup } from "@/server/actions/people";

export type { PeopleGroup };
export const PEOPLE_GROUPS: readonly PeopleGroup[] = ["directors", "experts"];
export const GROUP_LABEL: Record<PeopleGroup, string> = { directors: "Directors", experts: "Experts" };
export const GROUP_SINGULAR: Record<PeopleGroup, string> = { directors: "director", experts: "expert" };
export const GROUP_HINT: Record<PeopleGroup, string> = {
  directors: "Board of directors and management, in the order shown on /team and /about/advisors.",
  experts: "The sales & marketing team, in the order shown on /team and the home page.",
};
export const isPeopleGroup = (x: unknown): x is PeopleGroup => x === "directors" || x === "experts";
export const peopleHref = (group: PeopleGroup) => `/admin/people?group=${group}`;
