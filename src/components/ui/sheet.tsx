"use client";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/components/providers";

/** Thumb-friendly bottom sheet: drag the handle down to close, tap outside, or press Escape. */
export function Sheet({ open, onClose, title, children, className }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; className?: string }) {
  const controls = useDragControls();
  const titleId = useId();
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined}>
          <motion.div
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className={cn("safe-bottom relative w-full max-w-lg rounded-t-[2rem] bg-white px-5 pt-3 shadow-[0_-20px_60px_-20px_rgb(20_18_31/0.35)]", className)}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 340 }}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.7 }}
            onDragEnd={(_event: PointerEvent, info: PanInfo) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
          >
            <div className="flex touch-none cursor-grab justify-center pb-2 active:cursor-grabbing" onPointerDown={(event) => controls.start(event)}>
              <span className="h-1.5 w-12 rounded-full bg-ink/15" />
            </div>
            {title && (
              <div className="mb-3 flex items-start justify-between gap-3">
                <h2 id={titleId} className="font-display text-xl font-bold tracking-tight">
                  {title}
                </h2>
                <button onClick={onClose} className="-mr-1 grid size-9 place-items-center rounded-full bg-paper-2 text-ink-2 transition hover:bg-line" aria-label={t("g.close")}>
                  <X className="size-4.5" />
                </button>
              </div>
            )}
            <div className="max-h-[78dvh] overflow-y-auto overscroll-contain pb-2">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
