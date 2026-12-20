<div align="center">

# ZCode Persian — RTL & Bilingual Edition

**A Persian-first, right-to-left fork of [ZCode](https://github.com/zai-org/ZCode) for Iranian users**

[![GitHub release](https://img.shields.io/github/v/release/sardari-dev/ZCode?label=latest)](https://github.com/sardari-dev/ZCode/releases/latest)
[![Auto Update](https://github.com/sardari-dev/ZCode/actions/workflows/fa-auto-update.yml/badge.svg)](https://github.com/sardari-dev/ZCode/actions/workflows/fa-auto-update.yml)
[![FA Tests](https://github.com/sardari-dev/ZCode/actions/workflows/fa-tests.yml/badge.svg)](https://github.com/sardari-dev/ZCode/actions/workflows/fa-tests.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

[Download latest release](https://github.com/sardari-dev/ZCode/releases/latest) · [Persian documentation](README.fa.md) · [Upstream ZCode](https://github.com/zai-org/ZCode)

</div>

---

## Why this fork?

ZCode is a powerful coding agent harness, but its UI is English/LTR and not optimized for Persian reading and writing. This fork keeps the upstream core intact while making the entire chat experience professional for Persian users:

- **Automatic, smart RTL in chat:** every paragraph, heading, list item and table cell picks its own direction — Persian is right-aligned, English stays left-aligned.
- **Accurate mixed-language detection:** lines like `Node 24.14.0 و pnpm 10.33.2 نصب شد` or `ZCode-4.2.2-fa1-linux-amd64.deb — بسته نصب` are detected as Persian and stay RTL even though they begin with English; purely English lines like `Please run npm install` remain LTR.
- **Code blocks and Persian comments:** code always stays LTR, while Persian comments inside code (including mixed Persian/English comments such as `# اجرای دسکتاپ در حالت توسعه`) are isolated as RTL spans so they remain readable.
- **Persian tables:** tables in Persian replies are rendered RTL with correct column order, and each cell handles its own content direction.
- **Chat input, user bubbles, agent reasoning and sidebar/header titles:** all auto-detect direction and align correctly.
- **Direct chat and project deletion:** a destructive "Delete chat" action in the sidebar task context menu (all views: Projects, Grouped, Timeline, Unread) with confirmation and permanent session-data cleanup; project deletion also asks for a clear confirmation.
- **Bulk chat management:** open the list icon in the sidebar header (available in every sidebar view) to select multiple chats, search them, and archive, delete, or move them to a group in one action.
- **Chat export:** export any conversation as Markdown (`.md`), JSON (`.json`), or PDF (`.pdf`) from its context menu; PDF preserves RTL Persian text and LTR code blocks.
- **Backup & Restore across Linux and Windows:** Settings → *Backup & Restore* creates a portable `.zip` of chats, sessions, projects, settings, credentials, and memories. Restoring stages the archive and applies it automatically when ZCode restarts.
- **Normalized Persian search:** global chat search, command-center history, archive filters, and task find match Arabic/Persian letter variants (`ي`/`ی`, `ك`/`ک`, `ة`/`ه`), ZWNJ/space differences, diacritics, and Persian/Arabic digits.
- **Persian reading options:** Settings → *Appearance* offers Vazirmatn or system font, Gregorian or Jalali (Solar Hijri) calendar, Latin or Persian digits, and two extra themes — *Warm Sepia* and *Midnight Blue*.
- **Persian command palette:** commands include Persian keywords (`تنظیمات`, `ترمینال`, `تم`, `مرورگر`, `مهارت‌ها`, …) with normalized matching.
- **Vazirmatn font:** Persian glyphs use the bundled Vazirmatn font while Latin text keeps the system UI font.
- **Self-updating from the fork's own feed:** the in-app update button reads releases from this fork, not the official package, so Persian/RTL changes are never overwritten.
- **Linux and Windows builds:** every release ships a `.deb` for Ubuntu/Debian and an NSIS installer for Windows.

## Screenshots

<p align="center">
  <img src="docs/fa/screenshots/demo.gif" alt="Animated demo: RTL chat, RTL table, Persian code comment, and in-app update button" width="920" />
  <br/>
  <sub>Animated demo of smart RTL chat, RTL tables, isolated Persian code comments, and the in-app update button (sanitized demo content).</sub>
</p>

<p align="center">
  <img src="docs/fa/screenshots/demo-chat.png" alt="Demo of RTL chat, table and Persian code comment" width="900" />
  <br/>
  <sub>Illustrative demo of RTL chat, RTL table and a Persian comment inside LTR code (demo content).</sub>
</p>

<p align="center">
  <img src="docs/fa/screenshots/update-button.png" alt="In-app update button" width="720" />
  <br/>
  <sub>The green update button in the top bar; updates are read from this fork's releases.</sub>
</p>

## Download & Install

Always download the latest version from [Releases](https://github.com/sardari-dev/ZCode/releases/latest):

| Platform | File | Install |
| --- | --- | --- |
| **Linux (Ubuntu/Debian x64)** | `ZCode-<version>-linux-amd64.deb` | `sudo apt install ./ZCode-<version>-linux-amd64.deb` |
| **Windows (x64)** | `ZCode-<version>-win-x64.exe` | Run the NSIS installer |

> On Linux, if the official ZCode package is installed, this fork's `.deb` upgrades the same `/opt/ZCode` location and keeps your data (`~/.zcode` and `~/.config/ZCode`) untouched.

### First-time Linux install

```bash
# after closing ZCode completely
sudo apt install ~/Desktop/ZCode-*-linux-amd64.deb
```

Or with the helper script:

```bash
bash ~/Desktop/install-zcode-fa.sh
```

### First-time Windows install

Run `ZCode-<version>-win-x64.exe` and follow the installer. The Windows fork build is not Authenticode-signed (no commercial certificate), so Windows SmartScreen may show a warning — continue with **More info → Run anyway**. Future updates are handled inside the app.

## Automatic Updates

From version `4.2.4-fa1` onward:

1. The app checks the fork's update feed on startup and periodically:
   `https://github.com/sardari-dev/ZCode/releases/latest/download/latest-linux.yml` (Linux)
   or `https://github.com/sardari-dev/ZCode/releases/latest/download/latest.yml` (Windows).
2. When a newer release exists, the green update button appears in the top bar.
3. Clicking it downloads and installs the new package (Linux may ask for your `sudo` password) and relaunches the app.
4. Because the new package is built from this same fork, all Persian/RTL changes are preserved.

### Automated build pipeline

The [`.github/workflows/fa-auto-update.yml`](.github/workflows/fa-auto-update.yml) workflow checks upstream (`zai-org/ZCode`) every hour:

- If upstream has new commits, it rebases the `fa-rtl` branch onto `upstream/main`.
- It builds Linux and Windows packages in parallel.
- It publishes both packages with their update manifests (`latest-linux.yml` and `latest.yml`) to GitHub Releases.
- It bumps the version in `scripts/fa/version-core.txt` so every release is newer than the previous one.

If an upstream change conflicts with our patches, the workflow stops at the rebase step and never publishes a broken release; after resolving the conflict, the next run continues.

**Publishing your own changes:** every push to the `fa-rtl` branch triggers the workflow to build and publish a new release. Everyone who installed an auto-update-enabled build sees the green update button in the app and gets the new version with one click. (For docs-only pushes, add `[skip ci]` to the commit message to skip the build.)

## Chat management, backup and Persian reading options

| Where | What you can do |
| --- | --- |
| Sidebar toolbar → list icon | **Manage chats:** search, select multiple chats, then archive, delete, or move them to a group. |
| Chat right-click → **Export chat** | Export the conversation as **Markdown**, **JSON**, or **PDF**. |
| Chat/project right-click → **Delete** | Permanently delete a chat (with confirmation) or remove a project (with confirmation; files on disk are kept). |
| Settings → **Backup & Restore** | Create a portable `.zip` backup and restore it on this or another computer (Linux ↔ Windows). Restoring relaunches ZCode to apply the backup. |
| Settings → **Appearance → Persian & calendar** | Choose Vazirmatn/system font, Gregorian/Jalali calendar, Latin/Persian digits, and *Warm Sepia* / *Midnight Blue* themes. |
| Command palette (`Ctrl/Cmd+K`) | Search commands in English or Persian. |
| Global search | Finds chats with Arabic/Persian letter variants, ZWNJ differences, and Persian digits. |

## Testing and contributing

```bash
pnpm test:fa      # bidi detection, Persian code-comment isolation, search normalization
pnpm typecheck
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, RTL guidelines, and the pull-request checklist, and [CHANGELOG.md](CHANGELOG.md) for release history.

## Build from Source

Prerequisites:

- Node.js **24.14.0**
- pnpm **10.33.2**
- Git

```bash
git clone https://github.com/sardari-dev/ZCode.git
cd ZCode
git checkout fa-rtl
pnpm install
```

### Linux

```bash
bash scripts/fa/build-linux.sh
```

The output is written to `packages/desktop/dist/` (and staged on `~/Desktop/` when run locally).

### Windows

In PowerShell:

```powershell
$env:ZCODE_ENV = "production"
$env:ZCODE_AUTO_UPDATE = "1"
$env:ZCODE_WINDOWS_CMAKE_GENERATOR = "Visual Studio 18 2026" # or "Visual Studio 17 2022" depending on your Visual Studio
pnpm bundle:desktop -- --os win --arch x64
```

> Windows builds require Visual Studio with the "Desktop development with C++" workload and CMake.

## How the RTL support is implemented

| Path | Purpose |
| --- | --- |
| `packages/ui/src/lib/bidi.ts` | Direction detection based on Persian/English letter and word ratios |
| `packages/ui/src/lib/rehypeBidiAuto.ts` | Automatically adds `dir` and `lang="fa"` to Markdown blocks (paragraphs, lists, tables, blockquotes) |
| `packages/ui/src/bidi.css` | Vazirmatn font and bidi rules for code, tables, lists and blocks |
| `packages/ui/src/components/ui/code-viewer.tsx` | Splits Persian comments inside Shadow DOM code lines into isolated RTL spans |
| `packages/ui/src/components/ai-elements/message.tsx` | Wires the rehype plugin and inline code direction |
| `packages/ui/src/v4/ConversationRowView.tsx`, `ConversationUserInputBubble.tsx` | Direction handling for agent/user messages and reasoning |
| `packages/ui/src/LexicalChatInput.tsx` | Auto-direction chat input |
| `packages/desktop/src/main/faUpdateConfig.ts` | Fork update feed URL and Windows update settings |
| `packages/ui/src/lib/codeCommentBidi.ts` | Testable split of Persian comment markers from comment bodies |
| `packages/ui/src/lib/faPreferences.ts` | Jalali calendar, Persian digits, and font preferences + formatting helpers |
| `packages/ui/src/lib/searchNormalize.ts` | Normalized Persian search matching (letter variants, ZWNJ, digits) |
| `packages/ui/src/lib/chatExport.ts` | Markdown/JSON/PDF chat export builders and print host |
| `packages/ui/src/project-sidebar/BulkTaskManagerDialog.tsx` | Bulk chat selection and archive/delete/move-to-group UI |
| `packages/ui/src/settings/BackupRestoreSection.tsx` | Backup & Restore settings UI |
| `packages/desktop/src/main/desktopDataBackup.ts` | Portable data backup zip and staged restore IPC |
| `packages/desktop/src/main/desktopFaRestoreBootstrap.ts` | Applies a staged restore before data services start |
| `scripts/fa/tests/` | Node test suite for bidi, code comments, and search normalization |
| `scripts/fa/` | Build, versioning, manifest, release-notes and local update scripts |

## FAQ

**How do releases work?**
Every successful workflow run publishes a new rolling release and removes older `v*-fa*` releases, so the Releases page keeps the latest Linux and Windows builds plus their update manifests. The app's updater always reads the latest release.

**Why not use the official Z.ai update feed?**
The official package does not contain this fork's RTL changes, so installing it would remove all Persian customizations. The update feed in `faUpdateConfig.ts` therefore points to this fork's releases.

**Does Windows reject updates because the installer is unsigned?**
Windows fork builds have no Authenticode signature, so the fork skips the Windows signature check; electron-updater still verifies the SHA-512 checksum from the manifest downloaded over HTTPS.

**How can I contribute?**
Read [CONTRIBUTING.md](CONTRIBUTING.md), then open issues or pull requests improving bidi detection, code-comment handling, Persian UX, tests, packaging, or documentation. If this project helps you, please ⭐ the repository so more Persian developers can find it.

## Credits & License

- Based on [ZCode](https://github.com/zai-org/ZCode) by Z.ai (Apache-2.0)
- [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font (SIL OFL 1.1)
- Fork changes are released under Apache-2.0; keep [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) intact.
