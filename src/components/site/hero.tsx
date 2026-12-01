import { ArrowRight, MapPin, Phone } from "lucide-react";
import type { SectionOf } from "@/lib/content/schema";
import { telHref } from "./links";
import { Img, Section, Txt, type RenderCtx } from "./parts";

/** Decorative art used when the owner hasn't added a hero photo. Uses theme colours only. */
export function HeroArt({ type }: { type?: string }) {
  if (type === "stay") {
    return (
      <svg viewBox="0 0 400 300" className="sc-hero-art" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <rect width="400" height="300" fill="var(--sc-p-soft)" />
        <circle cx="300" cy="90" r="42" fill="var(--sc-a)" className="sc-art-sun" />
        <path d="M0 210 Q90 120 180 190 T400 160 V300 H0Z" fill="var(--sc-p)" opacity=".35" className="sc-art-drift" />
        <path d="M0 240 Q120 170 230 230 T400 210 V300 H0Z" fill="var(--sc-p)" opacity=".65" />
        <path d="M0 270 Q140 230 260 262 T400 250 V300 H0Z" fill="var(--sc-p)" />
        <g fill="var(--sc-p)">
          <path d="M70 250 l14 -40 l14 40z" /><path d="M95 252 l11 -30 l11 30z" /><path d="M330 240 l16 -46 l16 46z" />
        </g>
      </svg>
    );
  }
  if (type === "portfolio" || type === "clinic") {
    return (
      <svg viewBox="0 0 400 300" className="sc-hero-art" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <rect width="400" height="300" fill="var(--sc-p-soft)" />
        <circle cx="120" cy="150" r="96" fill="var(--sc-p)" className="sc-art-drift" />
        <rect x="190" y="70" width="150" height="150" rx="75" fill="var(--sc-a)" className="sc-art-float" />
        <path d="M250 40 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z" fill="var(--sc-p)" className="sc-art-sun" />
        <circle cx="330" cy="250" r="16" fill="none" stroke="var(--sc-p)" strokeWidth="6" />
      </svg>
    );
  }
  // cafe / shop
  return (
    <svg viewBox="0 0 400 300" className="sc-hero-art" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="300" fill="var(--sc-p-soft)" />
      <circle cx="320" cy="60" r="90" fill="var(--sc-a)" opacity=".55" className="sc-art-drift" />
      <g className="sc-art-float">
        <path d="M130 140 h120 v70 a50 50 0 0 1 -50 50 h-20 a50 50 0 0 1 -50 -50z" fill="var(--sc-p)" />
        <path d="M250 160 h14 a22 22 0 0 1 0 44 h-14" fill="none" stroke="var(--sc-p)" strokeWidth="12" />
        <ellipse cx="190" cy="140" rx="60" ry="10" fill="var(--sc-p-strong)" />
      </g>
      <g fill="none" stroke="var(--sc-p)" strokeWidth="6" strokeLinecap="round" opacity=".6" className="sc-art-steam">
        <path d="M165 115 q-12 -18 0 -36 t0 -36" /><path d="M195 110 q-12 -18 0 -36 t0 -36" /><path d="M225 115 q-12 -18 0 -36 t0 -36" />
      </g>
      <rect x="90" y="262" width="220" height="10" rx="5" fill="var(--sc-p)" opacity=".25" />
    </svg>
  );
}

export function Hero({ ctx, section, index }: { ctx: RenderCtx; section: SectionOf<"hero">; index: number }) {
  const path = `sections.${index}`;
  const { business } = ctx;
  const id = section.id ?? "home";
  const call = telHref(business.phone);
  const variant = ctx.templateId === "stay" ? "immersive" : ctx.templateId === "portfolio" ? "editorial" : "poster";

  const media = section.image ? (
    <Img ctx={ctx} src={section.image} alt={business.name} className="sc-hero-img" path={`${path}.image`} priority />
  ) : (
    <>
      <HeroArt type={business.type ?? ctx.templateId} />
      {ctx.editable && <Img ctx={ctx} path={`${path}.image`} addLabel={ctx.ui.addCover} />}
    </>
  );

  const button = (section.buttonLabel || ctx.editable) && (
    <a href={section.buttonHref ?? "#contact"} className="sc-btn sc-btn-primary">
      <Txt ctx={ctx} path={`${path}.buttonLabel`} value={section.buttonLabel} placeholder={ctx.ui.buttonText} />
      <ArrowRight aria-hidden="true" className="sc-icon" />
    </a>
  );

  const meta = (business.address || call) && (
    <div className="sc-hero-meta">
      {business.address && (
        <span>
          <MapPin aria-hidden="true" className="sc-icon" />
          {business.address.split(",").slice(-2).join(",").trim()}
        </span>
      )}
      {call && (
        <a href={call}>
          <Phone aria-hidden="true" className="sc-icon" />
          {business.phone}
        </a>
      )}
    </div>
  );

  return (
    <Section ctx={ctx} id={id} type="hero" className={`sc-hero sc-hero-${variant}`}>
      <div className="sc-hero-media">{media}</div>
      <div className="sc-hero-body">
        {variant !== "immersive" && <p className="sc-hero-kicker sc-in sc-in-1">{business.tagline ?? business.name}</p>}
        <Txt ctx={ctx} as="h1" path={`${path}.heading`} value={section.heading ?? business.name} className="sc-hero-title sc-in sc-in-2" placeholder={ctx.ui.headline} />
        <Txt ctx={ctx} as="p" path={`${path}.subheading`} value={section.subheading} className="sc-hero-sub sc-in sc-in-3" placeholder={ctx.ui.subline} multiline />
        <div className="sc-hero-actions sc-in sc-in-4">{button}</div>
        <div className="sc-in sc-in-5">{meta}</div>
      </div>
    </Section>
  );
}
