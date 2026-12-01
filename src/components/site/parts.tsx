import type { ElementType, ReactNode } from "react";
import type { Business, SiteContent } from "@/lib/content/schema";
import type { LangCode } from "@/lib/i18n/languages";
import { labelsFor } from "@/lib/i18n/site-labels";
import type { TemplateId } from "@/lib/content/templates";
import { EditableText, SectionTools, SiteImage } from "./editable";
import type { EditorUi } from "./editor-ui";

/** Everything a section needs besides its own data. */
export type RenderCtx = {
  editable: boolean;
  templateId: TemplateId;
  business: Business;
  lang: LangCode;
  content: SiteContent;
  /** Words the visual editor shows (placeholders, buttons). Unused on public sites. */
  ui: EditorUi;
};

/**
 * Text that becomes tap-to-edit inside the builder, and plain server-rendered
 * text on the public site (so customer sites ship no editor JavaScript).
 */
export function Txt({ ctx, path, value, as, className, placeholder, multiline }: { ctx: RenderCtx; path: string; value?: string; as?: ElementType; className?: string; placeholder?: string; multiline?: boolean }) {
  if (ctx.editable) return <EditableText path={path} value={value} as={as} className={className} placeholder={placeholder} multiline={multiline} />;
  if (!value) return null;
  const Tag = (as ?? "span") as ElementType;
  return <Tag className={className}>{value}</Tag>;
}

export function Img({ ctx, src, alt, className, path, priority, addLabel }: { ctx: RenderCtx; src?: string; alt?: string; className?: string; path?: string; priority?: boolean; addLabel?: string }) {
  if (ctx.editable || src?.startsWith("local-photo:")) return <SiteImage src={src} alt={alt} className={className} path={ctx.editable ? path : undefined} priority={priority} addLabel={addLabel} />;
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? ""} className={className} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : "auto"} />;
}

export function Section({ ctx, id, type, className, children, tools = true }: { ctx: RenderCtx; id: string; type: string; className?: string; children: ReactNode; tools?: boolean }) {
  return (
    <section id={id} data-section={type} className={`sc-section sc-${type} ${className ?? ""}`}>
      {ctx.editable && tools && <SectionTools sectionId={id} canRemove={type !== "hero"} />}
      {children}
    </section>
  );
}

/** Small decorative heading kicker, e.g. "— Our story". */
export function Kicker({ children }: { children: ReactNode }) {
  return <p className="sc-kicker sc-reveal">{children}</p>;
}

export function kicker(ctx: RenderCtx, type: string) {
  const labels = labelsFor(ctx.lang);
  switch (type) {
    case "about":
      return ctx.templateId === "portfolio" ? labels.aboutPortfolio : labels.about;
    case "services":
    case "menu":
    case "gallery":
    case "rooms":
    case "contact":
    case "faq":
    case "hours":
      return labels[type];
    default:
      return null;
  }
}
