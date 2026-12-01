"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpenText, Camera, Check, Coffee, Images, Loader2, Mic, Palette, ScanLine, Square, Stethoscope, Store, Tent, X } from "lucide-react";
import { useI18n } from "@/components/providers";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { LANG_CODES, LANGUAGES, type LangCode } from "@/lib/i18n/languages";
import type { BusinessType } from "@/lib/content/schema";
import type { DraftPhoto } from "@/lib/sites/draft";
import { PhotoError, preparePhoto } from "@/lib/sites/photos-client";
import { useSpeech } from "./use-speech";

export const MAX_PHOTOS = 6;

const TYPES: Array<{ type: BusinessType; icon: typeof Coffee; bg: string; fg: string }> = [
  { type: "cafe", icon: Coffee, bg: "bg-[#fff1e6]", fg: "text-[#b4541a]" },
  { type: "stay", icon: Tent, bg: "bg-[#e7f5ee]", fg: "text-[#1f6f4a]" },
  { type: "shop", icon: Store, bg: "bg-[#fff6d6]", fg: "text-[#a16207]" },
  { type: "portfolio", icon: Palette, bg: "bg-brand-50", fg: "text-brand" },
  { type: "clinic", icon: Stethoscope, bg: "bg-[#e6f3fb]", fg: "text-[#0f5f8a]" },
];

export function StepHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-[1.9rem] leading-tight font-extrabold tracking-tight md:text-[2.4rem]">{title}</h1>
      <p className="mt-2 text-ink-2">{sub}</p>
    </div>
  );
}

// ─── Step 1: business type ───────────────────────────────────────────

export function TypeStep({ value, onChange }: { value: BusinessType | null; onChange: (type: BusinessType) => void }) {
  const { t } = useI18n();
  return (
    <div>
      <StepHeading title={t("wizard.typeTitle")} sub={t("wizard.typeSub")} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {TYPES.map(({ type, icon: Icon, bg, fg }, i) => {
          const selected = value === type;
          return (
            <motion.button
              key={type}
              type="button"
              onClick={() => onChange(type)}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: i * 0.06, type: "spring", stiffness: 300, damping: 24 }}
              whileTap={{ scale: 0.95 }}
              aria-pressed={selected}
              className={cn(
                "relative flex flex-col items-start gap-3 rounded-[1.6rem] bg-white p-4 text-left shadow-soft ring-1 ring-line transition-shadow",
                type === "clinic" && "col-span-2 flex-row items-center",
                selected && "ring-2 ring-brand shadow-glow",
              )}
            >
              <motion.span className={cn("grid size-14 place-items-center rounded-2xl", bg, fg)} animate={selected ? { rotate: [0, -12, 10, 0], scale: [1, 1.12, 1] } : {}} transition={{ duration: 0.5 }}>
                <Icon className="size-7" />
              </motion.span>
              <span>
                <span className="block font-bold">{t(`type.${type}`)}</span>
                <span className="block text-[0.8rem] leading-snug text-ink-3">{t(`type.${type}Sub`)}</span>
              </span>
              <AnimatePresence>
                {selected && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute top-3 right-3 grid size-6 place-items-center rounded-full bg-brand text-white">
                    <Check className="size-3.5" strokeWidth={3} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 2: describe (text + voice) ──────────────────────────────────

export function DescribeStep({ value, onChange, speechLang, onSpeechLang }: { value: string; onChange: (value: string) => void; speechLang: LangCode; onSpeechLang: (lang: LangCode) => void }) {
  const { t } = useI18n();
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  const speech = useSpeech(LANGUAGES[speechLang].speech, (phrase) => {
    const current = valueRef.current;
    onChange(`${current}${current && !/\s$/.test(current) ? " " : ""}${phrase}`);
  });
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <div>
      <StepHeading title={t("wizard.describeTitle")} sub={t("wizard.describeSub")} />

      <div className={cn("relative rounded-[1.6rem] bg-white shadow-soft ring-1 transition-shadow", speech.listening ? "ring-2 ring-brand shadow-glow" : "ring-line")}>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t("wizard.describePlaceholder")}
          rows={7}
          maxLength={4000}
          className="block w-full resize-none rounded-[1.6rem] bg-transparent p-5 pb-12 text-[1.02rem] leading-relaxed outline-none placeholder:text-ink-3/70"
          aria-label={t("wizard.describeTitle")}
        />
        <AnimatePresence>
          {speech.interim && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-x-5 bottom-11 truncate text-sm text-brand italic">
              {speech.interim}…
            </motion.p>
          )}
        </AnimatePresence>
        <div className="absolute right-4 bottom-3 left-5 flex items-center justify-between text-xs text-ink-3">
          <span>{t("wizard.tips")}</span>
          <span className={cn("tabular-nums", words >= 8 && "font-semibold text-success")}>{words} {t("g.words")}</span>
        </div>
      </div>

      {speech.supported ? (
        <div className="mt-8 flex flex-col items-center">
          <div className="relative grid size-28 place-items-center">
            <AnimatePresence>
              {speech.listening &&
                [0, 1, 2].map((ring) => (
                  <motion.span
                    key={ring}
                    className="absolute inset-0 rounded-full bg-brand/25"
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: [1, 1.8], opacity: [0.5, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.8, repeat: Infinity, delay: ring * 0.6, ease: "easeOut" }}
                  />
                ))}
            </AnimatePresence>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              animate={speech.listening ? { scale: [1, 1.05, 1] } : { scale: 1 }}
              transition={speech.listening ? { duration: 1.2, repeat: Infinity } : undefined}
              onClick={speech.listening ? speech.stop : speech.start}
              className={cn("relative grid size-24 place-items-center rounded-full text-white shadow-glow transition-colors", speech.listening ? "bg-danger" : "bg-brand")}
              aria-label={speech.listening ? t("wizard.listening") : t("wizard.tapToSpeak")}
              aria-pressed={speech.listening}
            >
              {speech.listening ? <Square className="size-8 fill-current" /> : <Mic className="size-10" />}
            </motion.button>
          </div>
          <p className="mt-3 font-semibold text-ink-2">{speech.listening ? t("wizard.listening") : t("wizard.tapToSpeak")}</p>
          <div className="no-scrollbar mt-4 -mx-5 w-[calc(100%+2.5rem)] overflow-x-auto px-5" role="radiogroup" aria-label={t("settings.language")}>
            <div className="mx-auto flex w-max gap-1.5">
              {LANG_CODES.map((code) => (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={speechLang === code}
                  lang={code}
                  onClick={() => onSpeechLang(code)}
                  className={cn("relative h-9 shrink-0 rounded-full px-3.5 text-sm font-bold transition-colors", speechLang === code ? "text-white" : "bg-white text-ink-3 ring-1 ring-line")}
                >
                  {speechLang === code && <motion.span layoutId="speech-lang" className="absolute inset-0 rounded-full bg-ink" />}
                  <span className="relative">{LANGUAGES[code].native}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-ink-3">{LANGUAGES[speechLang].name} · {t("g.speechNote")}</p>
          {speech.error && <p className="mt-3 text-center text-sm text-danger">{speech.error === "denied" ? t("wizard.micDenied") : t("wizard.micUnsupported")}</p>}
        </div>
      ) : (
        <p className="mt-5 rounded-2xl bg-paper-2 px-4 py-3 text-sm text-ink-3">{t("wizard.micUnsupported")}</p>
      )}
    </div>
  );
}

// ─── Step 3: photos ───────────────────────────────────────────────────

function useObjectUrls(photos: DraftPhoto[]) {
  const urls = useMemo(() => new Map(photos.map((photo) => [photo.id, URL.createObjectURL(photo.blob)])), [photos]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);
  return urls;
}

export function PhotosStep({ photos, onChange, businessType }: { photos: DraftPhoto[]; onChange: (photos: DraftPhoto[]) => void; businessType: BusinessType | null }) {
  const { t } = useI18n();
  const toast = useToast();
  const [pending, setPending] = useState(0);
  const urls = useObjectUrls(photos);
  const sitePhotos = photos.filter((photo) => !photo.isMenu);
  const menuPhoto = photos.find((photo) => photo.isMenu);
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  async function addFiles(files: FileList | null, isMenu = false) {
    if (!files?.length) return;
    const room = isMenu ? 1 : MAX_PHOTOS - sitePhotos.length;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    if (!isMenu && files.length > room) toast.show(t("wizard.photoLimit"), { tone: "info" });
    setPending((n) => n + chosen.length);
    for (const file of chosen) {
      try {
        const blob = await preparePhoto(file);
        const photo: DraftPhoto = { id: crypto.randomUUID(), blob, name: file.name, isMenu };
        const base = isMenu ? photosRef.current.filter((item) => !item.isMenu) : photosRef.current;
        onChange([...base, photo]);
        photosRef.current = [...base, photo];
      } catch (error) {
        toast.show(error instanceof PhotoError ? t("wizard.photoError") : t("g.error"), { tone: "error" });
      } finally {
        setPending((n) => n - 1);
      }
    }
  }

  const remove = (id: string) => onChange(photos.filter((photo) => photo.id !== id));

  return (
    <div>
      <StepHeading title={t("wizard.photosTitle")} sub={t("wizard.photosSub")} />

      <div className="grid grid-cols-2 gap-3">
        <PickButton icon={Camera} label={t("wizard.camera")} capture onFiles={(files) => addFiles(files)} disabled={sitePhotos.length >= MAX_PHOTOS} primary />
        <PickButton icon={Images} label={t("wizard.gallery")} multiple onFiles={(files) => addFiles(files)} disabled={sitePhotos.length >= MAX_PHOTOS} />
      </div>

      <motion.ul layout className="mt-4 grid grid-cols-3 gap-2.5 md:grid-cols-4">
        <AnimatePresence>
          {sitePhotos.map((photo, i) => (
            <motion.li
              key={photo.id}
              layout
              initial={{ opacity: 0, scale: 0.6, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ type: "spring", stiffness: 380, damping: 26 }}
              className="relative aspect-square overflow-hidden rounded-2xl bg-paper-2 shadow-soft"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urls.get(photo.id)} alt={`Photo ${i + 1}`} className="size-full object-cover" />
              {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink/75 px-2 py-0.5 text-[0.65rem] font-bold text-white">{t("g.cover")}</span>}
              <button type="button" onClick={() => remove(photo.id)} className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-ink/70 text-white backdrop-blur" aria-label={t("g.removePhoto")}>
                <X className="size-4" />
              </button>
            </motion.li>
          ))}
          {Array.from({ length: pending }).map((_, i) => (
            <motion.li key={`pending-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="skeleton grid aspect-square place-items-center rounded-2xl">
              <Loader2 className="size-5 animate-spin text-ink-3" aria-label={t("wizard.compressing")} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      <p className="mt-2 text-right text-xs text-ink-3">
        {sitePhotos.length}/{MAX_PHOTOS}
      </p>

      {businessType === "cafe" && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-6 overflow-hidden rounded-[1.6rem] bg-ink p-5 text-white">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-amber text-ink">
              <BookOpenText className="size-5" />
            </span>
            <div>
              <p className="font-bold">{t("wizard.menuTitle")}</p>
              <p className="mt-0.5 text-sm text-white/70">{t("wizard.menuSub")}</p>
            </div>
          </div>
          {menuPhoto ? (
            <div className="relative mt-4 overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urls.get(menuPhoto.id)} alt={t("g.menuCard")} className="h-40 w-full object-cover opacity-90" />
              <motion.span className="absolute inset-x-0 h-1 bg-amber shadow-[0_0_20px_4px_rgb(255_176_32/0.7)]" animate={{ top: ["0%", "100%", "0%"] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} />
              <button type="button" onClick={() => remove(menuPhoto.id)} className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-ink/70 text-white" aria-label={t("g.removeMenuPhoto")}>
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <div className="mt-4">
              <PickButton icon={ScanLine} label={t("wizard.menuAdd")} capture onFiles={(files) => addFiles(files, true)} amber />
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

function PickButton({ icon: Icon, label, onFiles, capture, multiple, disabled, primary, amber }: { icon: typeof Camera; label: string; onFiles: (files: FileList | null) => void; capture?: boolean; multiple?: boolean; disabled?: boolean; primary?: boolean; amber?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      disabled={disabled}
      onClick={() => input.current?.click()}
      className={cn(
        "flex h-24 w-full flex-col items-center justify-center gap-2 rounded-[1.4rem] font-bold transition disabled:opacity-50",
        primary ? "bg-brand text-white shadow-glow" : amber ? "h-14 flex-row bg-amber text-ink" : "bg-white text-ink shadow-soft ring-1 ring-line",
      )}
    >
      <Icon className="size-6" />
      {label}
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture={capture ? "environment" : undefined}
        multiple={multiple}
        className="hidden"
        onChange={(event) => {
          onFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </motion.button>
  );
}
