import { useSyncExternalStore } from "react";
import { readSafeLocalStorage, writeSafeLocalStorage } from "@/lib/browserEnvironment.js";

/**
 * Local Persian-reading preferences (calendar, digits, font).
 *
 * Kept in localStorage next to the existing theme / UI font-size preferences so they
 * apply instantly without a round trip to the host. Components that render dates or
 * numbers subscribe through useFaPreferences() to re-render when a preference changes.
 */
export type FaCalendar = "gregorian" | "jalali";
export type FaDigits = "latin" | "persian";
export type FaFont = "vazirmatn" | "system";

export interface FaPreferences {
  calendar: FaCalendar;
  digits: FaDigits;
  font: FaFont;
}

export const DEFAULT_FA_PREFERENCES: FaPreferences = {
  calendar: "gregorian",
  digits: "latin",
  font: "vazirmatn",
};

const FA_PREFERENCES_STORAGE_KEYS = {
  calendar: "zcode-fa-calendar",
  digits: "zcode-fa-digits",
  font: "zcode-fa-font",
} as const;

type FaPreferenceKey = keyof typeof FA_PREFERENCES_STORAGE_KEYS;

function normalizeCalendar(value: string | null): FaCalendar {
  return value === "jalali" ? "jalali" : "gregorian";
}

function normalizeDigits(value: string | null): FaDigits {
  return value === "persian" ? "persian" : "latin";
}

function normalizeFont(value: string | null): FaFont {
  return value === "system" ? "system" : "vazirmatn";
}

let cachedPreferences: FaPreferences | null = null;
const listeners = new Set<() => void>();

function loadPreferences(): FaPreferences {
  return {
    calendar: normalizeCalendar(readSafeLocalStorage(FA_PREFERENCES_STORAGE_KEYS.calendar)),
    digits: normalizeDigits(readSafeLocalStorage(FA_PREFERENCES_STORAGE_KEYS.digits)),
    font: normalizeFont(readSafeLocalStorage(FA_PREFERENCES_STORAGE_KEYS.font)),
  };
}

export function getFaPreferences(): FaPreferences {
  if (!cachedPreferences) {
    cachedPreferences = loadPreferences();
  }
  return cachedPreferences;
}

export function applyFaPreferences(preferences: FaPreferences = getFaPreferences()): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.zcodeFaCalendar = preferences.calendar;
  root.dataset.zcodeFaDigits = preferences.digits;
  root.dataset.zcodeFaFont = preferences.font;
}

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

export function setFaPreference<K extends FaPreferenceKey>(
  key: K,
  value: FaPreferences[K],
): void {
  const current = getFaPreferences();
  if (current[key] === value) return;
  writeSafeLocalStorage(FA_PREFERENCES_STORAGE_KEYS[key], value);
  cachedPreferences = { ...current, [key]: value };
  applyFaPreferences();
  notifyListeners();
}

export function subscribeFaPreferences(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFaPreferences(): FaPreferences {
  return useSyncExternalStore(subscribeFaPreferences, getFaPreferences, getFaPreferences);
}

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function toPersianDigits(input: string): string {
  return input.replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)]!);
}

export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

export function localizeDigits(
  input: string,
  digits: FaDigits = getFaPreferences().digits,
): string {
  return digits === "persian" ? toPersianDigits(input) : input;
}

export function localizeNumber(
  value: number,
  digits: FaDigits = getFaPreferences().digits,
): string {
  return localizeDigits(String(value), digits);
}

/* -------------------------------------------------------------------------- */
/* Jalali (Solar Hijri) calendar                                              */
/* Algorithms from jalaali-js (MIT), using the Borkowski 33-year leap cycle.    */
/* -------------------------------------------------------------------------- */

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324,
  2394, 2456, 3178,
];

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

function gregorianToDayNumber(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function jalaliCalendar(jy: number): { march: number; leap: number } {
  const bl = JALALI_BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = JALALI_BREAKS[0]!;
  let jump = 0;
  for (let i = 1; i < bl; i += 1) {
    const jm = JALALI_BREAKS[i]!;
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) {
    leap = 20;
  }
  return { march, leap };
}

export function gregorianToJalali(date: Date): JalaliDate {
  const gy = date.getFullYear();
  const gm = date.getMonth() + 1;
  const gd = date.getDate();
  const jdn = gregorianToDayNumber(gy, gm, gd);
  const gyFromJdn = gy; // The input year is enough for the March anchor.
  let jy = gyFromJdn - 621;
  const r = jalaliCalendar(jy);
  const jdn1f = gregorianToDayNumber(gyFromJdn, 3, r.march);
  let k = jdn - jdn1f;
  let jm: number;
  let jd: number;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export const JALALI_MONTH_NAMES = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

export function formatJalaliDate(
  date: Date,
  options: {
    digits?: FaDigits;
    includeYear?: boolean;
    includeTime?: boolean;
    locale?: string;
  } = {},
): string {
  const digits = options.digits ?? getFaPreferences().digits;
  const { jy, jm, jd } = gregorianToJalali(date);
  const includeYear = options.includeYear ?? true;
  const monthName = JALALI_MONTH_NAMES[jm - 1] ?? "";
  let result = includeYear ? `${jd} ${monthName} ${jy}` : `${jd} ${monthName}`;
  if (options.includeTime) {
    const time = new Intl.DateTimeFormat(options.locale || "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
    result = `${result}، ${time}`;
  }
  return localizeDigits(result, digits);
}

export function formatJalaliShortDate(date: Date, digits?: FaDigits): string {
  const { jy, jm, jd } = gregorianToJalali(date);
  return localizeDigits(`${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`, digits);
}
