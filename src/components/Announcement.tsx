"use client";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";
import { settings } from "@/lib/data";

// A slim bar above the navbar, from settings.announcement (/admin/settings). Dismissal lasts for the browser session and
// is keyed on the text, so a new message shows again. The navbar is fixed to the top, so the bar also shifts it (and the
// page) down by its own height while it is visible.
const BAR = settings.announcement;
const KEY = "fg:announcement";
const STAMP = `${BAR.text}|${BAR.href}`;
const HEIGHT = "2.25rem";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function isDismissed() {
  try {
    return sessionStorage.getItem(KEY) === STAMP;
  } catch {
    return false;
  }
}

export default function Announcement() {
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => false);
  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(KEY, STAMP);
    } catch {
      /* ignore */
    }
    listeners.forEach((cb) => cb());
  }, []);
  if (!BAR.enabled || !BAR.text.trim() || dismissed) return null;

  const external = /^https?:\/\//i.test(BAR.href);
  const text = (
    <>
      <span className="truncate">{BAR.text}</span>
      {BAR.href && <ArrowUpRight size={12} className="shrink-0" />}
    </>
  );
  const linkCls = "inline-flex min-w-0 items-center gap-1.5 hover:underline underline-offset-4";
  return (
    <>
      {/* a plain (not hoisted) style element, so it leaves the document together with the bar */}
      <style>{`:root{--fg-announce:${HEIGHT}}body{padding-top:var(--fg-announce)}header.fixed.top-0{top:var(--fg-announce)}`}</style>
      <div role="region" aria-label="Announcement" className="fixed inset-x-0 top-0 z-[60] h-9 bg-gold text-ink">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-center px-12 text-[11px] sm:text-xs tracking-[0.14em] uppercase">
          {BAR.href ? (
            external ? (
              <a href={BAR.href} target="_blank" rel="noreferrer" className={linkCls}>
                {text}
              </a>
            ) : (
              <Link href={BAR.href} className={linkCls}>
                {text}
              </Link>
            )
          ) : (
            <span className="truncate">{BAR.text}</span>
          )}
        </div>
        <button type="button" onClick={dismiss} aria-label="Dismiss announcement" className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full transition-colors hover:bg-ink/15">
          <X size={14} />
        </button>
      </div>
    </>
  );
}
