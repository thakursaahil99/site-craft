"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/components/providers";
import { cn } from "@/lib/cn";

/** Sticky, thumb-friendly top bar used by builder screens. */
export function TopBar({ back, title, children, className, wide }: { back?: string | (() => void); title?: ReactNode; children?: ReactNode; className?: string; /** Use the full desktop width (screens with a side panel). */ wide?: boolean }) {
  const { t } = useI18n();
  const style = "grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-soft ring-1 ring-line transition active:scale-95";
  const backButton =
    typeof back === "string" ? (
      <Link href={back} className={style} aria-label={t("g.back")}>
        <ArrowLeft className="size-5" />
      </Link>
    ) : back ? (
      <button onClick={back} className={style} aria-label={t("g.back")}>
        <ArrowLeft className="size-5" />
      </button>
    ) : null;
  return (
    <div className={cn("sticky top-0 z-30 border-b border-line/70 bg-paper/80 backdrop-blur-xl", className)}>
      <div className={cn("mx-auto flex h-16 max-w-2xl items-center gap-3 px-4", wide && "lg:max-w-6xl lg:px-8")}>
        {backButton}
        <div className="min-w-0 flex-1 truncate font-display text-lg font-bold">{title}</div>
        {children}
      </div>
    </div>
  );
}
