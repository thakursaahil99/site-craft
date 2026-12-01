"use client";
import { AnimatePresence, motion } from "motion/react";
import { Camera, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useI18n, useSession } from "@/components/providers";
import { SiteImage } from "@/components/site/editable";
import { useToast } from "@/components/ui/toast";
import type { ContentSection, SiteContent } from "@/lib/content/schema";
import type { StringKey } from "@/lib/i18n/strings";
import { sitesApi } from "@/lib/sites/client";
import { PhotoError, preparePhoto } from "@/lib/sites/photos-client";
import { MAX_PHOTOS_PER_SITE } from "./limits";
import type { DocApi } from "./use-site-doc";

type Entry = { url: string; alt?: string; where: string; remove: { kind: "field"; path: string } | { kind: "item"; listPath: string; index: number } };

/** Every photo on the site, and where it is used. */
function listPhotos(content: SiteContent): Entry[] {
  const entries: Entry[] = [];
  content.sections.forEach((section: ContentSection, index) => {
    const base = `sections.${index}`;
    if (section.type === "hero" && section.image) entries.push({ url: section.image, alt: content.business.name, where: "hero", remove: { kind: "field", path: `${base}.image` } });
    if (section.type === "about" && section.image) entries.push({ url: section.image, where: "about", remove: { kind: "field", path: `${base}.image` } });
    if (section.type === "gallery") section.images?.forEach((image, i) => entries.push({ url: image.url, alt: image.alt, where: "gallery", remove: { kind: "item", listPath: `${base}.images`, index: i } }));
    if (section.type === "rooms") section.items?.forEach((room, i) => room.image && entries.push({ url: room.image, alt: room.name, where: "rooms", remove: { kind: "field", path: `${base}.items.${i}.image` } }));
  });
  return entries;
}

export function MediaTab({ doc, siteId }: { doc: DocApi; siteId: string }) {
  const { t } = useI18n();
  const { mode } = useSession();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const photos = listPhotos(doc.content);
  const hero = doc.content.sections.findIndex((section) => section.type === "hero");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    for (const file of Array.from(files).slice(0, MAX_PHOTOS_PER_SITE)) {
      setBusy((n) => n + 1);
      try {
        const blob = await preparePhoto(file);
        const url = await sitesApi.uploadPhoto(blob, mode === "cloud" ? siteId : undefined);
        const gallery = doc.content.sections.findIndex((section) => section.type === "gallery");
        if (gallery === -1) doc.patch({ sections: [{ id: "gallery", type: "gallery", heading: t("c.t.gallery"), images: [{ url, alt: doc.content.business.name }] }] }, "Added a photo");
        else {
          if (!(doc.content.sections[gallery] as { images?: unknown[] }).images) doc.ensure(`sections.${gallery}.images`);
          doc.list(`sections.${gallery}.images`, { type: "add", item: { url, alt: doc.content.business.name } }, "Added a photo");
        }
      } catch (error) {
        toast.show(error instanceof PhotoError ? t("wizard.photoError") : error instanceof Error ? error.message : t("g.uploadFailed"), { tone: "error" });
      } finally {
        setBusy((n) => n - 1);
      }
    }
  }

  return (
    <div>
      <motion.button whileTap={{ scale: 0.97 }} onClick={() => input.current?.click()} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-bold text-white shadow-glow">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />} {t("cms.addPhoto")}
      </motion.button>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void upload(event.target.files).finally(() => (event.target.value = ""))} />

      {!photos.length && !busy ? (
        <div className="mt-6 rounded-[1.6rem] border-2 border-dashed border-line px-6 py-12 text-center">
          <ImagePlus className="mx-auto size-10 text-ink-3" />
          <p className="mt-3 text-ink-3">{t("cms.emptyMedia")}</p>
        </div>
      ) : (
        <motion.ul layout className="mt-4 grid grid-cols-2 gap-3">
          <AnimatePresence>
            {photos.map((photo) => (
              <motion.li key={`${photo.remove.kind === "field" ? photo.remove.path : photo.remove.listPath + photo.remove.index}-${photo.url}`} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-line">
                <div className="relative aspect-[4/3] bg-paper-2">
                  <SiteImage src={photo.url} alt={photo.alt} className="size-full object-cover" />
                  <span className="absolute top-2 left-2 rounded-full bg-ink/75 px-2 py-0.5 text-[0.7rem] font-bold text-white backdrop-blur">{t(`c.t.${photo.where}` as StringKey)}</span>
                </div>
                <div className="flex items-center justify-between gap-1 p-1.5">
                  <button
                    type="button"
                    disabled={hero === -1 || photo.where === "hero"}
                    onClick={() => doc.set(`sections.${hero}.image`, photo.url, "Changed the cover photo")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-brand transition hover:bg-brand-50 disabled:opacity-30"
                  >
                    <Star className="size-4" /> {t("cms.setCover")}
                  </button>
                  <button
                    type="button"
                    aria-label={t("cms.delete")}
                    onClick={() => (photo.remove.kind === "field" ? doc.set(photo.remove.path, "", "Removed a photo") : doc.list(photo.remove.listPath, { type: "remove", index: photo.remove.index }, "Removed a photo"))}
                    className="grid size-9 place-items-center rounded-xl text-danger transition hover:bg-danger/10"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </motion.li>
            ))}
            {Array.from({ length: busy }).map((_, i) => (
              <motion.li key={`busy-${i}`} layout className="skeleton aspect-[4/3] rounded-2xl" />
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}
