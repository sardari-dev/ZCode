/**
 * Search normalization for Persian/Arabic text.
 *
 * Users type with a Persian keyboard (ی / ک / ه) while stored content may use Arabic
 * code points (ي / ك / ة), with or without ZWNJ (نیم‌فاصله) and diacritics. Comparing raw
 * strings misses those matches, so both sides go through the same normalization first.
 */

const CHARACTER_REPLACEMENTS: Record<string, string> = {
  // Arabic letter variants → Persian forms
  "ي": "ی",
  "ى": "ی",
  "ك": "ک",
  "ڪ": "ک",
  "ة": "ه",
  "ۀ": "ه",
  "ە": "ه",
  "ؤ": "و",
  "إ": "ا",
  "أ": "ا",
  "آ": "ا",
  "ٱ": "ا",
  // Arabic-Indic digits → ASCII digits
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

const CHARACTER_REPLACEMENT_PATTERN = new RegExp(
  `[${Object.keys(CHARACTER_REPLACEMENTS).join("")}]`,
  "g",
);

// Harakat, superscript alef, Quranic marks, tatweel and invisible bidi controls.
const STRIP_PATTERN = /[\u0640\u064B-\u065F\u0670\u06D6-\u06ED\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(CHARACTER_REPLACEMENT_PATTERN, (character) => CHARACTER_REPLACEMENTS[character] ?? character)
    .replace(STRIP_PATTERN, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
}

export function splitSearchTokens(query: string): string[] {
  return normalizeSearchText(query).split(" ").filter(Boolean);
}

/**
 * Substring match that also ignores spacing differences (ZWNJ or accidental spaces),
 * so "می‌خوام", "میخوام" and "می خوام" all match each other.
 */
export function matchesNormalizedSearch(haystack: string, needle: string): boolean {
  const normalizedNeedle = normalizeSearchText(needle);
  if (!normalizedNeedle) return true;
  const normalizedHaystack = normalizeSearchText(haystack);
  if (normalizedHaystack.includes(normalizedNeedle)) return true;
  const compactHaystack = normalizedHaystack.replace(/ /g, "");
  const compactNeedle = normalizedNeedle.replace(/ /g, "");
  return compactNeedle.length > 0 && compactHaystack.includes(compactNeedle);
}

/** Every whitespace-separated token in the query must match somewhere in the haystack. */
export function matchesAllSearchTokens(haystack: string, query: string): boolean {
  const tokens = splitSearchTokens(query);
  if (tokens.length === 0) return true;
  const normalizedHaystack = normalizeSearchText(haystack);
  const compactHaystack = normalizedHaystack.replace(/ /g, "");
  return tokens.every(
    (token) =>
      normalizedHaystack.includes(token) ||
      compactHaystack.includes(token.replace(/ /g, "")),
  );
}
