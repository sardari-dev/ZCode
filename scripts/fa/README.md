# ZCode فارسی / راست‌چین (فورک شخصی)

- مخزن محلی: `~/projects/zcode-fa` — برنچ: `fa-rtl`
- فورک گیت‌هاب: `https://github.com/sardari-dev/ZCode`
- آخرین نسخه: `https://github.com/sardari-dev/ZCode/releases/latest`
- مخزن اصلی: `upstream` → `https://github.com/zai-org/ZCode.git`

## نصب بسته

### لینوکس (Ubuntu/Debian)

بعد از بستن کامل ZCode، در ترمینال اجرا کنید:

```bash
bash ~/Desktop/install-zcode-fa.sh
```

اگر ZCode باز باشد و بخواهید اسکریپت خودش ببندد:

```bash
bash ~/Desktop/install-zcode-fa.sh --kill
```

بعد از نصب، ZCode را از منوی برنامه‌ها یا با `/opt/ZCode/zcode` اجرا کنید.

### ویندوز

فایل `ZCode-<version>-win-x64.exe` را از صفحه Releases دانلود و اجرا کنید. نسخه ویندوزی بدون امضای Authenticode است؛ اگر SmartScreen هشدار داد، «More info → Run anyway» را بزنید. آپدیت‌های بعدی از داخل خود برنامه انجام می‌شود.

## آپدیت خودکار از داخل برنامه

نسخه‌های این فورک (از `4.2.4-fa1` به بعد) آپدیت را از انتشارات گیت‌هاب همین فورک می‌خوانند:

- فید آپدیت: `https://github.com/sardari-dev/ZCode/releases/latest/download/latest-linux.yml`
- ورک‌فلو: `.github/workflows/fa-auto-update.yml`

ورک‌فلو هر ساعت `upstream/main` را چک می‌کند؛ اگر کامیت جدیدی آمده باشد:
1. `fa-rtl` را روی `upstream/main` ری‌بیس می‌کند.
2. نسخه بعدی (مثلاً `4.2.5-fa1`) را می‌سازد.
3. `.deb` و `latest-linux.yml` را در GitHub Releases منتشر می‌کند.
4. نسخه را در `scripts/fa/version-core.txt` جلو می‌برد و برنچ را push می‌کند.

برنامه ZCode نصب‌شده از همان دکمه/اعلان آپدیت خودش استفاده می‌کند و بسته جدید فورک را دانلود و نصب می‌کند (ممکن است هنگام نصب رمز sudo بخواهد).

> اگر آپدیت رسمی Z.ai از فید رسمی نصب شود، کد فارسی‌سازی پاک می‌شود؛ به همین دلیل فید رسمی در این فورک استفاده نمی‌شود.

## آپدیت دستی (پشتیبان)

```bash
bash ~/Desktop/update-zcode-fa.sh
```

این اسکریپت محلی هم `upstream/main` را می‌گیرد، `fa-rtl` را rebase می‌کند و `.deb` جدید را می‌سازد.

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
- بیلد با `ZCODE_AUTO_UPDATE=1` انجام می‌شود، ولی فید آپدیت در `packages/desktop/src/main/faUpdateConfig.ts` به انتشارات فورک خودمان اشاره می‌کند.
- نسخه بسته به صورت خودکار بالاتر از نسخه قبلی انتخاب می‌شود تا `apt` آن را به‌عنوان ارتقا نصب کند.
- تغییرات اصلی فارسی‌سازی در `packages/ui/src/lib/bidi.ts`، `rehypeBidiAuto.ts`، `bidi.css`، `code-viewer.tsx` و چند کامپوننت چت است.
