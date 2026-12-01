"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, CloudUpload, ExternalLink, Hand, LayoutList, Loader2, Monitor, Palette, Rocket, Smartphone, Tablet, Undo2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n, useSession } from "@/components/providers";
import { EditorContext, type EditorApi } from "@/components/site/editor-context";
import { SiteRenderer } from "@/components/site/site-renderer";
import { Button, ButtonLink } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { mergeContent, setByPath } from "@/lib/content/merge";
import type { SiteContent, SiteTheme } from "@/lib/content/schema";
import { publicSiteUrl } from "@/lib/env";
import { ApiError, sitesApi } from "@/lib/sites/client";
import { PhotoError, preparePhoto } from "@/lib/sites/photos-client";
import type { SiteRecord } from "@/lib/sites/types";
import { makeEditorUi } from "@/components/site/editor-ui";
import { Confetti } from "../generating";
import { ChatDock, type ChatMessage } from "./chat-dock";
import { DesignSheet } from "./design-sheet";
import { PublishSheet } from "./publish-sheet";

type SaveState = "idle" | "saving" | "saved" | "error";

/** Widths the preview can be shown at. The site lays out by its own width (CSS container queries). */
type Device = "phone" | "tablet" | "desktop";
const DEVICES: Array<{ id: Device; icon: typeof Monitor; label: "editor.viewPhone" | "editor.viewTablet" | "editor.viewDesktop"; width: string }> = [
  { id: "phone", icon: Smartphone, label: "editor.viewPhone", width: "md:max-w-[390px]" },
  { id: "tablet", icon: Tablet, label: "editor.viewTablet", width: "md:max-w-[820px]" },
  { id: "desktop", icon: Monitor, label: "editor.viewDesktop", width: "md:max-w-[1280px]" },
];

function initialDevice(): Device {
  if (typeof window === "undefined") return "phone";
  return window.innerWidth >= 1024 ? "desktop" : window.innerWidth >= 720 ? "tablet" : "phone";
}

function DeviceSwitch({ value, onChange, label, names }: { value: Device; onChange: (device: Device) => void; label: string; names: Record<Device, string> }) {
  return (
    <div role="radiogroup" aria-label={label} className="hidden items-center gap-0.5 rounded-full bg-paper-2 p-1 ring-1 ring-line md:flex">
      {DEVICES.map(({ id, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          onClick={() => onChange(id)}
          title={names[id]}
          className={cn("relative flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors", value === id ? "text-ink" : "text-ink-3 hover:text-ink-2")}
        >
          {value === id && <motion.span layoutId="editor-device" className="absolute inset-0 rounded-full bg-white shadow-soft" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
          <Icon className="relative size-4" />
          <span className="relative hidden lg:inline">{names[id]}</span>
        </button>
      ))}
    </div>
  );
}

/** Sets an image URL by path, creating a gallery slot when adding a new photo. */
function setImage(content: SiteContent, path: string, url: string): SiteContent {
  const gallery = /^sections\.(\d+)\.images\.(\d+)\.url$/.exec(path);
  if (gallery) {
    const index = Number(gallery[1]);
    const section = content.sections[index];
    if (section?.type === "gallery" && Number(gallery[2]) >= (section.images?.length ?? 0)) {
      const sections = content.sections.map((item, i) => (i === index && item.type === "gallery" ? { ...item, images: [...(item.images ?? []), { url, alt: content.business.name, caption: undefined }] } : item));
      return { ...content, sections };
    }
  }
  return setByPath(content, path, url);
}

export function Editor({ id }: { id: string }) {
  const { t } = useI18n();
  const { mode } = useSession();
  const toast = useToast();
  const params = useSearchParams();
  const [site, setSite] = useState<SiteRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [busySection, setBusySection] = useState<string | null>(null);
  const [chatBusy, setChatBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [designOpen, setDesignOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [device, setDevice] = useState<Device>("phone");
  const [fresh] = useState(() => params.get("fresh") === "1");
  const fileInput = useRef<HTMLInputElement>(null);
  const imagePath = useRef<string | null>(null);
  const siteRef = useRef<SiteRecord | null>(null);
  const themeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    siteRef.current = site;
  }, [site]);

  useEffect(() => {
    let active = true;
    sitesApi.get(id).then(
      (loaded) => active && setSite(loaded),
      (error: unknown) => active && setLoadError(error instanceof ApiError && error.status === 404 ? t("editor.notFound") : error instanceof Error ? error.message : t("g.error")),
    );
    const timer = window.setTimeout(() => setShowHint(false), 6000);
    // Start the preview at the size of the screen being used (phones always see the full-width site).
    setDevice(initialDevice());
    if (fresh) window.history.replaceState(null, "", `/sites/${id}`);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [id, t, fresh]);

  /** Optimistic save: show the change instantly, persist as a new version. */
  const persist = useCallback(
    async (content: SiteContent, note: string) => {
      const current = siteRef.current;
      if (!current) return;
      setSite({ ...current, content });
      setSave("saving");
      try {
        const saved = await sitesApi.save(current.id, content, note);
        setSite(saved);
        setSave("saved");
        window.setTimeout(() => setSave((state) => (state === "saved" ? "idle" : state)), 1600);
      } catch (error) {
        setSave("error");
        setSite(current);
        toast.show(error instanceof Error ? error.message : t("g.error"), { tone: "error" });
      }
    },
    [toast, t],
  );

  const undo = useCallback(async () => {
    const current = siteRef.current;
    if (!current?.canUndo) {
      toast.show(t("editor.nothingToUndo"), { tone: "info" });
      return;
    }
    try {
      setSite(await sitesApi.undo(current.id));
      toast.show(t("editor.undone"), { tone: "success" });
      navigator.vibrate?.(10);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : t("g.error"), { tone: "error" });
    }
  }, [t, toast]);

  const ui = useMemo(() => makeEditorUi(t), [t]);
  const editorApi = useMemo<EditorApi>(
    () => ({
      busySection,
      ui,
      onText: (path, value) => {
        const current = siteRef.current;
        if (!current) return;
        try {
          void persist(setByPath(current.content, path, value), "Edited text");
        } catch {
          toast.show(t("g.needName"), { tone: "error" });
        }
      },
      onImage: (path) => {
        imagePath.current = path;
        fileInput.current?.click();
      },
      onRewrite: async (sectionId) => {
        const current = siteRef.current;
        if (!current) return;
        setBusySection(sectionId);
        try {
          setSite(await sitesApi.rewrite(current.id, sectionId));
          toast.show(t("g.freshWords"), { tone: "success", action: { label: t("editor.undo"), onClick: () => void undo() } });
        } catch (error) {
          toast.show(error instanceof Error ? error.message : t("g.error"), { tone: "error" });
        } finally {
          setBusySection(null);
        }
      },
      onRemove: (sectionId) => {
        const current = siteRef.current;
        if (!current) return;
        void persist(mergeContent(current.content, { removeSectionIds: [sectionId] }), "Removed a section").then(() =>
          toast.show(t("g.sectionRemoved"), { tone: "info", action: { label: t("editor.undo"), onClick: () => void undo() }, duration: 5000 }),
        );
      },
    }),
    [busySection, ui, persist, toast, t, undo],
  );

  async function onFile(files: FileList | null) {
    const file = files?.[0];
    const path = imagePath.current;
    const current = siteRef.current;
    if (!file || !path || !current) return;
    setSave("saving");
    try {
      const blob = await preparePhoto(file);
      const url = await sitesApi.uploadPhoto(blob, mode === "cloud" ? current.id : undefined);
      await persist(setImage(siteRef.current?.content ?? current.content, path, url), "Changed a photo");
    } catch (error) {
      setSave("error");
      toast.show(error instanceof PhotoError ? t("wizard.photoError") : error instanceof Error ? error.message : t("g.uploadFailed"), { tone: "error" });
    }
  }

  async function chat(instruction: string) {
    const current = siteRef.current;
    if (!current) return;
    setMessages((list) => [...list, { id: Date.now(), role: "user", text: instruction }]);
    setChatBusy(true);
    try {
      const result = await sitesApi.chat(current.id, instruction);
      setSite(result.site);
      setMessages((list) => [...list, { id: Date.now() + 1, role: "ai", text: result.reply }]);
      if (result.changed) navigator.vibrate?.(12);
    } catch (error) {
      setMessages((list) => [...list, { id: Date.now() + 1, role: "ai", text: error instanceof Error ? error.message : t("g.error"), error: true }]);
    } finally {
      setChatBusy(false);
    }
  }

  function changeTheme(theme: Partial<SiteTheme>) {
    const current = siteRef.current;
    if (!current) return;
    const content = mergeContent(current.content, { theme });
    setSite({ ...current, content });
    window.clearTimeout(themeTimer.current);
    themeTimer.current = window.setTimeout(() => void persist(content, "Changed design"), 700);
  }

  if (loadError) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <AlertTriangle className="mx-auto size-10 text-danger" />
          <p className="mt-4 font-display text-xl font-bold">{loadError}</p>
          <ButtonLink href="/sites" className="mt-6" variant="outline">
            <ArrowLeft className="size-4" /> {t("sites.title")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (!site) {
    return (
      <div className="min-h-dvh">
        <div className="flex h-16 items-center gap-3 border-b border-line px-4">
          <div className="skeleton size-10 rounded-full" />
          <div className="skeleton h-5 w-40 rounded-lg" />
        </div>
        <div className="space-y-4 p-4">
          <div className="skeleton h-[52dvh] rounded-3xl" />
          <div className="skeleton h-6 w-3/4 rounded-lg" />
          <div className="skeleton h-4 w-1/2 rounded-lg" />
        </div>
      </div>
    );
  }

  const liveUrl = mode === "demo" ? `/preview/${site.id}` : publicSiteUrl(site.slug, site.customDomain);

  return (
    <div className="min-h-dvh bg-paper-2">
      {fresh && <Confetti />}
      {/* Top bar */}
      <div className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 px-3 md:max-w-none md:px-5 lg:px-8">
          <Link href="/sites" className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-paper-2" aria-label={t("common.back")}>
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-bold">{site.content.business.name}</p>
            <AnimatePresence mode="wait">
              <motion.p key={save} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex items-center gap-1 text-xs text-ink-3">
                {save === "saving" ? (
                  <>
                    <Loader2 className="size-3 animate-spin" /> {t("editor.saving")}
                  </>
                ) : save === "saved" ? (
                  <>
                    <Check className="size-3 text-success" /> {t("editor.saved")}
                  </>
                ) : save === "error" ? (
                  <>
                    <CloudUpload className="size-3 text-danger" /> {t("g.notSaved")}
                  </>
                ) : site.status === "published" ? (
                  <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-semibold text-success">
                    <span className="size-1.5 animate-pulse rounded-full bg-success" /> {t("sites.live")} <ExternalLink className="size-3" />
                  </a>
                ) : (
                  t("sites.draft")
                )}
              </motion.p>
            </AnimatePresence>
          </div>
          <DeviceSwitch value={device} onChange={setDevice} label={t("editor.previewAs")} names={{ phone: t("editor.viewPhone"), tablet: t("editor.viewTablet"), desktop: t("editor.viewDesktop") }} />
          <div className="hidden w-2 md:block lg:w-4" aria-hidden="true" />
          <button onClick={undo} disabled={!site.canUndo} className="grid size-10 place-items-center rounded-full text-ink-2 transition hover:bg-paper-2 disabled:opacity-30" aria-label={t("editor.undo")}>
            <Undo2 className="size-5" />
          </button>
          <Link href={`/sites/${site.id}/content`} className="grid size-10 place-items-center rounded-full text-ink-2 transition hover:bg-paper-2" aria-label={t("cms.openCms")} title={t("cms.openCms")}>
            <LayoutList className="size-5" />
          </Link>
          <button onClick={() => setDesignOpen(true)} className="grid size-10 place-items-center rounded-full text-ink-2 transition hover:bg-paper-2" aria-label={t("editor.design")}>
            <Palette className="size-5" />
          </button>
          <Button size="sm" variant="amber" onClick={() => setPublishOpen(true)} className="shadow-none">
            <Rocket className="size-4" />
            {site.status === "published" ? t("editor.update") : t("editor.publish")}
          </Button>
        </div>
      </div>

      {/* Tap-to-edit hint */}
      <AnimatePresence>
        {showHint && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="pointer-events-none sticky top-[4.5rem] z-30 flex justify-center">
            <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-card">
              <motion.span animate={{ y: [0, -3, 0] }} transition={{ duration: 1, repeat: Infinity }}>
                <Hand className="size-4 text-amber" />
              </motion.span>
              {t("editor.tapHint")}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live preview */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={cn("mx-auto max-w-2xl pb-40 transition-[max-width] duration-500 ease-out sm:px-3 sm:pt-3 md:px-6 md:pt-5", DEVICES.find((item) => item.id === device)?.width)}
      >
        {device === "desktop" && (
          <div className="hidden h-9 items-center gap-1.5 rounded-t-[1.25rem] border-b border-line bg-white px-4 md:flex" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-[#ff6159]" />
            <span className="size-2.5 rounded-full bg-[#ffbd2e]" />
            <span className="size-2.5 rounded-full bg-[#28c941]" />
            <span className="mx-auto truncate rounded-full bg-paper-2 px-4 py-0.5 text-xs text-ink-3">{liveUrl.replace(/^https?:\/\//, "")}</span>
          </div>
        )}
        <div
          className={cn("overflow-hidden bg-white shadow-card sm:rounded-[1.75rem]", device === "desktop" && "md:rounded-t-none md:rounded-b-[1.25rem]", device === "phone" && "md:rounded-[2.2rem] md:ring-[10px] md:ring-ink")}
          onClickCapture={(event) => {
            // Inside the editor, links shouldn't navigate away.
            const anchor = (event.target as HTMLElement).closest("a");
            if (anchor) event.preventDefault();
          }}
        >
          <EditorContext.Provider value={editorApi}>
            <SiteRenderer content={site.content} templateId={site.templateId} editable ui={ui} />
          </EditorContext.Provider>
        </div>
      </motion.div>

      <ChatDock messages={messages} busy={chatBusy} onSend={chat} />

      <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(event) => void onFile(event.target.files).finally(() => (event.target.value = ""))} />
      <DesignSheet open={designOpen} onClose={() => setDesignOpen(false)} content={site.content} onChange={changeTheme} />
      <PublishSheet open={publishOpen} onClose={() => setPublishOpen(false)} site={site} onPublished={setSite} />
    </div>
  );
}
