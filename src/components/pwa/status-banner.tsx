"use client";
import { AnimatePresence, motion } from "motion/react";
import { FlaskConical, WifiOff } from "lucide-react";
import { useI18n, useSession } from "@/components/providers";
import { useOnline } from "./use-online";

/** Offline banner (always) and a slim demo-mode note. */
export function StatusBanner() {
  const online = useOnline();
  const { t } = useI18n();
  const { mode } = useSession();
  return (
    <>
      <AnimatePresence>
        {!online && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-ink text-white"
            role="status"
          >
            <p className="flex items-center justify-center gap-2 px-4 py-2 text-center text-[0.82rem] font-medium">
              <WifiOff className="size-4 shrink-0 text-amber" />
              {t("common.offline")}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      {mode === "demo" && (
        <p className="flex items-center justify-center gap-1.5 bg-amber-100 px-4 py-1.5 text-center text-[0.75rem] font-semibold text-ink-2">
          <FlaskConical className="size-3.5 shrink-0" />
          {t("common.demo")}
        </p>
      )}
    </>
  );
}
