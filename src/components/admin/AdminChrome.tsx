"use client";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, ExternalLink, Menu, Rocket, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useAdminConfig } from "./AdminConfig";
import { NAV, isActive } from "./nav";

// Collapsed state persists in localStorage; read through useSyncExternalStore so the server renders it expanded.
const COLLAPSE_KEY = "fg:admin:sidebar";
const listeners = new Set<() => void>();
const collapsedStore = {
  subscribe(cb: () => void) {
    listeners.add(cb);
    window.addEventListener("storage", cb);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", cb);
    };
  },
  get: () => window.localStorage.getItem(COLLAPSE_KEY) === "collapsed",
  getServer: () => false,
  set(v: boolean) {
    window.localStorage.setItem(COLLAPSE_KEY, v ? "collapsed" : "open");
    listeners.forEach((cb) => cb());
  },
};

/**
 * Sidebar + top bar around every admin page except /admin/login. The sidebar collapses to icons on desktop and
 * becomes a drawer below lg. `userMenu` is a server-rendered slot (reads the session behind Suspense).
 */
export default function AdminChrome({ userMenu, children }: { userMenu: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const { previewUrl, contentBranch } = useAdminConfig();
  const collapsed = useSyncExternalStore(collapsedStore.subscribe, collapsedStore.get, collapsedStore.getServer);
  const [drawer, setDrawer] = useState(false);
  const toggleCollapsed = () => collapsedStore.set(!collapsed);

  if (pathname === "/admin/login") return <>{children}</>;

  const nav = (
    <nav className="flex-1 overflow-y-auto px-2 py-3 scrollbar-thin">
      {NAV.map((group, gi) => (
        <div key={group.label ?? gi} className={clsx(gi > 0 && "mt-4")}>
          {group.label && !collapsed && <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">{group.label}</p>}
          {group.label && collapsed && <div className="mx-2 mb-2 border-t border-line" />}
          <ul className="grid gap-0.5">
            {group.items.map((item) => {
              const active = isActive(item, pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setDrawer(false)}
                    className={clsx(
                      "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition",
                      active ? "bg-brand-light font-medium text-brand-dark" : "text-ink/80 hover:bg-black/5 hover:text-ink",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <item.icon size={16} className={clsx("shrink-0", active ? "text-brand" : "text-muted")} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link href="/admin" className="flex items-center gap-2 px-3 py-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-brand font-semibold text-white">F</span>
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-[13px] font-semibold">Fortress Group</span>
          <span className="block text-[10px] uppercase tracking-wider text-muted">Back office</span>
        </span>
      )}
    </Link>
  );

  return (
    <div className="flex min-h-dvh">
      {/* desktop sidebar */}
      <aside className={clsx("hidden shrink-0 flex-col border-r border-line bg-white lg:flex sticky top-0 h-dvh transition-[width]", collapsed ? "w-14" : "w-56")}>
        {brand}
        {nav}
        <button type="button" onClick={toggleCollapsed} className="flex items-center justify-center gap-2 border-t border-line py-2 text-xs text-muted hover:text-ink" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          {!collapsed && "Collapse"}
        </button>
      </aside>

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between pr-2">
              {brand}
              <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className="rounded p-2 text-muted hover:text-ink">
                <X size={18} />
              </button>
            </div>
            {nav}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-12 items-center gap-2 border-b border-line bg-white/90 px-3 backdrop-blur sm:px-5">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" className="-ml-1 rounded p-1.5 text-muted hover:text-ink lg:hidden">
            <Menu size={18} />
          </button>
          {contentBranch !== "main" && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">branch: {contentBranch}</span>}
          <div className="ml-auto flex items-center gap-2">
            <a href={previewUrl} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[13px] font-medium hover:bg-paper">
              <ExternalLink size={14} /> <span className="hidden sm:inline">Preview</span>
            </a>
            <Link href="/admin/publish" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-[13px] font-medium text-white hover:bg-brand-dark">
              <Rocket size={14} /> Publish
            </Link>
            {userMenu}
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-5 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
