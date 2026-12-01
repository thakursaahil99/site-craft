import type { LangCode } from "../languages";
import { BN } from "./bn";
import { GU } from "./gu";
import { KN } from "./kn";
import { ML } from "./ml";
import { MR } from "./mr";
import { PA } from "./pa";
import { TA } from "./ta";
import { TE } from "./te";

/**
 * Every string that is not in the "core" table of strings-more.ts, for the 8 non-Hindi languages.
 * Each language is a list of groups in the order of the English dictionary (ROW_KEYS in strings.ts).
 * Groups keep a shifted row from silently mislabelling later strings; strings.test.ts checks sizes.
 *   0: older screens   1: shared messages   2: landing body   3: CMS section types and defaults
 *   4: CMS forms   5: CMS business/SEO + editor labels   6: responsive preview
 */
export const GROUP_SIZES = [134, 41, 34, 32, 41, 44, 5] as const;

export type RowLang = Exclude<LangCode, "en" | "hi">;
export const ROWS: Record<RowLang, string[][]> = { mr: MR, gu: GU, bn: BN, ta: TA, te: TE, kn: KN, ml: ML, pa: PA };
