import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  /** disabled first option shown when the value is empty */
  placeholder?: string;
  invalid?: boolean;
}

export default function Select({ options, placeholder, invalid, className, ...rest }: SelectProps) {
  return (
    <span className={clsx("relative block", className)}>
      <select aria-invalid={invalid || undefined} className="ctl appearance-none pr-8" {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
    </span>
  );
}
