import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Navigation, Phone, Plus } from "lucide-react";
import type { SectionOf, SectionType } from "@/lib/content/schema";
import { labelsFor } from "@/lib/i18n/site-labels";
import { mapsEmbedSrc, mapsHref, telHref, whatsappHref } from "./links";
import { Img, kicker, Section, Txt, type RenderCtx } from "./parts";

type Props<T extends SectionType> = { ctx: RenderCtx; section: SectionOf<T>; index: number };

function Heading({ ctx, type, path, value, fallback }: { ctx: RenderCtx; type: string; path: string; value?: string; fallback?: string }) {
  const label = kicker(ctx, type);
  return (
    <header className="sc-head">
      {label && <p className="sc-kicker sc-reveal">{label}</p>}
      <Txt ctx={ctx} as="h2" path={`${path}.heading`} value={value ?? (ctx.editable ? undefined : fallback)} className="sc-h2 sc-reveal" placeholder={ctx.ui.sectionHeading} />
    </header>
  );
}

export function About({ ctx, section, index }: Props<"about">) {
  const path = `sections.${index}`;
  return (
    <Section ctx={ctx} id={section.id ?? "about"} type="about" className={section.image ? "has-image" : undefined}>
      <div className="sc-wrap sc-about-grid">
        <div>
          <Heading ctx={ctx} type="about" path={path} value={section.heading} />
          <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-lead sc-reveal" placeholder={ctx.ui.story} multiline />
        </div>
        {(section.image || ctx.editable) && (
          <figure className="sc-about-figure sc-reveal">
            <Img ctx={ctx} src={section.image} alt={ctx.business.name} className="sc-about-img" path={`${path}.image`} addLabel={ctx.ui.addPhoto} />
          </figure>
        )}
      </div>
    </Section>
  );
}

export function Services({ ctx, section, index }: Props<"services">) {
  const path = `sections.${index}`;
  return (
    <Section ctx={ctx} id={section.id ?? "services"} type="services">
      <div className="sc-wrap">
        <Heading ctx={ctx} type="services" path={path} value={section.heading} />
        <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-lead sc-reveal" multiline />
        <ol className="sc-cards">
          {(section.items ?? []).map((item, i) => (
            <li key={i} className="sc-card sc-reveal">
              <span className="sc-card-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <Txt ctx={ctx} as="h3" path={`${path}.items.${i}.name`} value={item.name} className="sc-h3" />
              <Txt ctx={ctx} as="p" path={`${path}.items.${i}.description`} value={item.description} className="sc-muted" multiline />
              {(item.price || ctx.editable) && <Txt ctx={ctx} path={`${path}.items.${i}.price`} value={item.price} className="sc-price" placeholder={ctx.ui.price} />}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

function VegMark({ veg }: { veg?: boolean }) {
  if (veg === undefined) return null;
  return <span className={`sc-veg ${veg ? "is-veg" : "is-nonveg"}`} role="img" aria-label={veg ? "Vegetarian" : "Non-vegetarian"} />;
}

export function Menu({ ctx, section, index }: Props<"menu">) {
  const path = `sections.${index}`;
  const categories = section.categories ?? [];
  return (
    <Section ctx={ctx} id={section.id ?? "menu"} type="menu">
      <div className="sc-wrap">
        <Heading ctx={ctx} type="menu" path={path} value={section.heading} />
        <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-lead sc-reveal" multiline />
        {categories.length > 1 && (
          <nav className="sc-chips no-scrollbar" aria-label={labelsFor(ctx.lang).menu}>
            {categories.map((category, c) => (
              <a key={c} href={`#${section.id}-cat-${c}`} className="sc-chip">
                {category.name ?? `Category ${c + 1}`}
              </a>
            ))}
          </nav>
        )}
        <div className="sc-menu-cats">
          {categories.map((category, c) => (
            <div key={c} id={`${section.id}-cat-${c}`} className="sc-menu-cat sc-reveal">
              <Txt ctx={ctx} as="h3" path={`${path}.categories.${c}.name`} value={category.name} className="sc-menu-cat-title" placeholder={ctx.ui.category} />
              <ul className="sc-menu-list">
                {(category.items ?? []).map((item, i) => (
                  <li key={i} className="sc-menu-item">
                    <div className="sc-menu-row">
                      <VegMark veg={item.veg} />
                      <Txt ctx={ctx} path={`${path}.categories.${c}.items.${i}.name`} value={item.name} className="sc-menu-name" />
                      <span className="sc-dots" aria-hidden="true" />
                      <Txt ctx={ctx} path={`${path}.categories.${c}.items.${i}.price`} value={item.price} className="sc-menu-price" placeholder="₹" />
                    </div>
                    <Txt ctx={ctx} as="p" path={`${path}.categories.${c}.items.${i}.description`} value={item.description} className="sc-menu-desc" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function Gallery({ ctx, section, index }: Props<"gallery">) {
  const path = `sections.${index}`;
  const images = section.images ?? [];
  if (!images.length && !ctx.editable) return null;
  return (
    <Section ctx={ctx} id={section.id ?? "gallery"} type="gallery">
      <div className="sc-wrap">
        <Heading ctx={ctx} type="gallery" path={path} value={section.heading} />
        <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-lead sc-reveal" multiline />
      </div>
      <div className="sc-gallery no-scrollbar">
        {images.map((image, i) => (
          <figure key={`${image.url}-${i}`} className="sc-gallery-item sc-reveal">
            <Img ctx={ctx} src={image.url} alt={image.alt} className="sc-gallery-img" path={`${path}.images.${i}.url`} />
            {image.caption && <figcaption>{image.caption}</figcaption>}
          </figure>
        ))}
        {ctx.editable && (
          <div className="sc-gallery-item sc-gallery-add">
            <Img ctx={ctx} path={`${path}.images.${images.length}.url`} addLabel={ctx.ui.addPhoto} />
          </div>
        )}
      </div>
    </Section>
  );
}

export function Rooms({ ctx, section, index }: Props<"rooms">) {
  const path = `sections.${index}`;
  const whatsapp = ctx.business.whatsapp ?? ctx.business.phone;
  return (
    <Section ctx={ctx} id={section.id ?? "rooms"} type="rooms">
      <div className="sc-wrap">
        <Heading ctx={ctx} type="rooms" path={path} value={section.heading} />
        <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-lead sc-reveal" multiline />
        <div className="sc-rooms">
          {(section.items ?? []).map((room, i) => {
            const ask = whatsappHref(whatsapp, `${labelsFor(ctx.lang).hello} ${ctx.business.name}! ${room.name}`);
            return (
              <article key={i} className="sc-room sc-reveal">
                {(room.image || ctx.editable) && (
                  <div className="sc-room-media">
                    <Img ctx={ctx} src={room.image} alt={room.name} className="sc-room-img" path={`${path}.items.${i}.image`} addLabel={ctx.ui.addRoomPhoto} />
                  </div>
                )}
                <div className="sc-room-body">
                  <div className="sc-room-top">
                    <Txt ctx={ctx} as="h3" path={`${path}.items.${i}.name`} value={room.name} className="sc-h3" />
                    <Txt ctx={ctx} path={`${path}.items.${i}.price`} value={room.price} className="sc-price" placeholder={ctx.ui.price} />
                  </div>
                  <Txt ctx={ctx} as="p" path={`${path}.items.${i}.description`} value={room.description} className="sc-muted" multiline />
                  {!!room.amenities?.length && (
                    <ul className="sc-tags">
                      {room.amenities.map((amenity, a) => (
                        <li key={a}>{amenity}</li>
                      ))}
                    </ul>
                  )}
                  {ask && (
                    <a href={ask} className="sc-link" target="_blank" rel="noopener noreferrer">
                      {labelsFor(ctx.lang).askDates} <ArrowUpRight aria-hidden="true" className="sc-icon" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

export function Faq({ ctx, section, index }: Props<"faq">) {
  const path = `sections.${index}`;
  return (
    <Section ctx={ctx} id={section.id ?? "faq"} type="faq">
      <div className="sc-wrap sc-narrow">
        <Heading ctx={ctx} type="faq" path={path} value={section.heading} />
        <div className="sc-faq-list">
          {(section.items ?? []).map((item, i) =>
            ctx.editable ? (
              <div key={i} className="sc-faq-item is-open">
                <Txt ctx={ctx} as="p" path={`${path}.items.${i}.question`} value={item.question} className="sc-faq-q" />
                <Txt ctx={ctx} as="p" path={`${path}.items.${i}.answer`} value={item.answer} className="sc-faq-a" multiline />
              </div>
            ) : (
              <details key={i} className="sc-faq-item sc-reveal">
                <summary className="sc-faq-q">
                  <span>{item.question}</span>
                  <Plus aria-hidden="true" className="sc-faq-icon" />
                </summary>
                {item.answer && <p className="sc-faq-a">{item.answer}</p>}
              </details>
            ),
          )}
        </div>
      </div>
    </Section>
  );
}

function ctaHref(ctx: RenderCtx, section: SectionOf<"cta">) {
  const { business } = ctx;
  switch (section.action) {
    case "whatsapp":
      return whatsappHref(business.whatsapp ?? business.phone, `${labelsFor(ctx.lang).hello} ${business.name}!`);
    case "call":
      return telHref(business.phone);
    case "directions":
      return mapsHref(business);
    default:
      return section.buttonHref ?? whatsappHref(business.whatsapp ?? business.phone) ?? telHref(business.phone) ?? "#contact";
  }
}

export function Cta({ ctx, section, index }: Props<"cta">) {
  const path = `sections.${index}`;
  const href = ctaHref(ctx, section);
  const Icon = section.action === "call" ? Phone : section.action === "directions" ? Navigation : section.action === "whatsapp" ? MessageCircle : ArrowUpRight;
  return (
    <Section ctx={ctx} id={section.id ?? "cta"} type="cta">
      <div className="sc-wrap">
        <div className="sc-cta-card sc-reveal">
          <span className="sc-cta-glow" aria-hidden="true" />
          <Txt ctx={ctx} as="h2" path={`${path}.heading`} value={section.heading} className="sc-h2" placeholder={ctx.ui.ctaHeading} />
          <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-cta-body" multiline />
          {href && (
            <a href={href} className={`sc-btn ${section.action === "whatsapp" ? "sc-btn-whatsapp" : "sc-btn-accent"}`} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
              <Icon aria-hidden="true" className="sc-icon" />
              <Txt ctx={ctx} path={`${path}.buttonLabel`} value={section.buttonLabel ?? (ctx.editable ? undefined : labelsFor(ctx.lang).getInTouch)} placeholder={ctx.ui.buttonText} />
            </a>
          )}
        </div>
      </div>
    </Section>
  );
}

function HoursList({ ctx }: { ctx: RenderCtx }) {
  const hours = ctx.business.hours ?? [];
  if (!hours.length) return null;
  return (
    <ul className="sc-hours">
      {hours.map((row, i) => (
        <li key={i}>
          <span>{row.day}</span>
          <span className="sc-hours-time">{row.closed ? labelsFor(ctx.lang).closed : [row.open, row.close].filter(Boolean).join(" – ")}</span>
        </li>
      ))}
    </ul>
  );
}

export function Hours({ ctx, section, index }: Props<"hours">) {
  const path = `sections.${index}`;
  if (!ctx.business.hours?.length && !ctx.editable) return null;
  return (
    <Section ctx={ctx} id={section.id ?? "hours"} type="hours">
      <div className="sc-wrap sc-narrow">
        <div className="sc-hours-card sc-reveal">
          <Clock aria-hidden="true" className="sc-hours-icon" />
          <Heading ctx={ctx} type="hours" path={path} value={section.heading} />
          <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-muted" />
          <HoursList ctx={ctx} />
          {ctx.editable && !ctx.business.hours?.length && <p className="sc-muted">{ctx.ui.hoursHint}</p>}
        </div>
      </div>
    </Section>
  );
}

export function Contact({ ctx, section, index }: Props<"contact">) {
  const path = `sections.${index}`;
  const { business } = ctx;
  const call = telHref(business.phone);
  const chat = whatsappHref(business.whatsapp ?? business.phone, `${labelsFor(ctx.lang).hello} ${business.name}!`);
  const directions = mapsHref(business);
  const embed = mapsEmbedSrc(business);
  return (
    <Section ctx={ctx} id={section.id ?? "contact"} type="contact">
      <div className="sc-wrap">
        <Heading ctx={ctx} type="contact" path={path} value={section.heading} fallback={business.name} />
        <Txt ctx={ctx} as="p" path={`${path}.body`} value={section.body} className="sc-lead sc-reveal" multiline />
        <div className="sc-contact-grid">
          <div className="sc-contact-card sc-reveal">
            {business.address && (
              <p className="sc-contact-line">
                <MapPin aria-hidden="true" className="sc-icon" />
                <span>{business.address}</span>
              </p>
            )}
            {business.phone && (
              <p className="sc-contact-line">
                <Phone aria-hidden="true" className="sc-icon" />
                <a href={call}>{business.phone}</a>
              </p>
            )}
            {business.email && (
              <p className="sc-contact-line">
                <Mail aria-hidden="true" className="sc-icon" />
                <a href={`mailto:${business.email}`}>{business.email}</a>
              </p>
            )}
            <HoursList ctx={ctx} />
            <div className="sc-contact-actions">
              {call && (
                <a href={call} className="sc-btn sc-btn-primary">
                  <Phone aria-hidden="true" className="sc-icon" /> {labelsFor(ctx.lang).call}
                </a>
              )}
              {chat && (
                <a href={chat} className="sc-btn sc-btn-whatsapp" target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden="true" className="sc-icon" /> WhatsApp
                </a>
              )}
              {directions && (
                <a href={directions} className="sc-btn sc-btn-ghost" target="_blank" rel="noopener noreferrer">
                  <Navigation aria-hidden="true" className="sc-icon" /> {labelsFor(ctx.lang).directions}
                </a>
              )}
            </div>
            {ctx.editable && !business.phone && !business.address && <p className="sc-muted">{ctx.ui.contactHint}</p>}
          </div>
          {embed && !ctx.editable && (
            <div className="sc-map sc-reveal">
              <iframe src={embed} title={`Map showing ${business.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
