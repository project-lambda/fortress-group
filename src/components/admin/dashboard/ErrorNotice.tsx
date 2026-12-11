import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/admin/ui";

/** A GitHub or server error, worded for an admin, in place of the data that could not load. */
export default function ErrorNotice({ title, error, className }: { title: string; error: unknown; className?: string }) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <Card className={className}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle size={14} />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold">{title}</p>
          <p className="mt-0.5 break-words text-xs text-muted">{message}</p>
        </div>
      </div>
    </Card>
  );
}
