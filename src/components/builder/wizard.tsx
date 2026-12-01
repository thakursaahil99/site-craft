"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Wand2 } from "lucide-react";
import { useOnline } from "@/components/pwa/use-online";
import { useI18n } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { ApiError, sitesApi } from "@/lib/sites/client";
import { clearDraft, draftHasContent, emptyDraft, loadDraft, saveDraft, type WizardDraft } from "@/lib/sites/draft";
import { Confetti, Generating } from "./generating";
import { TopBar } from "./top-bar";
import { SamplePreview } from "./sample-preview";
import { DescribeStep, PhotosStep, TypeStep } from "./wizard-steps";

const STEPS = 3; // type, describe, photos — then generate
const MIN_DESCRIPTION = 10;

type GenStatus = "idle" | "working" | "queued" | "error" | "done";

export function Wizard() {
  const { t, lang: uiLang } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const online = useOnline();
  const [draft, setDraft] = useState<WizardDraft>(emptyDraft);
  const [loaded, setLoaded] = useState(false);
  const [direction, setDirection] = useState(1);
  const [status, setStatus] = useState<GenStatus>("idle");
  const [error, setError] = useState<string>();
  const running = useRef(false);

  // Restore the saved draft (and resume a queued generate).
  useEffect(() => {
    let active = true;
    void loadDraft().then((saved) => {
      if (!active) return;
      if (!saved || !draftHasContent(saved)) setDraft((current) => ({ ...current, speechLang: uiLang }));
      if (saved && draftHasContent(saved)) {
        setDraft(saved);
        if (saved.queued) setStatus("queued");
        else toast.show(t("wizard.draftRestored"), { tone: "info" });
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
    // Run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save on every change (debounced).
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => void saveDraft(draft), 350);
    return () => window.clearTimeout(timer);
  }, [draft, loaded]);

  const update = useCallback((patch: Partial<WizardDraft>) => setDraft((current) => ({ ...current, ...patch })), []);

  const generate = useCallback(async () => {
    if (running.current || !draft.businessType) return;
    if (!navigator.onLine) {
      setStatus("queued");
      const queued = { ...draft, queued: true };
      setDraft(queued);
      await saveDraft(queued);
      return;
    }
    running.current = true;
    setStatus("working");
    setError(undefined);
    try {
      const { site, menuRead } = await sitesApi.generate({ businessType: draft.businessType, description: draft.description.trim(), photos: draft.photos });
      setStatus("done");
      await clearDraft();
      navigator.vibrate?.([20, 40, 20]);
      if (draft.photos.some((photo) => photo.isMenu)) {
        toast.show(menuRead ? t("g.menuRead") : t("g.menuUnclear"), { tone: menuRead ? "success" : "info", duration: 4500 });
      }
      window.setTimeout(() => router.push(`/sites/${site.id}?fresh=1`), 1400);
    } catch (err) {
      setStatus("error");
      setError(err instanceof ApiError || err instanceof Error ? err.message : t("g.error"));
      setDraft((current) => ({ ...current, queued: false }));
    } finally {
      running.current = false;
    }
  }, [draft, router, toast, t]);

  // Back online → run the queued generate.
  useEffect(() => {
    if (online && status === "queued") {
      const timer = window.setTimeout(() => void generate(), 600);
      return () => window.clearTimeout(timer);
    }
  }, [online, status, generate]);

  const step = draft.step;
  const canContinue = step === 0 ? Boolean(draft.businessType) : step === 1 ? draft.description.trim().length >= MIN_DESCRIPTION : true;

  function go(next: number) {
    setDirection(next > step ? 1 : -1);
    update({ step: next });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function next() {
    if (step === 1 && !canContinue) {
      toast.show(t("wizard.tooShort"), { tone: "info" });
      return;
    }
    if (step < STEPS - 1) go(step + 1);
    else void generate();
  }

  if (status !== "idle") {
    return (
      <div className="mx-auto max-w-lg px-5">
        {status === "done" && <Confetti />}
        <Generating
          status={status}
          error={error}
          hasMenu={draft.photos.some((photo) => photo.isMenu)}
          hasPhotos={draft.photos.some((photo) => !photo.isMenu)}
          onRetry={() => void generate()}
          onBack={() => {
            setStatus("idle");
            update({ queued: false });
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar wide back={step === 0 ? "/sites" : () => go(step - 1)} title={<span className="text-sm font-semibold text-ink-3">{`${t("wizard.step")} ${step + 1} ${t("wizard.of")} ${STEPS}`}</span>}>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: STEPS }).map((_, i) => (
            <span key={i} className="relative h-1.5 w-8 overflow-hidden rounded-full bg-line">
              <motion.span className="absolute inset-0 rounded-full bg-brand" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} style={{ originX: 0 }} transition={{ type: "spring", stiffness: 200, damping: 25 }} />
            </span>
          ))}
        </div>
      </TopBar>

      {/* Phone: one column. Tablet: wider column. Desktop: steps on the left, a live sample site on the right. */}
      <div className="mx-auto w-full max-w-lg flex-1 px-5 pt-6 pb-36 md:max-w-2xl md:pt-10 lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16 lg:px-8 xl:gap-24">
        <div className="min-w-0 overflow-x-clip">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              variants={{
                enter: (dir: number) => ({ x: dir * 60, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (dir: number) => ({ x: dir * -60, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            >
              {step === 0 && (
                <TypeStep
                  value={draft.businessType}
                  onChange={(businessType) => {
                    update({ businessType });
                    window.setTimeout(() => go(1), 320);
                  }}
                />
              )}
              {step === 1 && <DescribeStep value={draft.description} onChange={(description) => update({ description })} speechLang={draft.speechLang} onSpeechLang={(speechLang) => update({ speechLang })} />}
              {step === 2 && <PhotosStep photos={draft.photos} onChange={(photos) => update({ photos })} businessType={draft.businessType} />}
            </motion.div>
          </AnimatePresence>
        </div>
        <aside className="hidden lg:block">
          <SamplePreview type={draft.businessType} />
        </aside>
      </div>

      {/* Thumb-zone action bar (lines up with the steps column on desktop) */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line/70 bg-paper/85 pt-3 backdrop-blur-xl">
        <div className="mx-auto max-w-lg px-5 md:max-w-2xl lg:grid lg:px-8 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16 xl:gap-24">
          <div className="flex gap-3">
            {step === 2 && draft.photos.length === 0 && (
              <Button variant="ghost" size="lg" onClick={() => void generate()}>
                {t("wizard.skip")}
              </Button>
            )}
            <Button size="lg" className="flex-1" onClick={next} disabled={!canContinue}>
              {step === STEPS - 1 ? (
                <>
                  <Wand2 className="size-5" /> {t("wizard.generate")}
                </>
              ) : (
                <>
                  {t("common.next")} <ArrowRight className="size-5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
