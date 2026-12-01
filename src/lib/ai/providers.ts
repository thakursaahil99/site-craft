import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { SYSTEM_RULES } from "./prompts";

/** Server-only AI access. Keys are read from env and never leave the server. */

export type AiImage = { mimeType: string; base64: string; label?: string };
export type Provider = "gemini" | "groq";

export class AiError extends Error {
  constructor(
    public code: "not_configured" | "failed" | "invalid",
    message: string,
  ) {
    super(message);
  }
}

export function aiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY);
}

export function visionConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

const TIMEOUT_MS = 45_000;

async function callGemini(prompt: string, images: AiImage[] = [], temperature = 0.6): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiError("not_configured", "Gemini is not configured");
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-flash-latest",
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          ...images.flatMap((image) => [
            ...(image.label ? [{ text: image.label }] : []),
            { inlineData: { mimeType: image.mimeType, data: image.base64 } },
          ]),
        ],
      },
    ],
    config: {
      systemInstruction: SYSTEM_RULES,
      responseMimeType: "application/json",
      temperature,
      abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    },
  });
  if (!response.text) throw new AiError("invalid", "Gemini returned an empty response");
  return response.text;
}

const GroqResponse = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1) });

async function callGroq(prompt: string, temperature = 0.5): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new AiError("not_configured", "Groq is not configured");
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      messages: [
        { role: "system", content: SYSTEM_RULES },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      temperature,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new AiError("failed", `Groq responded ${response.status}`);
  const content = GroqResponse.parse(await response.json()).choices[0].message.content;
  if (!content) throw new AiError("invalid", "Groq returned an empty response");
  return content;
}

function parseJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

export function describeError(error: unknown): string {
  if (error instanceof z.ZodError) return error.issues.slice(0, 6).map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`).join("; ");
  if (error instanceof SyntaxError) return "the response was not valid JSON";
  return error instanceof Error ? error.message.slice(0, 300) : "unknown error";
}

/**
 * Runs a JSON task: Gemini → (invalid output) retry once with the validation error →
 * Groq fallback. `parse` must throw when the output is not acceptable.
 * Images are only sent to Gemini (Groq fallback runs text-only).
 */
export async function runJsonTask<T>(options: {
  prompt: (repairHint?: string) => string;
  parse: (json: unknown) => T;
  images?: AiImage[];
  temperature?: number;
}): Promise<{ result: T; provider: Provider }> {
  if (!aiConfigured()) throw new AiError("not_configured", "No AI provider is configured");
  let repairHint: string | undefined;

  if (process.env.GEMINI_API_KEY) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const text = await callGemini(options.prompt(repairHint), options.images, options.temperature);
        return { result: options.parse(parseJson(text)), provider: "gemini" };
      } catch (error) {
        const invalidOutput = error instanceof z.ZodError || error instanceof SyntaxError || (error instanceof AiError && error.code === "invalid");
        repairHint = describeError(error);
        console.warn(`[ai] gemini attempt ${attempt + 1} failed: ${repairHint}`);
        if (!invalidOutput) break; // network / quota error → go straight to the fallback
      }
    }
  }

  if (process.env.GROQ_API_KEY) {
    try {
      const text = await callGroq(options.prompt(repairHint), options.temperature);
      return { result: options.parse(parseJson(text)), provider: "groq" };
    } catch (error) {
      console.warn(`[ai] groq failed: ${describeError(error)}`);
    }
  }
  throw new AiError("failed", "The AI could not complete this request");
}
