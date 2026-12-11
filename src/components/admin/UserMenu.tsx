import { getSession } from "@/server/auth";
import { signOut } from "@/server/actions/auth";
import UserMenuClient from "./UserMenuClient";

/** Server component: reads the session cookie, so it renders behind <Suspense> in the admin layout. */
export default async function UserMenu() {
  const user = await getSession();
  if (!user) return null;
  return <UserMenuClient user={user} signOut={signOut} />;
}

export function UserMenuSkeleton() {
  return <span className="h-8 w-8 rounded-full bg-paper" aria-hidden />;
}
