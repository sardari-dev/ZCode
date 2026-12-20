# ZCode فارسی / راست‌چین (فورک شخصی)

مخزن: `~/projects/zcode-fa` — برنچ: `fa-rtl` — ریموت اصلی: `upstream` → `https://github.com/zai-org/ZCode.git`

## نصب بسته ساخته‌شده

بعد از بستن کامل ZCode، در ترمینال اجرا کنید:

```bash
bash ~/Desktop/install-zcode-fa.sh
```

اگر ZCode باز باشد و بخواهید اسکریپت خودش ببندد:

```bash
bash ~/Desktop/install-zcode-fa.sh --kill
```

بعد از نصب، ZCode را از منوی برنامه‌ها یا با `/opt/ZCode/zcode` اجرا کنید.

## آپدیت از مخزن اصلی بدون خراب شدن تغییرات

```bash
bash ~/Desktop/update-zcode-fa.sh
```

این اسکریپت:
1. آخرین تغییرات `upstream/main` را می‌گیرد.
2. کامیت‌های فارسی‌سازی (`fa-rtl`) را روی آن rebase می‌کند.
3. نسخه جدید `.deb` را می‌سازد و در Desktop می‌گذارد.

اگر rebase به تداخل خورد، فایل‌های متداخل را درست کنید و بعد:

```bash
cd ~/projects/zcode-fa
git add <files>
git rebase --continue
bash ~/projects/zcode-fa/scripts/fa/build-linux.sh
```

فقط ساخت مجدد بدون آپدیت:

```bash
bash ~/Desktop/update-zcode-fa.sh --rebuild
```

## نکات فنی

- Node 24.14.0 و pnpm 10.33.2 در `~/.local/bin` نصب‌اند؛ اسکریپت‌ها خودشان این مسیر را به `PATH` اضافه می‌کنند.
- بیلد با `ZCODE_AUTO_UPDATE=""` انجام می‌شود تا آپدیت خودکار رسمی، نسخه فارسی را بازنویسی نکند.
- نسخه بسته به صورت خودکار بالاتر از نسخه نصب‌شده انتخاب می‌شود (مثلاً `4.2.2-fa1`) تا `apt` آن را به‌عنوان ارتقا نصب کند.
- تغییرات اصلی فارسی‌سازی در `packages/ui/src/lib/bidi.ts`، `rehypeBidiAuto.ts`، `bidi.css` و چند کامپوننت چت است.
