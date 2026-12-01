import { Globe, MessageCircle, Phone } from "lucide-react";
import type { CSSProperties } from "react";
import { ensureContrast, readableOn } from "@/lib/content/colors";
import { resolvedTheme, type ContentSection, type SiteContent } from "@/lib/content/schema";
import type { TemplateId } from "@/lib/content/templates";
import { rootUrl } from "@/lib/env";
import type { LangCode } from "@/lib/i18n/languages";
import { labelsFor } from "@/lib/i18n/site-labels";
import { Hero } from "./hero";
import { telHref, whatsappHref } from "./links";
import { EN_EDITOR_UI, type EditorUi } from "./editor-ui";
import type { RenderCtx } from "./parts";
import { About, Contact, Cta, Faq, Gallery, Hours, Menu, Rooms, Services } from "./sections";
import "./site.css";

const FONTS = {
  sans: { head: "var(--font-bricolage), var(--font-jakarta), system-ui, sans-serif", body: "var(--font-jakarta), system-ui, sans-serif" },
  serif: { head: "var(--font-fraunces), Georgia, serif", body: "var(--font-jakarta), system-ui, sans-serif" },
  rounded: { head: "var(--font-nunito), system-ui, sans-serif", body: "var(--font-nunito), system-ui, sans-serif" },
} as const;

/** Latin-only web fonts fall through to the device's own Indic fonts (Noto / Nirmala / Mukta…) for other scripts. */
const INDIC_FALLBACK = `"Noto Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Gujarati", "Noto Sans Gurmukhi", "Nirmala UI", "Mukta", system-ui, sans-serif`;

export type LanguageLink = { code: LangCode; native: string; href: string };

function renderSection(ctx: RenderCtx, section: ContentSection, index: number) {
  switch (section.type) {
    case "hero":
      return <Hero key={section.id} ctx={ctx} section={section} index={index} />;
    case "about":
      return <About key={section.id} ctx={ctx} section={section} index={index} />;
    case "services":
      return <Services key={section.id} ctx={ctx} section={section} index={index} />;
    case "menu":
      return <Menu key={section.id} ctx={ctx} section={section} index={index} />;
    case "gallery":
      return <Gallery key={section.id} ctx={ctx} section={section} index={index} />;
    case "rooms":
      return <Rooms key={section.id} ctx={ctx} section={section} index={index} />;
    case "faq":
      return <Faq key={section.id} ctx={ctx} section={section} index={index} />;
    case "cta":
      return <Cta key={section.id} ctx={ctx} section={section} index={index} />;
    case "hours":
      return <Hours key={section.id} ctx={ctx} section={section} index={index} />;
    case "contact":
      return <Contact key={section.id} ctx={ctx} section={section} index={index} />;
  }
}

/** Language chooser: a CSS-only dropdown (<details>) so public pages need no JavaScript. */
function LanguageSwitcher({ current, languages }: { current: LangCode; languages: LanguageLink[] }) {
  const active = languages.find((language) => language.code === current) ?? languages[0];
  return (
    <details className="sc-lang">
      <summary aria-label="Language">
        <Globe aria-hidden="true" className="sc-icon" />
        <span>{active.native}</span>
      </summary>
      <ul>
        {languages.map((language) => (
          <li key={language.code}>
            <a href={language.href} hrefLang={language.code} lang={language.code} aria-current={language.code === current ? "true" : undefined}>
              {language.native}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * Renders a whole customer site from its JSON. Server-rendered on the public site, live in the editor.
 * `content` must already be resolved for the language being shown (see resolveLanguage).
 */
export function SiteRenderer({ content, templateId, editable = false, languages, ui = EN_EDITOR_UI }: { content: SiteContent; templateId: TemplateId; editable?: boolean; languages?: LanguageLink[]; ui?: EditorUi }) {
  const theme = resolvedTheme(content);
  const lang: LangCode = content.meta?.lang ?? "en";
  const labels = labelsFor(lang);
  const ctx: RenderCtx = { editable, templateId, business: content.business, lang, content, ui };
  const { business } = content;
  const call = telHref(business.phone);
  const chat = whatsappHref(business.whatsapp ?? business.phone, `${labels.hello} ${business.name}!`);
  const fonts = FONTS[theme.font];
  const visible = content.sections.map((section, index) => ({ section, index })).filter(({ section }) => editable || !section.hidden);

  const style = {
    "--sc-p": theme.primary,
    "--sc-p-text": ensureContrast(theme.primary),
    "--sc-on-p": readableOn(theme.primary),
    "--sc-a": theme.accent,
    "--sc-on-a": readableOn(theme.accent),
    "--sc-font-head": `${fonts.head}, ${INDIC_FALLBACK}`,
    "--sc-font-body": `${fonts.body}, ${INDIC_FALLBACK}`,
  } as CSSProperties;

  const hasHero = content.sections[0]?.type === "hero" && !content.sections[0].hidden;

  return (
    <div className="sc-site" data-template={templateId} data-style={theme.style} data-font={theme.font} data-editable={editable || undefined} lang={lang} style={style}>
      {/* The frame is the size container: layout follows the width the site is shown at (phone, tablet,
          desktop, or the editor's preview), not the browser window. The dock stays outside so `fixed` works. */}
      <div className="sc-frame">
        <header className={`sc-topbar ${hasHero ? "" : "is-solid"}`}>
          <a href="#top" className="sc-brand" aria-label={`${business.name} — home`}>
            <span className="sc-monogram" aria-hidden="true">
              {Array.from(business.name.trim())[0]?.toUpperCase()}
            </span>
            <span className="sc-brand-name">{business.name}</span>
          </a>
          <div className="sc-topbar-actions">
            {languages && languages.length > 1 && <LanguageSwitcher current={lang} languages={languages} />}
            {(call || chat) && (
              <a href={chat ?? call} className="sc-topbar-cta" target={chat ? "_blank" : undefined} rel="noopener noreferrer">
                {chat ? <MessageCircle aria-hidden="true" className="sc-icon" /> : <Phone aria-hidden="true" className="sc-icon" />}
                <span>{chat ? "WhatsApp" : labels.call}</span>
              </a>
            )}
          </div>
        </header>

        <main id="top">
          {visible.map(({ section, index }) =>
            section.hidden ? (
              <div key={section.id} className="sc-hidden-wrap" data-note={labels.hiddenNote}>
                {renderSection(ctx, section, index)}
              </div>
            ) : (
              renderSection(ctx, section, index)
            ),
          )}
          {!content.sections.length && (
            <section className="sc-section">
              <div className="sc-wrap">
                <h1 className="sc-h2">{business.name}</h1>
                {business.tagline && <p className="sc-lead">{business.tagline}</p>}
              </div>
            </section>
          )}
        </main>

        <footer className="sc-footer">
          <div className="sc-wrap">
            <p className="sc-footer-name">{business.name}</p>
            {business.tagline && <p className="sc-footer-tag">{business.tagline}</p>}
            {business.address && <p className="sc-footer-tag">{business.address}</p>}
            <p className="sc-footer-meta">
              © {new Date().getFullYear()} {business.name}
            </p>
            <a href={rootUrl()} className="sc-made-with" target="_blank" rel="noopener">
              <span className="sc-made-spark" aria-hidden="true">✦</span> Made with SiteCraft AI
            </a>
          </div>
        </footer>
      </div>

      {!editable && (call || chat) && (
        <nav className="sc-dock" aria-label="Contact">
          {call && (
            <a href={call} className="sc-dock-btn">
              <Phone aria-hidden="true" className="sc-icon" />
              {labels.call}
            </a>
          )}
          {chat && (
            <a href={chat} className="sc-dock-btn is-whatsapp" target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" className="sc-icon" />
              WhatsApp
            </a>
          )}
        </nav>
      )}
    </div>
  );
}
