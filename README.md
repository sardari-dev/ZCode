<div align="center">

# ZCode Persian — RTL & Bilingual Edition

**A Persian-first, right-to-left fork of [ZCode](https://github.com/zai-org/ZCode) for Iranian users**

[![GitHub release](https://img.shields.io/github/v/release/sardari-dev/ZCode?label=latest)](https://github.com/sardari-dev/ZCode/releases/latest)
[![Auto Update](https://github.com/sardari-dev/ZCode/actions/workflows/fa-auto-update.yml/badge.svg)](https://github.com/sardari-dev/ZCode/actions/workflows/fa-auto-update.yml)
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
- **Direct chat deletion:** a destructive "Delete chat" action in the sidebar context menu with confirmation and permanent session-data cleanup.
- **Vazirmatn font:** Persian glyphs use the bundled Vazirmatn font while Latin text keeps the system UI font.
- **Self-updating from the fork's own feed:** the in-app update button reads releases from this fork, not the official package, so Persian/RTL changes are never overwritten.
- **Linux and Windows builds:** every release ships a `.deb` for Ubuntu/Debian and an NSIS installer for Windows.

## Screenshots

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
| `scripts/fa/` | Build, versioning, manifest and local update scripts |

## FAQ

**Why do multiple releases appear on the Releases page?**
Every successful workflow run publishes a new version; the app's updater always reads the latest release (`latest`). Older releases are kept as history and are not used by the updater.

**Why not use the official Z.ai update feed?**
The official package does not contain this fork's RTL changes, so installing it would remove all Persian customizations. The update feed in `faUpdateConfig.ts` therefore points to this fork's releases.

**Does Windows reject updates because the installer is unsigned?**
Windows fork builds have no Authenticode signature, so the fork skips the Windows signature check; electron-updater still verifies the SHA-512 checksum from the manifest downloaded over HTTPS.

**How can I contribute?**
Open issues or pull requests improving bidi detection, code-comment handling, UI translations or documentation. If this project helps you, please ⭐ the repository so more Persian developers can find it.

## Credits & License

- Based on [ZCode](https://github.com/zai-org/ZCode) by Z.ai (Apache-2.0)
- [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font (SIL OFL 1.1)
- Fork changes are released under Apache-2.0; keep [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) intact.
