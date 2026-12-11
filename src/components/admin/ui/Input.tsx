import clsx from "clsx";
import type { InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export default function Input({ invalid, className, type = "text", ...rest }: InputProps) {
  return <input type={type} aria-invalid={invalid || undefined} className={clsx("ctl", className)} {...rest} />;
}
