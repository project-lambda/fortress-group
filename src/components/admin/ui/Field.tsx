import clsx from "clsx";
import type { ReactNode } from "react";

export interface FieldProps {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  /** lay the label beside the control on wide screens */
  inline?: boolean;
  className?: string;
  children: ReactNode;
}

export default function Field({ label, htmlFor, hint, error, required, inline, className, children }: FieldProps) {
  return (
    <div className={clsx(inline ? "grid gap-1.5 sm:grid-cols-[180px_1fr] sm:items-start sm:gap-4" : "grid gap-1.5", className)}>
      <label htmlFor={htmlFor} className={clsx("text-xs font-medium text-ink/80", inline && "sm:pt-2")}>
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      <div className="grid gap-1">
        {children}
        {error ? <p className="text-xs text-red-600">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
      </div>
    </div>
  );
}
