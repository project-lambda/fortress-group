"use client";
import clsx from "clsx";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  /** when set, a hidden input carries "true"/"false" in the enclosing form */
  name?: string;
  disabled?: boolean;
  className?: string;
}

export default function Switch({ checked, onChange, label, description, name, disabled, className }: SwitchProps) {
  return (
    <label className={clsx("inline-flex items-start gap-2.5", disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={clsx(
          "relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
          checked ? "bg-brand border-brand" : "bg-gray-200 border-gray-200",
        )}
      >
        <span className={clsx("absolute top-0.5 left-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition", checked && "translate-x-4")} />
      </button>
      {name && <input type="hidden" name={name} value={checked ? "true" : "false"} />}
      {(label || description) && (
        <span className="leading-tight">
          {label && <span className="block font-medium">{label}</span>}
          {description && <span className="block text-xs text-muted">{description}</span>}
        </span>
      )}
    </label>
  );
}
