import { detectTextDirection, hasPersianLetters } from "./bidi.js";

/**
 * Comment markers at the start of a source line: // # -- ; % <!-- /* * and REM.
 * The captured prefix keeps its original whitespace; the rest is the comment body.
 */
export const CODE_COMMENT_PREFIX_PATTERN =
  /^(\s*(?:\/\/+|#+|--+|;+|%+|<!--|\/\*+|\*+\/?|REM(?=\s))\s*)([\s\S]*)$/i;

export interface PersianCodeCommentParts {
  prefix: string;
  body: string;
}

/**
 * A Persian comment inside an otherwise LTR code line is displayed as
 * "marker + isolated RTL span". Without the isolation, an English word in the
 * middle of the Persian sentence splits it into separate RTL runs that render
 * out of order. Returns null for non-comment lines, empty bodies, or comments
 * whose natural direction is LTR.
 */
export function splitPersianCodeComment(text: string): PersianCodeCommentParts | null {
  if (!hasPersianLetters(text)) return null;
  const match = CODE_COMMENT_PREFIX_PATTERN.exec(text);
  if (!match) return null;
  const prefix = match[1] ?? "";
  const body = match[2] ?? "";
  if (!body.trim()) return null;
  if (detectTextDirection(body) !== "rtl") return null;
  return { prefix, body };
}
