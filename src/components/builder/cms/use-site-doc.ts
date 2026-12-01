"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers";
import { useToast } from "@/components/ui/toast";
import { editList, ensureList, mergeContent, setByPath, type EditPatch } from "@/lib/content/merge";
import type { SiteContent } from "@/lib/content/schema";
import { ApiError, sitesApi } from "@/lib/sites/client";
import type { SiteRecord } from "@/lib/sites/types";

export type SaveState = "idle" | "saving" | "saved" | "error";
type ListOp = Parameters<typeof editList>[2];

/** The operations CMS forms use. Every one produces a validated document and a new saved version. */
export type DocApi = {
  content: SiteContent;
  /** Bumped when an edit was rejected, so uncontrolled inputs reset to the real value. */
  resetKey: number;
  set: (path: string, value: unknown, note?: string) => void;
  patch: (patch: EditPatch, note?: string) => void;
  list: (path: string, op: ListOp, note?: string) => void;
  ensure: (path: string) => void;
};

/** Loads one site and gives CMS screens validated, debounced, auto-saved edits. */
export function useSiteDoc(id: string) {
  const toast = useToast();
  const { t } = useI18n();
  const [site, setSite] = useState<SiteRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [resetKey, setResetKey] = useState(0);
  const siteRef = useRef<SiteRecord | null>(null);
  const pending = useRef<{ content: SiteContent; note: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let active = true;
    sitesApi.get(id).then(
      (loaded) => {
        if (!active) return;
        siteRef.current = loaded;
        setSite(loaded);
      },
      (err: unknown) => active && setError(err instanceof ApiError && err.status === 404 ? t("editor.notFound") : err instanceof Error ? err.message : t("g.error")),
    );
    return () => {
      active = false;
    };
    // The error text is looked up once; later language changes don't need a reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const job = pending.current;
    if (!job) return;
    pending.current = null;
    setSave("saving");
    try {
      const saved = await sitesApi.save(id, job.content, job.note);
      // Keep what's on screen (the user may have kept typing); only take the server's bookkeeping.
      const merged = siteRef.current ? { ...siteRef.current, canUndo: saved.canUndo, updatedAt: saved.updatedAt, status: saved.status } : saved;
      siteRef.current = merged;
      setSite(merged);
      setSave(pending.current ? "saving" : "saved");
      window.setTimeout(() => setSave((state) => (state === "saved" ? "idle" : state)), 1500);
    } catch (err) {
      setSave("error");
      toast.show(err instanceof Error ? err.message : t("g.error"), { tone: "error" });
    }
  }, [id, toast, t]);

  // Save anything still waiting when leaving the screen.
  useEffect(
    () => () => {
      if (pending.current) void sitesApi.save(id, pending.current.content, pending.current.note).catch(() => undefined);
    },
    [id],
  );

  const edit = useCallback(
    (change: (content: SiteContent) => SiteContent, note = "Edited in the content manager") => {
      const current = siteRef.current;
      if (!current) return;
      try {
        const content = change(current.content);
        const next = { ...current, content };
        siteRef.current = next;
        setSite(next);
        pending.current = { content, note };
        setSave("saving");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => void flush(), 700);
      } catch {
        setResetKey((n) => n + 1);
        toast.show(t("g.needName"), { tone: "error" });
      }
    },
    [flush, toast, t],
  );

  const replace = useCallback((next: SiteRecord) => {
    siteRef.current = next;
    pending.current = null;
    setSite(next);
  }, []);

  const undo = useCallback(async () => {
    const current = siteRef.current;
    if (!current) return;
    await flush();
    try {
      replace(await sitesApi.undo(current.id));
      toast.show(t("editor.undone"), { tone: "success" });
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t("editor.nothingToUndo"), { tone: "info" });
    }
  }, [flush, replace, toast, t]);

  const doc: DocApi | null = site && {
    content: site.content,
    resetKey,
    set: (path, value, note) => edit((content) => setByPath(content, path, value), note),
    patch: (patch, note) => edit((content) => mergeContent(content, patch), note),
    list: (path, op, note) => edit((content) => editList(content, path, op), note),
    ensure: (path) => edit((content) => ensureList(content, path)),
  };

  return { site, doc, error, save, undo, replace, edit, flush };
}
