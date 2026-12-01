"use client";
import { motion } from "motion/react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/components/providers";
import { cn } from "@/lib/cn";

const inputBase = "w-full rounded-xl bg-paper-2 px-3.5 text-[0.95rem] outline-none ring-1 ring-transparent transition placeholder:text-ink-3/60 focus:bg-white focus:ring-2 focus:ring-brand";

/**
 * Text input that saves when you leave it. It is uncontrolled and keyed by the saved value, so a
 * half-typed (or temporarily empty) value never gets dropped by the content validator mid-typing.
 */
export function Field({ label, value, onCommit, placeholder, multiline, hint, type = "text", maxLength, resetKey = 0, className }: { label: string; value?: string; onCommit: (value: string) => void; placeholder?: string; multiline?: boolean; hint?: string; type?: "text" | "tel" | "email" | "url"; maxLength?: number; resetKey?: number; className?: string }) {
  const commit = (next: string) => {
    const trimmed = next.trim();
    if (trimmed !== (value ?? "")) onCommit(trimmed);
  };
  const key = `${value ?? ""}|${resetKey}`;
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 flex items-baseline justify-between gap-2 text-[0.78rem] font-bold tracking-wide text-ink-2">
        {label}
        {hint && <span className="font-medium tracking-normal text-ink-3">{hint}</span>}
      </span>
      {multiline ? (
        <textarea key={key} defaultValue={value ?? ""} rows={4} maxLength={maxLength} placeholder={placeholder} onBlur={(event) => commit(event.target.value)} className={cn(inputBase, "resize-y py-3 leading-relaxed")} />
      ) : (
        <input
          key={key}
          type={type}
          inputMode={type === "tel" ? "tel" : type === "email" ? "email" : type === "url" ? "url" : undefined}
          defaultValue={value ?? ""}
          maxLength={maxLength}
          placeholder={placeholder}
          autoCapitalize={type === "text" ? undefined : "none"}
          enterKeyHint="done"
          onBlur={(event) => commit(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className={cn(inputBase, "h-12")}
        />
      )}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 text-sm font-semibold">
      <span className={cn("relative h-6 w-10 rounded-full transition-colors", checked ? "bg-brand" : "bg-ink/20")}>
        <motion.span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow" animate={{ x: checked ? 16 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </span>
      {label}
    </button>
  );
}

export function SelectField({ label, value, options, onChange }: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[0.78rem] font-bold tracking-wide text-ink-2">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={cn(inputBase, "h-12 appearance-none")}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function IconButton({ onClick, label, children, tone = "default", disabled }: { onClick: () => void; label: string; children: ReactNode; tone?: "default" | "danger"; disabled?: boolean }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn("grid size-9 shrink-0 place-items-center rounded-xl transition disabled:opacity-30", tone === "danger" ? "text-danger hover:bg-danger/10" : "text-ink-2 hover:bg-paper-2")}
    >
      {children}
    </motion.button>
  );
}

/** A repeatable group of rows (menu items, FAQs…) with add, reorder and delete. */
export function ItemList<T>({ items, onAdd, onRemove, onMove, addLabel, render, empty }: { items: T[]; onAdd: () => void; onRemove: (index: number) => void; onMove: (from: number, to: number) => void; addLabel: string; render: (item: T, index: number) => ReactNode; empty?: string }) {
  const { t } = useI18n();
  return (
    <div className="space-y-2.5">
      {!items.length && empty && <p className="rounded-xl bg-paper-2 px-3.5 py-3 text-sm text-ink-3">{empty}</p>}
      {items.map((item, index) => (
        <motion.div layout key={index} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white p-3 ring-1 ring-line">
          <div className="space-y-2.5">{render(item, index)}</div>
          <div className="mt-2.5 flex items-center justify-end gap-0.5 border-t border-line/70 pt-2">
            <IconButton label={t("g.moveUp")} onClick={() => onMove(index, index - 1)} disabled={index === 0}>
              <ArrowUp className="size-4" />
            </IconButton>
            <IconButton label={t("g.moveDown")} onClick={() => onMove(index, index + 1)} disabled={index === items.length - 1}>
              <ArrowDown className="size-4" />
            </IconButton>
            <IconButton label={t("cms.delete")} tone="danger" onClick={() => onRemove(index)}>
              <Trash2 className="size-4" />
            </IconButton>
          </div>
        </motion.div>
      ))}
      <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onAdd} className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-brand/30 text-sm font-bold text-brand transition hover:bg-brand-50">
        <Plus className="size-4" /> {addLabel}
      </motion.button>
    </div>
  );
}
