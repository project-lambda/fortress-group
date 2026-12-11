"use client";
import Link from "next/link";
import clsx from "clsx";

export interface Tab {
  id: string;
  label: string;
  count?: number;
  /** navigate instead of calling onChange */
  href?: string;
}
export interface TabsProps {
  tabs: Tab[];
  value: string;
  onChange?: (id: string) => void;
  className?: string;
}

export default function Tabs({ tabs, value, onChange, className }: TabsProps) {
  return (
    <div role="tablist" className={clsx("flex gap-1 overflow-x-auto border-b border-line scrollbar-thin", className)}>
      {tabs.map((t) => {
        const active = t.id === value;
        const cls = clsx(
          "-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-[13px] font-medium transition",
          active ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink",
        );
        const inner = (
          <>
            {t.label}
            {t.count !== undefined && <span className={clsx("rounded-full px-1.5 text-[11px]", active ? "bg-brand-light text-brand" : "bg-paper text-muted")}>{t.count}</span>}
          </>
        );
        return t.href ? (
          <Link key={t.id} role="tab" aria-selected={active} href={t.href} className={cls}>
            {inner}
          </Link>
        ) : (
          <button key={t.id} role="tab" type="button" aria-selected={active} onClick={() => onChange?.(t.id)} className={cls}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}
