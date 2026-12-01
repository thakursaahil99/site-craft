"use client";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, Undo2 } from "lucide-react";

type Tone = "success" | "error" | "info";
type Toast = { id: number; message: string; tone: Tone; action?: { label: string; onClick: () => void } };
type ToastApi = { show: (message: string, options?: { tone?: Tone; action?: Toast["action"]; duration?: number }) => void };

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback<ToastApi["show"]>((message, options) => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current.slice(-2), { id, message, tone: options?.tone ?? "info", action: options?.action }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), options?.duration ?? 3200);
  }, []);

  const api = useMemo(() => ({ show }), [show]);
  const icons = { success: CheckCircle2, error: AlertCircle, info: Info };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = icons[toast.tone];
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: -24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-card"
              >
                <Icon className={toast.tone === "error" ? "size-5 shrink-0 text-[#ff8a80]" : toast.tone === "success" ? "size-5 shrink-0 text-[#6ee7b7]" : "size-5 shrink-0 text-amber"} />
                <span>{toast.message}</span>
                {toast.action && (
                  <button
                    onClick={() => {
                      toast.action?.onClick();
                      setToasts((current) => current.filter((item) => item.id !== toast.id));
                    }}
                    className="ml-1 inline-flex items-center gap-1 rounded-lg bg-white/12 px-2.5 py-1 font-semibold text-amber"
                  >
                    <Undo2 className="size-3.5" />
                    {toast.action.label}
                  </button>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
