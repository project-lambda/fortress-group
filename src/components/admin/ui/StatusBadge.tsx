import clsx from "clsx";

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";
export interface StatusBadgeProps {
  status: string;
  /** defaults to a readable version of status */
  label?: string;
  tone?: Tone;
  className?: string;
}

const TONE: Record<Tone, string> = {
  neutral: "bg-gray-100 text-gray-700",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  info: "bg-sky-50 text-sky-700",
  brand: "bg-brand-light text-brand-dark",
};

/** Project, news, lead and publish statuses share one look. */
export const STATUS_TONE: Record<string, Tone> = {
  // projects
  "sale-ongoing": "brand",
  ongoing: "info",
  completed: "success",
  upcoming: "neutral",
  // publish / news
  published: "success",
  draft: "neutral",
  queued: "warning",
  in_progress: "warning",
  success: "success",
  failure: "danger",
  cancelled: "neutral",
  // leads
  new: "brand",
  contacted: "info",
  "visit-booked": "warning",
  won: "success",
  lost: "danger",
  spam: "neutral",
  // concerns
  active: "success",
  "coming-soon": "neutral",
};

export const statusLabel = (s: string) => s.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default function StatusBadge({ status, label, tone, className }: StatusBadgeProps) {
  return (
    <span className={clsx("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap", TONE[tone ?? STATUS_TONE[status] ?? "neutral"], className)}>
      {label ?? statusLabel(status)}
    </span>
  );
}
