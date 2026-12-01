/** Named colours owners are likely to say, in English and Hinglish, mapped to tasteful hex values. */
export const NAMED_COLORS: Array<{ words: string[]; primary: string; accent: string }> = [
  { words: ["green", "hara", "hari", "हरा", "हरी", "emerald", "olive", "sage"], primary: "#1f6f4a", accent: "#e8b44a" },
  { words: ["blue", "neela", "neeli", "नीला", "नीली", "navy", "sky"], primary: "#1d4ed8", accent: "#f59e0b" },
  { words: ["red", "laal", "lal", "लाल", "maroon", "crimson"], primary: "#b42318", accent: "#f5b942" },
  { words: ["orange", "narangi", "saffron", "kesari", "केसरिया", "नारंगी"], primary: "#c2410c", accent: "#fde68a" },
  { words: ["yellow", "peela", "peeli", "पीला", "पीली", "mustard"], primary: "#a16207", accent: "#1e293b" },
  { words: ["pink", "gulabi", "गुलाबी", "rose"], primary: "#be185d", accent: "#fbcfe8" },
  { words: ["purple", "baingani", "jamuni", "बैंगनी", "violet", "lavender"], primary: "#6d28d9", accent: "#fbbf24" },
  { words: ["brown", "bhura", "भूरा", "coffee", "chocolate"], primary: "#6f4e37", accent: "#e9c46a" },
  { words: ["black", "kaala", "kala", "काला", "dark"], primary: "#18181b", accent: "#facc15" },
  { words: ["teal", "turquoise", "firozi", "फ़िरोज़ी"], primary: "#0f766e", accent: "#fcd34d" },
  { words: ["gold", "sunehra", "golden", "सुनहरा"], primary: "#8a6a1f", accent: "#1f2937" },
  { words: ["indigo"], primary: "#3b2fdb", accent: "#ffb020" },
];

export function findNamedColor(text: string) {
  const lower = text.toLowerCase();
  for (const entry of NAMED_COLORS) {
    for (const word of entry.words) {
      const pattern = /[a-z]/.test(word) ? new RegExp(`(^|[^a-z])${word}([^a-z]|$)`) : new RegExp(word);
      if (pattern.test(lower)) return entry;
    }
  }
  return null;
}

function channel(hex: string, offset: number) {
  return parseInt(hex.slice(offset, offset + 2), 16) / 255;
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const c = channel(hex, offset);
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Picks near-white or near-black text for a coloured background, whichever reads better. */
export function readableOn(background: string) {
  return contrastRatio(background, "#ffffff") >= contrastRatio(background, "#14121f") ? "#ffffff" : "#14121f";
}

/** Darkens a colour until it reaches AA contrast on off-white, so links and headings stay legible. */
export function ensureContrast(hex: string, against = "#faf9f6", min = 4.5) {
  let [r, g, b] = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
  for (let i = 0; i < 20 && contrastRatio(toHex(r, g, b), against) < min; i += 1) {
    r = Math.round(r * 0.88);
    g = Math.round(g * 0.88);
    b = Math.round(b * 0.88);
  }
  return toHex(r, g, b);
}

function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
}
