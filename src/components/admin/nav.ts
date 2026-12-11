// Sidebar structure of the back office. Feature sessions may correct a label; routes stay as in the plan (section 7).
import type { LucideIcon } from "lucide-react";
import { Activity, Award, Building2, FileText, Image, Inbox, LayoutDashboard, MapPin, Newspaper, Rocket, Settings, Users, UserSquare2, FolderKanban } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** exact match only (the dashboard), otherwise the item is active for every path below href */
  exact?: boolean;
}
export interface NavGroup {
  label: string | null;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  { label: null, items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }] },
  {
    label: "Content",
    items: [
      { href: "/admin/projects", label: "Projects", icon: FolderKanban },
      { href: "/admin/media", label: "Media", icon: Image },
      { href: "/admin/company", label: "Company", icon: Building2 },
      { href: "/admin/pages", label: "Pages", icon: FileText },
      { href: "/admin/people", label: "People", icon: UserSquare2 },
      { href: "/admin/news", label: "News", icon: Newspaper },
      { href: "/admin/awards", label: "Awards", icon: Award },
      { href: "/admin/areas", label: "Areas", icon: MapPin },
    ],
  },
  { label: "Inbox", items: [{ href: "/admin/leads", label: "Leads", icon: Inbox }] },
  {
    label: "Site",
    items: [
      { href: "/admin/publish", label: "Publish", icon: Rocket },
      { href: "/admin/activity", label: "Activity", icon: Activity },
      { href: "/admin/settings", label: "Settings", icon: Settings, exact: true },
      { href: "/admin/settings/users", label: "Users", icon: Users },
    ],
  },
];

export function isActive(item: NavItem, pathname: string) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
}
