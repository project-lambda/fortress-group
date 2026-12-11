"use client";
import { LogOut, Settings, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SessionUser } from "@/lib/schemas";

export default function UserMenuClient({ user, signOut }: { user: SessionUser; signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} title={user.email} className="grid h-8 w-8 place-items-center rounded-full bg-brand-light text-xs font-semibold text-brand-dark ring-brand/30 hover:ring-2">
        {initials}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-1 w-56 overflow-hidden rounded-md border border-line bg-white py-1 text-[13px] shadow-lg">
          <div className="border-b border-line px-3 py-2">
            <p className="truncate font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-brand">{user.role}</p>
          </div>
          <Link role="menuitem" href="/admin/settings/users" className="flex items-center gap-2 px-3 py-1.5 hover:bg-paper">
            <Users size={14} className="text-muted" /> Users &amp; password
          </Link>
          <Link role="menuitem" href="/admin/settings" className="flex items-center gap-2 px-3 py-1.5 hover:bg-paper">
            <Settings size={14} className="text-muted" /> Site settings
          </Link>
          <form action={signOut} className="border-t border-line">
            <button role="menuitem" type="submit" className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-paper">
              <LogOut size={14} className="text-muted" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
