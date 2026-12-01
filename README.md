# SiteCraft AI

**Craft your website with AI — right from your phone.**

A mobile-first PWA that lets a local business owner in India speak (Hindi or English), snap a few photos and get a website they can edit by tapping or chatting, publish instantly at `<slug>.<domain>` and share on WhatsApp with a QR code.

## How it works

- The AI **never writes code**. It returns JSON that is validated by one Zod schema ([src/lib/content/schema.ts](src/lib/content/schema.ts)).
- One Next.js app renders every customer site from that JSON, chosen by hostname ([src/proxy.ts](src/proxy.ts)). Publishing is instant: there's no per-site build.
- Gemini runs server-side only, with Groq as the fallback. Keys never reach the browser.

```
Phone (PWA) ──► Next.js API routes (keys live here) ──► Gemini / Groq
                         │
                         └──► Supabase (Postgres + Auth + Storage, RLS)
```

## Quick start (demo mode, no accounts needed)

```bash
npm install
npm run dev          # http://localhost:3002
```

Without Supabase keys the app runs in **demo mode**:

- There's no login.
- Sites, version history and photos are saved in the browser (IndexedDB).
- With no AI key, a built-in rule-based writer creates the first draft. It handles quick edits such as "make it green", "colour green kar do", "use a serif font", "add WhatsApp button at top" and "remove the FAQ".
- Add `GEMINI_API_KEY` (and optionally `GROQ_API_KEY`) to `.env.local` to get real AI generation, menu-photo reading, chat edits and section rewrites, even while still in demo mode.

## Full setup (real accounts and publishing)

1. Copy `.env.example` to `.env.local` and fill it in. Never paste keys into an AI chat.
2. Create a Supabase project and run every file in `supabase/migrations/` in filename order, using the SQL editor or `supabase db push`.
3. In Supabase → Authentication:
   - Enable **Google** and **Email (magic link)**.
   - Set the Site URL to `http://localhost:3002`.
   - Add `http://localhost:3002/auth/callback` as a redirect URL.
4. Get a Gemini key from Google AI Studio (Flash model) and a Groq key.
5. Run `npm run dev`.

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_DOMAIN` | public | Root domain, e.g. `sitecraftai.in` (`localhost:3002` in dev) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Browser client (limited by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | API routes, public site lookups |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | **server only** | Main AI (`gemini-flash-latest` by default) |
| `GROQ_API_KEY`, `GROQ_MODEL` | **server only** | Fallback AI |
| `AI_DAILY_LIMIT` | server | AI calls per user per day (default 30) |

## Test it on your phone

- **Same Wi-Fi:** open `http://<your-computer-LAN-IP>:3002`. Voice input and service workers need HTTPS on a phone, so for those use a tunnel such as `cloudflared tunnel --url http://localhost:3002`.
- **Customer subdomains locally:** open `http://little-daylight.localhost:3002`, `http://aranya-retreat.localhost:3002` or `http://mira-sen-studio.localhost:3002`.
- **Builder subdomain:** `http://app.localhost:3002` → My Sites.
- **The whole flow:**
  1. Tap **Start free** and pick a business type.
  2. Speak or type a description and add photos (cafés also get a menu-photo step).
  3. Tap **Craft my website**.
  4. Tap any text to edit it, tap a photo to replace it, chat "colour green kar do", then press **Undo**.
  5. Tap **Publish**, then share on WhatsApp or download the QR PNG.
- **Offline:** open the builder once, then turn on airplane mode. Drafts are saved at every step. Tapping **Craft my website** while offline queues the request, and it runs automatically when you're back online.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3002 |
| `npm run build` / `npm start` | Production build / server (the service worker is active only in production) |
| `npm test` | Vitest unit tests: content schema, edit-merge logic, slug validation, quick edits |
| `npm run lint` / `npm run typecheck` | ESLint, TypeScript strict |

## What's inside

| Area | Files |
| --- | --- |
| Content schema, merge, slug, templates, sample sites | `src/lib/content/` |
| AI prompts, Gemini → retry → Groq, menu vision, rule-based writer | `src/lib/ai/` |
| API: `/api/generate`, `/api/edit`, `/api/sites/[id]/{rewrite-section,publish,undo,slug}` | `src/app/api/` |
| Site renderer (3 templates × 3 styles, 10 section types) | `src/components/site/` |
| Builder: My Sites, wizard, editor (tap-to-edit, chat, design, publish/QR) | `src/components/builder/` |
| Landing page (animated phone demo, live template previews) | `src/components/landing/` |
| PWA: Serwist service worker, manifest, icons, install prompt, offline page | `src/app/sw.ts`, `src/app/serwist/`, `src/app/manifest.ts`, `src/components/pwa/` |
| Database + RLS | `supabase/migrations/` |

Public customer sites ship **no editor JavaScript**. They are server-rendered, cached (ISR), and revalidated on publish and edit. Animations are CSS-only (scroll-driven reveals). Each site gets SEO meta tags, an Open Graph image, `sitemap.xml`, `robots.txt`, click-to-call and WhatsApp buttons, an embedded Google Map and the "Made with SiteCraft AI" footer.

**Safety rules:**
- The AI is told never to invent reviews, ratings, prices or phone numbers, and photo URLs are added by the app, not the AI.
- All text is rendered as plain text and HTML tags are stripped. `dangerouslySetInnerHTML` is banned by ESLint.
- Links are allow-listed: `https`, `tel`, `mailto` and `#anchor`.
- Uploads must be images ≤ 5 MB and are compressed on the phone (1600 px, ~300 KB).
- Failed AI calls don't count against the daily limit.

## Content manager (CMS)

Open it from the editor's top bar (the list icon) or from a site's card in **My sites**: `/sites/<id>/content`. It's a form-based manager for everything on the site, with autosave and Undo (every change is a new version):

| Tab | What you can do |
| --- | --- |
| **Sections** | Drag to reorder, hide/show (hidden sections stay in the CMS but aren't published), add or delete any of the 10 section types, and edit every field. That includes menu categories and items with prices and veg marks, rooms and amenities, FAQs, services and call-to-action buttons. |
| **Business** | Name, tagline, phone, WhatsApp, email, address, Maps link and opening hours (shared by the contact and hours sections). |
| **Photos** | The library of every photo on the site: add, remove, or use one as the cover. |
| **SEO** | Page title and description with a live "how it looks on Google" preview. |
| **Languages** | The site's main language, plus AI translations (see below). |

Text fields save when you leave them, so a half-typed value is never dropped by the validator.

## Languages

- **Builder UI in 10 languages, every screen:** English, Hindi, Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam and Punjabi. Pick one from the language menu (it's on the landing page, sign-in and Settings). That covers every screen: landing, sign-in, My sites, wizard, generate, editor, chat, design, publish, the whole CMS, settings, and the offline, error and 404 pages.
  - **Where the strings live:** English is in `src/lib/i18n/strings.ts` and `strings-extra.ts`, and Hindi sits next to it.
  - **Other languages:** they're in `src/lib/i18n/rows/<code>.ts`, as lists in the same order as the English keys.
  - **Adding a string:** add the key to `EN_EXTRA` and `HI_EXTRA`, append a value to the last group of every `rows/*.ts` file, and bump the last number in `GROUP_SIZES`.
  - **Test check:** `strings.test.ts` fails if any language misses a string or a row gets out of line.
- **Voice input in the same 10 languages:** the wizard picks the language you speak (it starts on your app language).
- **Sites are written in the language the owner used.** If they describe the business in Tamil, the AI writes a Tamil site, and `meta.lang` is set to match. Hinglish (Hindi in Latin letters) is treated as English.
- **Multi-language sites:** in the CMS **Languages** tab, tap a language to have the AI translate the whole site. Visitors then get a language switcher, with each version at `<slug>.<domain>/<code>` (for example `/hi`) plus `hreflang` tags and sitemap entries. A translation only replaces *text*. Photos, prices, phone numbers, links, colours and the business name always come from your original, so a translation can't change facts. If you edit text later, the language is flagged "site changed since this translation" so you can re-translate with one tap.
- Fixed words on customer sites ("Call", "Directions", section labels…) are in `src/lib/i18n/site-labels.ts` for all 10 languages.
- Customer sites use web fonts for Latin text and the visitor's own device fonts (Noto / Nirmala) for Indian scripts.
- Translating needs `GEMINI_API_KEY` or `GROQ_API_KEY`.

## Deploy to Cloudflare Workers

The build prompt targets Cloudflare via OpenNext. Don't use Vercel Hobby, because it's for non-commercial use only.

1. `npm install -D @opennextjs/cloudflare wrangler`, then run `npx @opennextjs/cloudflare migrate`. This creates `wrangler.jsonc` and `open-next.config.ts`. Check that the adapter version supports your Next.js version first.
2. Add secrets with `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY` (repeat for `GEMINI_API_KEY` and `GROQ_API_KEY`). Set the `NEXT_PUBLIC_*` values as build variables.
3. In Cloudflare DNS, point `yourdomain`, `app.yourdomain` and the wildcard `*.yourdomain` at the Worker, and add the matching Worker routes.
4. In Supabase Auth, add `https://app.yourdomain/auth/callback` and `https://yourdomain/auth/callback`.
5. Deploy with `npx @opennextjs/cloudflare build && npx @opennextjs/cloudflare deploy`.
6. **Custom domains:** the customer points their domain (CNAME) at your Worker, and you add it to the Worker as a custom domain (up to 100 per project on the free plan). The owner then enters it in the Publish sheet.

After deploying, verify: the landing page, `app.` sign-in, generate → publish, the `<slug>.` site, `/sitemap.xml`, the OG image (paste the link in WhatsApp), and the PWA install.

> The previous implementation is kept in `.backup-v1/` (git-ignored) for reference. Delete it when you no longer need it.
