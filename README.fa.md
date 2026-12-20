<div align="center">

# ZCode فارسی — نسخه راست‌چین و بهینه برای فارسی

**فورک فارسی و راست‌چین [ZCode](https://github.com/zai-org/ZCode) برای کاربران ایرانی**

[![GitHub release](https://img.shields.io/github/v/release/sardari-dev/ZCode?label=latest)](https://github.com/sardari-dev/ZCode/releases/latest)
[![Auto Update](https://github.com/sardari-dev/ZCode/actions/workflows/fa-auto-update.yml/badge.svg)](https://github.com/sardari-dev/ZCode/actions/workflows/fa-auto-update.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

[دانلود نسخه جدید](https://github.com/sardari-dev/ZCode/releases/latest) · [English README](README.md) · [مخزن اصلی](https://github.com/zai-org/ZCode)

</div>

---

## چرا این فورک؟

ZCode یک ایجنت کدنویسی قدرتمند است، اما رابط کاربری آن انگلیسی/چپ‌چین است و برای نوشتن و خواندن فارسی بهینه نیست. این فورک بدون دست‌زدن به هسته اصلی، تجربه فارسی را در تمام بخش‌های چت حرفه‌ای می‌کند:

- **راست‌چین خودکار و هوشمند در چت:** هر پاراگراف، تیتر، آیتم لیست و سلول جدول بر اساس زبانش جهت‌دهی می‌شود؛ فارسی راست‌چین و انگلیسی چپ‌چین.
- **تشخیص درست متن‌های ترکیبی:** خطی مثل `Node 24.14.0 و pnpm 10.33.2 نصب شد` یا `ZCode-4.2.2-fa1-linux-amd64.deb — بسته نصب` با وجود شروع انگلیسی، فارسی تشخیص داده می‌شود و راست‌چین می‌ماند؛ متن کاملاً انگلیسی مثل `Please run npm install` همچنان چپ‌چین می‌ماند.
- **کد بلاک‌ها و کامنت‌های فارسی:** کد همیشه چپ‌چین و LTR می‌ماند، اما کامنت‌های فارسی داخل کد (حتی ترکیب فارسی و انگلیسی مثل `# اجرای دسکتاپ در حالت توسعه`) به صورت RTL ایزوله می‌شوند تا خوانا باشند.
- **جدول‌های فارسی:** جدول‌ها در پاسخ‌های فارسی به صورت RTL با ترتیب ستون درست نمایش داده می‌شوند و هر سلول جهت متن خودش را دارد.
- **ورودی چت، پیام‌های کاربر، بخش «فکر کردن» ایجنت و عنوان‌های سایدبار/هدر:** همگی با تشخیص خودکار جهت، راست‌چین می‌شوند.
- **حذف مستقیم چت:** گزینه «Delete chat» در منوی راست‌کلیک چت با دیالوگ تایید و حذف کامل داده‌های نشست.
- **فونت وزیرمتن:** گلیف‌های فارسی با فونت وزیرمتن نمایش داده می‌شوند؛ متن لاتین همان فونت اصلی سیستم را نگه می‌دارد.
- **آپدیت خودکار از فید اختصاصی فورک:** دکمه آپدیت داخل برنامه نسخه‌های همین فورک را می‌گیرد، نه بسته رسمی را؛ بنابراین تغییرات فارسی‌سازی هرگز پاک نمی‌شوند.
- **خروجی برای لینوکس و ویندوز:** هر ریلیز شامل `.deb` برای اوبونتو/دبیان و نصب‌کننده NSIS برای ویندوز است.

## تصاویر

<p align="center">
  <img src="docs/fa/screenshots/demo-chat.png" alt="نمایش نمونه چت راست‌چین، جدول و کامنت فارسی در کد" width="900" />
  <br/>
  <sub>نمایش نمونه از چت راست‌چین، جدول RTL و کامنت فارسی داخل کد (محتوای نمایشی).</sub>
</p>

<p align="center">
  <img src="docs/fa/screenshots/update-button.png" alt="دکمه آپدیت داخل برنامه" width="720" />
  <br/>
  <sub>دکمه سبز آپدیت در نوار بالا؛ آپدیت‌ها از ریلیزهای همین فورک خوانده می‌شوند.</sub>
</p>

## دانلود و نصب

همیشه آخرین نسخه را از صفحه [Releases](https://github.com/sardari-dev/ZCode/releases/latest) دانلود کنید:

| سیستم‌عامل | فایل | نصب |
| --- | --- | --- |
| **لینوکس (Ubuntu/Debian x64)** | `ZCode-<version>-linux-amd64.deb` | `sudo apt install ./ZCode-<version>-linux-amd64.deb` |
| **ویندوز (x64)** | `ZCode-<version>-win-x64.exe` | اجرای فایل نصب (NSIS) |

> اگر روی لینوکس نسخه رسمی ZCode نصب است، بسته این فورک همان مسیر `/opt/ZCode` را ارتقا می‌دهد و داده‌های شما (`~/.zcode` و `~/.config/ZCode`) دست‌نخورده می‌ماند.

### نصب اولیه در لینوکس

```bash
# بعد از بستن کامل ZCode
sudo apt install ~/Desktop/ZCode-*-linux-amd64.deb
```

یا اگر از اسکریپت آماده استفاده می‌کنید:

```bash
bash ~/Desktop/install-zcode-fa.sh
```

### نصب اولیه در ویندوز

فایل `ZCode-<version>-win-x64.exe` را اجرا کنید و مراحل نصب را ادامه دهید. نسخه ویندوزی این فورک بدون امضای Authenticode است (چون گواهی تجاری ندارد)؛ ویندوز ممکن است هنگام اجرای فایل هشدار SmartScreen نشان دهد که با «More info → Run anyway» قابل ادامه است. آپدیت‌های بعدی از داخل خود برنامه انجام می‌شوند.

## آپدیت خودکار

از نسخه `4.2.4-fa1` به بعد:

1. برنامه هنگام باز شدن و در فواصل زمانی، فید آپدیت فورک را بررسی می‌کند:
   `https://github.com/sardari-dev/ZCode/releases/latest/download/latest-linux.yml` (لینوکس)
   یا `https://github.com/sardari-dev/ZCode/releases/latest/download/latest.yml` (ویندوز)
2. اگر نسخه جدیدتری در Releases فورک باشد، دکمه سبز آپدیت در نوار بالا ظاهر می‌شود.
3. با کلیک روی آن، بسته جدید دانلود و نصب می‌شود (در لینوکس ممکن است رمز `sudo` پرسیده شود) و برنامه دوباره باز می‌شود.
4. چون بسته جدید هم از همین فورک ساخته می‌شود، تمام تغییرات فارسی‌سازی در آن حفظ می‌شوند.

### چرخه ساخت خودکار

ورک‌فلو [`.github/workflows/fa-auto-update.yml`](.github/workflows/fa-auto-update.yml) هر ساعت مخزن اصلی (`zai-org/ZCode`) را چک می‌کند:

- اگر کامیت جدیدی آمده باشد، برنچ `fa-rtl` را روی `upstream/main` ری‌بیس می‌کند.
- به صورت هم‌زمان نسخه لینوکس و ویندوز را می‌سازد.
- هر دو بسته را به همراه فایل‌های manifest (`latest-linux.yml` و `latest.yml`) در GitHub Releases منتشر می‌کند.
- شماره نسخه را در `scripts/fa/version-core.txt` جلو می‌برد تا نسخه بعدی همیشه بالاتر از نسخه قبلی باشد.

اگر آپدیت رسمی با تغییرات ما تداخل داشته باشد، ورک‌فلو در مرحله rebase متوقف می‌شود و هیچ ریلیز خرابی منتشر نمی‌کند؛ بعد از رفع تداخل، اجرای بعدی ادامه می‌دهد.

**انتشار تغییرات خودمان:** هر کامیتی که روی برنچ `fa-rtl` پوش شود، ورک‌فلو را اجرا می‌کند و یک نسخه جدید می‌سازد و منتشر می‌کند؛ همه کاربرانی که نسخه دارای آپدیت خودکار را نصب کرده‌اند، دکمه سبز آپدیت را در بالای برنامه می‌بینند و با زدنش نسخه جدید را می‌گیرند. (برای پوش‌های فقط مستنداتی می‌توانید در پیام کامیت `[skip ci]` بگذارید تا بیلد اجرا نشود.)

## ساخت از سورس

پیش‌نیازها:

- Node.js **24.14.0**
- pnpm **10.33.2**
- Git

```bash
git clone https://github.com/sardari-dev/ZCode.git
cd ZCode
git checkout fa-rtl
pnpm install
```

### لینوکس

```bash
bash scripts/fa/build-linux.sh
```

خروجی در `packages/desktop/dist/` و (در صورت اجرای محلی) روی `~/Desktop/` قرار می‌گیرد.

### ویندوز

در PowerShell:

```powershell
$env:ZCODE_ENV = "production"
$env:ZCODE_AUTO_UPDATE = "1"
$env:ZCODE_WINDOWS_CMAKE_GENERATOR = "Visual Studio 18 2026" # یا "Visual Studio 17 2022" بسته به نسخه نصب‌شده
pnpm bundle:desktop -- --os win --arch x64
```

> ساخت ویندوز به Visual Studio با workload «Desktop development with C++» و CMake نیاز دارد.

## ساختار تغییرات فارسی‌سازی

| مسیر | نقش |
| --- | --- |
| `packages/ui/src/lib/bidi.ts` | تشخیص جهت متن بر اساس نسبت حروف/کلمات فارسی و انگلیسی |
| `packages/ui/src/lib/rehypeBidiAuto.ts` | افزودن خودکار `dir` و `lang="fa"` به بلوک‌های مارک‌داون (پاراگراف، لیست، جدول، نقل‌قول) |
| `packages/ui/src/bidi.css` | فونت وزیرمتن و قواعد bidi برای کد، جدول، لیست و بلوک‌ها |
| `packages/ui/src/components/ui/code-viewer.tsx` | جداسازی کامنت فارسی داخل کد در Shadow DOM و نمایش RTL آن |
| `packages/ui/src/components/ai-elements/message.tsx` | اتصال پلاگین rehype و جهت‌دهی کدهای inline |
| `packages/ui/src/v4/ConversationRowView.tsx` و `ConversationUserInputBubble.tsx` | جهت‌دهی پیام‌های ایجنت، کاربر و بخش «فکر کردن» |
| `packages/ui/src/LexicalChatInput.tsx` | ورودی چت با تشخیص خودکار جهت فارسی |
| `packages/desktop/src/main/faUpdateConfig.ts` | آدرس فید آپدیت اختصاصی فورک و تنظیمات آپدیت ویندوز |
| `scripts/fa/` | اسکریپت‌های ساخت، نسخه‌گذاری، manifest و آپدیت محلی |

## سوالات متداول

**چرا در صفحه Releases چند نسخه دیده می‌شود؟**
هر اجرای موفق ورک‌فلو یک ریلیز جدید می‌سازد؛ آپدیت‌گیر برنامه همیشه آخرین ریلیز (`latest`) را می‌خواند. نسخه‌های قدیمی‌تر فقط سابقه تاریخی هستند و می‌توانید از آخرین ریلیز استفاده کنید.

**چرا آپدیت رسمی Z.ai را نصب نمی‌کنیم؟**
بسته رسمی کدهای فارسی‌سازی این فورک را ندارد و نصب آن همه تغییرات RTL را پاک می‌کند. به همین دلیل فید آپدیت در `faUpdateConfig.ts` به ریلیزهای همین فورک اشاره می‌کند.

**آیا نصب آپدیت در ویندوز به خاطر امضا رد می‌شود؟**
نسخه‌های ویندوزی این فورک امضای Authenticode ندارند؛ بررسی امضای ویندوز در این فورک غیرفعال شده اما بررسی SHA-512 فایل دانلودی از manifest همچنان انجام می‌شود.

**چطور می‌توانم کمک کنم؟**
با ثبت Issue و Pull Request برای بهبود تشخیص جهت متن، پوشش کامنت‌های کد، ترجمه رابط کاربری یا مستندات. اگر این پروژه برایتان مفید بود، با ⭐️ به مخزن کمک کنید تا بیشتر دیده شود.

## اعتبار و مجوز

- بر پایه [ZCode](https://github.com/zai-org/ZCode) از Z.ai (مجوز Apache-2.0)
- فونت [وزیرمتن](https://github.com/rastikerdar/vazirmatn) (مجوز SIL OFL 1.1)
- تغییرات این فورک نیز تحت مجوز Apache-2.0 منتشر می‌شوند؛ فایل‌های [LICENSE](LICENSE) و [NOTICE.md](NOTICE.md) را حفظ کنید.
