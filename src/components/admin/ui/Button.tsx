"use client";
import Link from "next/link";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  /** shows a spinner and disables the button */
  loading?: boolean;
  icon?: ReactNode;
  /** render as a link */
  href?: string;
  target?: string;
}

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark border-transparent shadow-xs",
  secondary: "bg-white text-ink border-line hover:bg-paper shadow-xs",
  ghost: "bg-transparent text-ink border-transparent hover:bg-black/5",
  danger: "bg-red-600 text-white border-transparent hover:bg-red-700 shadow-xs",
};

export default function Button({ variant = "secondary", size = "md", loading, icon, href, target, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  const cls = clsx(
    "inline-flex items-center justify-center gap-1.5 rounded-md border font-medium whitespace-nowrap transition select-none",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:opacity-50 disabled:pointer-events-none",
    size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
    VARIANT[variant],
    className,
  );
  const inner = (
    <>
      {loading ? <Loader2 size={14} className="animate-spin" /> : icon}
      {children}
    </>
  );
  if (href) {
    return (
      <Link href={href} target={target} className={cls} aria-disabled={disabled || loading || undefined}>
        {inner}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  );
}
