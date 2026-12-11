"use client";
import clsx from "clsx";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

export type ToastType = "success" | "error" | "info";
export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}
interface ToastApi {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  dismiss: (id: number) => void;
}

const Ctx = createContext<ToastApi | null>(null);

const ICON = { success: CheckCircle2, error: AlertCircle, info: Info };
const TONE = { success: "border-brand/30 text-brand-dark", error: "border-red-300 text-red-700", info: "border-line text-ink" };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (message: string, type: ToastType = "info") => {
      const id = ++seq.current;
      setItems((xs) => [...xs.slice(-4), { id, type, message }]);
      window.setTimeout(() => dismiss(id), type === "error" ? 8000 : 4000);
    },
    [dismiss],
  );
  const api = useMemo<ToastApi>(
    () => ({ toast, success: (m) => toast(m, "success"), error: (m) => toast(m, "error"), info: (m) => toast(m, "info"), dismiss }),
    [toast, dismiss],
  );
  return (
    <Ctx value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:right-4 sm:left-auto">
        {items.map((t) => {
          const Icon = ICON[t.type];
          return (
            <div key={t.id} role="status" className={clsx("pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-md border bg-white px-3 py-2 text-[13px] shadow-lg", TONE[t.type])}>
              <Icon size={16} className="mt-0.5 shrink-0" />
              <span className="flex-1 text-ink">{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="-m-1 rounded p-1 text-muted hover:text-ink">
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx>
  );
}

export function useToast(): ToastApi {
  const api = useContext(Ctx);
  if (!api) throw new Error("useToast must be used inside <ToastProvider> (the admin layout provides one)");
  return api;
}
