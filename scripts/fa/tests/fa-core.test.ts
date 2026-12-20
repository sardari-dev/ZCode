import assert from "node:assert/strict";
import test from "node:test";
import {
  detectTextDirection,
  getTextDirectionProps,
  hasPersianLetters,
  stripBidiNeutralContent,
} from "../../../packages/ui/src/lib/bidi.js";
import { splitPersianCodeComment } from "../../../packages/ui/src/lib/codeCommentBidi.js";
import {
  matchesAllSearchTokens,
  matchesNormalizedSearch,
  normalizeSearchText,
} from "../../../packages/ui/src/lib/searchNormalize.js";

test("detectTextDirection: pure Persian is RTL, pure English is LTR", () => {
  assert.equal(detectTextDirection("سلام دنیا"), "rtl");
  assert.equal(detectTextDirection("Hello world"), "ltr");
  assert.equal(detectTextDirection("12345 !!!"), null);
  assert.equal(detectTextDirection(""), null);
});

test("detectTextDirection: mixed lines keep the sentence language", () => {
  const persianLines = [
    "Node 24.14.0 و pnpm 10.33.2 نصب شد",
    "ZCode-4.2.2-fa1-linux-amd64.deb — بسته نصب",
    "فایل README.md را باز کن",
    "خطای `npm install` را بررسی کردم و حل شد",
    "https://github.com/zai-org/ZCode را ببینید",
  ];
  for (const line of persianLines) {
    assert.equal(detectTextDirection(line), "rtl", line);
  }

  const englishLines = [
    "Please run npm install",
    "Open README.md and check the error",
    "This line quotes one Persian word: سلام",
    "The file is located at /home/user/project",
    "Version 4.2.2-fa1 (release notes)",
  ];
  for (const line of englishLines) {
    assert.equal(detectTextDirection(line), "ltr", line);
  }
});

test("detectTextDirection: code/URLs are stripped before measuring", () => {
  assert.equal(hasPersianLetters("`سلام`"), true);
  assert.equal(hasPersianLetters("no persian here"), false);
  assert.equal(stripBidiNeutralContent("`فارسی` English").trim(), "English");
  assert.equal(detectTextDirection("`فارسی` English"), "ltr");
  assert.equal(detectTextDirection("متن `npm run dev` طولانی"), "rtl");
});

test("detectTextDirection: persianBias favors Persian headers", () => {
  assert.equal(detectTextDirection("نام فایل File Name", { persianBias: true }), "rtl");
  assert.equal(detectTextDirection("File Name", { persianBias: true }), "ltr");
});

test("getTextDirectionProps adds lang=fa only for RTL", () => {
  assert.deepEqual(getTextDirectionProps("سلام"), { dir: "rtl", lang: "fa" });
  assert.deepEqual(getTextDirectionProps("Hello"), { dir: "ltr" });
  assert.deepEqual(getTextDirectionProps("123"), {});
});

test("splitPersianCodeComment isolates Persian comment bodies", () => {
  assert.deepEqual(splitPersianCodeComment("# اجرای دسکتاپ در حالت توسعه"), {
    prefix: "# ",
    body: "اجرای دسکتاپ در حالت توسعه",
  });
  assert.deepEqual(splitPersianCodeComment("  // شروع پردازش server"), {
    prefix: "  // ",
    body: "شروع پردازش server",
  });
  assert.deepEqual(splitPersianCodeComment("-- ساخت جدول کاربران"), {
    prefix: "-- ",
    body: "ساخت جدول کاربران",
  });
  assert.deepEqual(splitPersianCodeComment("/* بررسی خطا */"), {
    prefix: "/* ",
    body: "بررسی خطا */",
  });
  assert.deepEqual(splitPersianCodeComment("REM پشتیبان‌گیری"), {
    prefix: "REM ",
    body: "پشتیبان‌گیری",
  });
});

test("splitPersianCodeComment leaves code and English comments untouched", () => {
  assert.equal(splitPersianCodeComment("const message = 'سلام';"), null);
  assert.equal(splitPersianCodeComment("# run the desktop app in dev mode"), null);
  assert.equal(splitPersianCodeComment("#   "), null);
  assert.equal(splitPersianCodeComment("print('سلام') # ok"), null);
});

test("searchNormalize matches Persian variants, ZWNJ and digits", () => {
  assert.equal(matchesNormalizedSearch("می‌خوام برم", "میخوام"), true);
  assert.equal(matchesNormalizedSearch("میخوام برم", "می خوام"), true);
  assert.equal(matchesNormalizedSearch("برنامه‌ی من", "برنامه ي من"), true);
  assert.equal(matchesNormalizedSearch("كاربر جديد", "کاربر"), true);
  assert.equal(matchesNormalizedSearch("ساخت نسخه ۴.۲", "4.2"), true);
  assert.equal(matchesAllSearchTokens("گزارش پروژه جدید", "پروژه گزارش"), true);
  assert.equal(matchesAllSearchTokens("گزارش پروژه جدید", "پروژه حذف"), false);
  assert.equal(normalizeSearchText("  ســــلام  "), "سلام");
});
