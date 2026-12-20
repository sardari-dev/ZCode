/**
 * Bidi helpers for mixed Persian/English content.
 *
 * The UI ships in English, so every message is rendered inside an LTR document.
 * Persian text therefore needs per-block direction detection instead of relying on
 * the document direction. We use a lightweight word/letter ratio heuristic rather
 * than the browser's first-strong `dir="auto"` rule because Persian tech answers
 * routinely open with an English identifier or filename while the sentence itself
 * is Persian ("Node 24.14.0 و pnpm 10.33.2 نصب شد").
 */
export type TextDirection = "rtl" | "ltr";

// Arabic/Persian letter ranges (exclude Arabic-Indic digits U+0660-0669, U+06F0-06F9
// and punctuation U+060C/U+061B/U+061F so numbers in English lines don't count as Persian).
const PERSIAN_LETTER_CHAR =
  "\\u0621-\\u064A\\u066E-\\u066F\\u0671-\\u06D3\\u06D5\\u06E5-\\u06E6\\u06EE-\\u06EF\\u06FA-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF";

const PERSIAN_LETTER_TEST = new RegExp(`[${PERSIAN_LETTER_CHAR}]`, "u");
const PERSIAN_LETTER_GLOBAL = new RegExp(`[${PERSIAN_LETTER_CHAR}]`, "gu");
const PERSIAN_WORD_GLOBAL = new RegExp(
  `[${PERSIAN_LETTER_CHAR}]+(?:\\u200C[${PERSIAN_LETTER_CHAR}]+)*`,
  "gu",
);
const LATIN_LETTER_GLOBAL = /[A-Za-z\u00C0-\u024F]/gu;
const LATIN_WORD_GLOBAL = /[A-Za-z][A-Za-z0-9_'-]*/g;
const FIRST_STRONG_GLOBAL = new RegExp(`[${PERSIAN_LETTER_CHAR}A-Za-z\\u00C0-\\u024F]`, "u");

/** True when `text` contains at least one Persian/Arabic letter. */
export function hasPersianLetters(text: string): boolean {
  return PERSIAN_LETTER_TEST.test(text);
}

/** Remove code/URLs before measuring language weight so identifiers don't skew it. */
export function stripBidiNeutralContent(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/https?:\/\/[^\s)\]]+/g, " ")
    .replace(/\bwww\.[^\s)\]]+/g, " ");
}

function countMatches(text: string, pattern: RegExp): number {
  pattern.lastIndex = 0;
  let count = 0;
  while (pattern.exec(text) !== null) {
    count += 1;
  }
  return count;
}

/**
 * Detect the base direction of a piece of natural-language text.
 * Returns null when the text has no strong characters (numbers, punctuation, emoji).
 */
export function detectTextDirection(
  text: string,
  options: { persianBias?: boolean } = {},
): TextDirection | null {
  if (!text) return null;
  const sample = stripBidiNeutralContent(text);
  const persianLetters = countMatches(sample, PERSIAN_LETTER_GLOBAL);
  const latinLetters = countMatches(sample, LATIN_LETTER_GLOBAL);
  if (persianLetters === 0 && latinLetters === 0) return null;
  if (persianLetters === 0) return "ltr";
  if (latinLetters === 0) return "rtl";

  // Structured content (table headers) should follow Persian whenever Persian is a
  // meaningful share of the text, even if a header contains an English column name.
  if (options.persianBias) {
    return persianLetters * 2 >= latinLetters ? "rtl" : "ltr";
  }

  const persianWords = countMatches(sample, PERSIAN_WORD_GLOBAL);
  const latinWords = countMatches(sample, LATIN_WORD_GLOBAL);
  const totalLetters = persianLetters + latinLetters;
  const persianLetterRatio = persianLetters / totalLetters;
  const totalWords = persianWords + latinWords;
  const persianWordRatio = totalWords > 0 ? persianWords / totalWords : 0;
  const firstStrong = FIRST_STRONG_GLOBAL.exec(sample);
  const startsPersian = Boolean(firstStrong && PERSIAN_LETTER_TEST.test(firstStrong[0]));

  // A line is Persian when it contains at least two Persian words and Persian makes
  // up a meaningful share of it. This catches lines that open with an English
  // identifier/filename ("Node 24.14.0 و pnpm ... نصب شد", "file.deb — بسته نصب")
  // without flipping pure English lines or English lines quoting one Persian word.
  if (persianWords >= 2 && persianLetterRatio >= 0.15 && persianWordRatio >= 0.25) {
    return "rtl";
  }
  if (startsPersian && persianWords >= 1 && persianLetterRatio >= 0.2) {
    return "rtl";
  }

  // Fallback for remaining mixed lines: compare weighted letters + words.
  const persianWeight = persianLetters + persianWords * 3;
  const latinWeight = latinLetters + latinWords * 3;
  return persianWeight > latinWeight ? "rtl" : "ltr";
}

/**
 * Props for a DOM element that should render `text` in its natural direction.
 * RTL blocks also carry `lang="fa"` so the browser picks Persian shaping/fonts.
 */
export function getTextDirectionProps(text: string): {
  dir?: TextDirection;
  lang?: "fa";
} {
  const direction = detectTextDirection(text);
  if (direction === null) return {};
  return direction === "rtl" ? { dir: "rtl", lang: "fa" } : { dir: "ltr" };
}
