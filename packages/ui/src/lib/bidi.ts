/**
 * Bidi helpers for mixed Persian/English content.
 *
 * The UI ships in English, so every message is rendered inside an LTR document.
 * Persian text therefore needs per-block direction detection instead of relying on
 * the document direction. We use a lightweight weight heuristic (letters + words)
 * rather than the browser's first-strong `dir="auto"` rule because Persian tech
 * answers routinely start with an English identifier ("API ...", "React ...") while
 * the sentence itself is Persian.
 */
export type TextDirection = "rtl" | "ltr";

const PERSIAN_LETTER_TEST = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u;
const PERSIAN_LETTER_GLOBAL = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/gu;
const LATIN_LETTER_GLOBAL = /[A-Za-z\u00C0-\u024F]/gu;
const PERSIAN_WORD_GLOBAL = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/gu;
const LATIN_WORD_GLOBAL = /[A-Za-z][A-Za-z0-9_'-]*/g;
const FIRST_STRONG_GLOBAL = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FFA-Za-z\u00C0-\u024F]/u;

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
  // Weight words as well as letters: a Persian sentence with several Latin technical
  // terms still reads RTL, while an English sentence quoting one Persian word stays LTR.
  const persianWeight = persianLetters + persianWords * 3;
  const latinWeight = latinLetters + latinWords * 3;

  // If the line opens in Persian, keep it RTL unless Latin text overwhelmingly dominates
  // (for example "توضیح: Z.ai's coding agent harness (نسخه دسکتاپ Electron...)").
  const firstStrong = FIRST_STRONG_GLOBAL.exec(sample);
  const startsPersian = Boolean(firstStrong && PERSIAN_LETTER_TEST.test(firstStrong[0]));
  if (startsPersian) {
    return persianWeight * 2 >= latinWeight ? "rtl" : "ltr";
  }
  // A line that opens in Latin only flips to RTL when Persian clearly dominates
  // (for example "API این است").
  return persianWeight >= latinWeight * 1.25 ? "rtl" : "ltr";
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
