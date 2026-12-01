"use client";
import { Camera, ImagePlus, Loader2, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ElementType } from "react";
import { getLocalPhotoUrl } from "@/lib/sites/local-photos";
import { useEditor } from "./editor-context";

/** Tap-to-edit text. Outside the editor it renders as plain text. */
export function EditableText({ path, value, as, className, placeholder, multiline = false }: { path: string; value?: string; as?: ElementType; className?: string; placeholder?: string; multiline?: boolean }) {
  const editor = useEditor();
  const ref = useRef<HTMLElement>(null);
  const [editing, setEditing] = useState(false);
  const Tag = (as ?? "span") as ElementType;

  if (!editor) return value ? <Tag className={className}>{value}</Tag> : null;

  const start = () => {
    if (editing) return;
    setEditing(true);
    requestAnimationFrame(() => {
      const node = ref.current;
      if (!node) return;
      node.focus();
      const range = document.createRange();
      range.selectNodeContents(node);
      range.collapse(false);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    });
  };

  const commit = () => {
    setEditing(false);
    const next = (ref.current?.innerText ?? "").replace(/\n{3,}/g, "\n\n").trim();
    if (next !== (value ?? "")) editor.onText(path, next);
  };

  return (
    <Tag
      key={value}
      ref={ref}
      role="textbox"
      tabIndex={0}
      aria-label={placeholder ?? "Edit text"}
      data-placeholder={placeholder ?? editor.ui.tapToAdd}
      className={`${className ?? ""} sc-editable${editing ? " is-editing" : ""}${value ? "" : " is-empty"}`}
      contentEditable={editing ? "plaintext-only" : false}
      suppressContentEditableWarning
      onClick={(event: React.MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        start();
      }}
      onFocus={start}
      onBlur={commit}
      onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
        if (event.key === "Enter" && !multiline) {
          event.preventDefault();
          ref.current?.blur();
        }
        if (event.key === "Escape") {
          if (ref.current) ref.current.innerText = value ?? "";
          ref.current?.blur();
        }
      }}
    >
      {value ?? ""}
    </Tag>
  );
}

/** Resolves on-device demo photos (local-photo:<id>) to object URLs. */
function useResolvedSrc(src?: string) {
  const local = src?.startsWith("local-photo:") ? src : undefined;
  const [resolved, setResolved] = useState<{ src: string; url?: string } | null>(null);
  useEffect(() => {
    if (!local) return;
    let cancelled = false;
    void getLocalPhotoUrl(local.slice("local-photo:".length)).then((url) => !cancelled && setResolved({ src: local, url: url ?? undefined }));
    return () => {
      cancelled = true;
    };
  }, [local]);
  if (!local) return src;
  return resolved?.src === local ? resolved.url : undefined;
}

/** A site photo. In the editor, tapping it offers "Replace photo". */
export function SiteImage({ src, alt, className, path, priority = false, addLabel }: { src?: string; alt?: string; className?: string; path?: string; priority?: boolean; addLabel?: string }) {
  const editor = useEditor();
  const resolved = useResolvedSrc(src);

  if (!src) {
    if (!editor || !path || !addLabel) return null;
    return (
      <button type="button" className="sc-add-photo" onClick={(event) => (event.stopPropagation(), editor.onImage(path))}>
        <ImagePlus aria-hidden="true" />
        <span>{addLabel}</span>
      </button>
    );
  }

  const img = resolved ? (
    // Customer photos come from Supabase Storage at any size; plain <img> keeps the renderer portable.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={resolved} alt={alt ?? ""} className={className} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : "auto"} />
  ) : (
    <span className={`${className ?? ""} sc-img-loading`} />
  );

  if (!editor || !path) return img;
  return (
    <span className="sc-img-edit">
      {img}
      <button type="button" className="sc-img-replace" onClick={(event) => (event.stopPropagation(), editor.onImage(path))}>
        <Camera aria-hidden="true" /> {editor.ui.replace}
      </button>
    </span>
  );
}

/** Rewrite / remove controls shown at the top of each section inside the editor. */
export function SectionTools({ sectionId, canRemove = true }: { sectionId: string; canRemove?: boolean }) {
  const editor = useEditor();
  if (!editor) return null;
  const busy = editor.busySection === sectionId;
  return (
    <div className="sc-tools" data-busy={busy || undefined}>
      <button type="button" onClick={() => editor.onRewrite(sectionId)} disabled={busy} aria-label={editor.ui.rewriteAria}>
        {busy ? <Loader2 className="sc-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
        <span>{busy ? editor.ui.rewriting : editor.ui.rewrite}</span>
      </button>
      {canRemove && (
        <button type="button" onClick={() => editor.onRemove(sectionId)} aria-label={editor.ui.removeAria}>
          <Trash2 aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
