import "server-only";
import { z } from "zod";
import { EditPatchSchema, mergeContent, replaceSection } from "@/lib/content/merge";
import { primaryLang, sanitizeTranslation, setTranslation } from "@/lib/content/i18n";
import { parseSection, parseSiteContent, type BusinessType, type SiteContent } from "@/lib/content/schema";
import { LANGUAGES, type LangCode } from "@/lib/i18n/languages";
import { applyTemplateOrder, templateFor } from "@/lib/content/templates";
import { localGenerate, quickEdit } from "./local-writer";
import { editPrompt, generatePrompt, MENU_PROMPT, rewritePrompt, translatePrompt, type ExtractedMenu } from "./prompts";
import { aiConfigured, runJsonTask, visionConfigured, type AiImage, type Provider } from "./providers";

export type SiteProvider = Provider | "local";

const MenuSchema = z.object({
  categories: z
    .array(
      z.object({
        name: z.string().trim().max(80).optional().catch(undefined),
        items: z.array(
          z.object({
            name: z.string().trim().min(1).max(120),
            description: z.string().trim().max(300).optional().catch(undefined),
            price: z.string().trim().max(40).optional().catch(undefined),
            veg: z.boolean().optional().catch(undefined),
          }),
        ).max(60),
      }),
    )
    .max(20),
});

/** Reads a menu card photo with Gemini vision. Returns undefined when unreadable or unavailable. */
export async function extractMenu(image: AiImage): Promise<ExtractedMenu | undefined> {
  if (!visionConfigured()) return undefined;
  try {
    const { result } = await runJsonTask({ prompt: () => MENU_PROMPT, parse: (json) => MenuSchema.parse(json), images: [image], temperature: 0.1 });
    return result.categories.length ? result : undefined;
  } catch {
    return undefined;
  }
}

function finalizeGenerated(json: unknown, businessType: BusinessType): SiteContent {
  const content = parseSiteContent(json);
  if (!content.sections.some((section) => section.type === "hero")) throw new z.ZodError([{ code: "custom", path: ["sections"], message: "a hero section is required", input: undefined }]);
  return applyTemplateOrder({ ...content, business: { ...content.business, type: businessType } }, templateFor(businessType));
}

export async function generateSite(input: { businessType: BusinessType; description: string; images: AiImage[]; menuImage?: AiImage }): Promise<{ content: SiteContent; provider: SiteProvider; menuRead: boolean }> {
  const menu = input.menuImage ? await extractMenu(input.menuImage) : undefined;

  if (!aiConfigured()) {
    const menuItems = menu?.categories.flatMap((category) => category.items);
    return { content: applyTemplateOrder(localGenerate({ ...input, menuItems }), templateFor(input.businessType)), provider: "local", menuRead: Boolean(menu) };
  }

  const { result, provider } = await runJsonTask({
    prompt: (repairHint) => generatePrompt({ businessType: input.businessType, description: input.description, photoCount: input.images.length, menu, repairHint }),
    parse: (json) => finalizeGenerated(json, input.businessType),
    images: input.images.slice(0, 4).map((image, index) => ({ ...image, label: `Owner photo ${index + 1} (for context only):` })),
  });

  // Make sure the menu read from the photo is never lost, even if the model skipped it.
  let content = result;
  if (menu && !content.sections.some((section) => section.type === "menu")) {
    content = parseSiteContent({ ...content, sections: [...content.sections, { id: "menu", type: "menu", heading: "Menu", categories: menu.categories }] });
    content = applyTemplateOrder(content, templateFor(input.businessType));
  }
  return { content, provider, menuRead: Boolean(menu) };
}

export async function editSite(content: SiteContent, instruction: string): Promise<{ content: SiteContent; reply: string; provider: SiteProvider; changed: boolean }> {
  const quick = quickEdit(content, instruction);
  if (quick) {
    const changed = Object.keys(quick.patch).some((key) => quick.patch[key as keyof typeof quick.patch] !== undefined);
    return { content: changed ? mergeContent(content, quick.patch) : content, reply: quick.reply, provider: "local", changed };
  }
  if (!aiConfigured()) {
    return {
      content,
      reply: "Without an AI key I can only do quick changes like “make it green”, “use a serif font”, “add WhatsApp button at top” or “remove the FAQ”.",
      provider: "local",
      changed: false,
    };
  }
  const { result, provider } = await runJsonTask({
    prompt: (repairHint) => editPrompt(content, instruction, repairHint),
    parse: (json) => {
      const patch = EditPatchSchema.parse(json);
      return { patch, content: mergeContent(content, patch) };
    },
    temperature: 0.4,
  });
  const changed = JSON.stringify(result.content) !== JSON.stringify(content);
  return { content: result.content, reply: result.patch.reply ?? (changed ? "Done!" : "I couldn't find anything to change."), provider, changed };
}

export async function rewriteSiteSection(content: SiteContent, sectionId: string, hint?: string): Promise<{ content: SiteContent; provider: SiteProvider }> {
  const original = content.sections.find((section) => section.id === sectionId);
  if (!original) throw new Error("Section not found");
  if (!aiConfigured()) throw new Error("AI rewrite needs a Gemini or Groq key");
  const { result, provider } = await runJsonTask({
    prompt: (repairHint) => rewritePrompt(content, sectionId, hint, repairHint),
    parse: (json) => {
      const candidate = json && typeof json === "object" && "section" in json ? (json as { section: unknown }).section : json;
      const section = parseSection({ ...(candidate as object), id: original.id, type: original.type });
      if (!section) throw new z.ZodError([{ code: "custom", path: [], message: `expected a ${original.type} section`, input: undefined }]);
      return replaceSection(content, sectionId, section);
    },
    temperature: 0.8,
  });
  return { content: result, provider };
}

/** Translates the site text into another language and stores it as content.translations[lang]. */
export async function translateSite(content: SiteContent, target: LangCode): Promise<{ content: SiteContent; provider: SiteProvider }> {
  if (target === primaryLang(content)) throw new Error(`The site is already written in ${LANGUAGES[target].name}`);
  if (!aiConfigured()) throw new Error("Translating needs a Gemini or Groq key");
  const { result, provider } = await runJsonTask({
    prompt: (repairHint) => translatePrompt(content, target, repairHint),
    parse: (json) => {
      const translation = sanitizeTranslation(json);
      const sections = translation.sections as Array<{ id?: unknown }>;
      const known = new Set(content.sections.map((section) => section.id));
      if (!sections.some((section) => typeof section.id === "string" && known.has(section.id))) {
        throw new z.ZodError([{ code: "custom", path: ["sections"], message: "keep the original section ids", input: undefined }]);
      }
      return setTranslation(content, target, translation);
    },
    temperature: 0.2,
  });
  return { content: result, provider };
}
