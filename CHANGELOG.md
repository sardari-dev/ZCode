# Changelog

All notable changes to the ZCode Persian/RTL fork. The fork tracks upstream [zai-org/ZCode](https://github.com/zai-org/ZCode) and publishes rolling releases as `v<version>-fa1`.

## [4.2.10-fa1] — 2026-12-21

### Fixed

- **Delete chat and Export chat in all sidebar views:** the classic task-list context menu (used by Projects, Timeline, Unread, and pinned task rows) now includes the destructive **Delete chat** action and the **Export chat** submenu (Markdown/JSON/PDF), matching the grouped view.
- **Manage chats button in all views:** the sidebar header now shows the **Manage chats** button for Projects, Timeline, and Unread views as well; previously it only appeared in the Grouped view toolbar.

## [4.2.9-fa1] — 2026-12-21

### Added

- **Bulk chat manager:** select multiple chats in the sidebar toolbar to archive, delete, or move them to a group in one action, with search and select-all.
- **Chat export:** export a conversation to Markdown (`.md`), JSON (`.json`), or PDF (`.pdf`) from the chat context menu. PDF output keeps Persian text RTL and code blocks LTR.
- **Backup & Restore:** new Settings → *Backup & Restore* section (desktop). Creates a portable `.zip` of chats, sessions, projects, provider settings, and memories; restoring stages the backup and applies it automatically on the next launch. Works across Linux and Windows.
- **Global search normalization:** task search, command-center history, archive filter, task-find, project management, composer project picker, and the task-index SQL now match Arabic/Persian letter variants (`ي`/`ی`, `ك`/`ک`, `ة`/`ه`), ZWNJ/space differences, diacritics, and Persian/Arabic digits.
- **Jalali calendar:** message timestamps, sidebar task dates, archive dates, and automation next-run dates can be displayed in the Jalali (Solar Hijri) calendar.
- **Persian digits:** optionally display dates, relative times, and schedule numbers with Persian digits (`۰–۹`).
- **Persian typography and themes:** choose Vazirmatn (bundled) or the system font, and use two new themes — *Warm Sepia* and *Midnight Blue* — alongside the existing light/dark/system modes.
- **Persian command palette:** command-palette commands now include Persian keywords (`تنظیمات`, `ترمینال`, `تم`, `مرورگر`, `مهارت‌ها`, etc.) and normalized matching.
- **Project deletion confirmation:** deleting a project from the sidebar now asks for confirmation and clearly explains what is kept on disk.
- **Tests and CI:** `pnpm test:fa` covers bidi direction detection, Persian code-comment splitting, and search normalization; the `FA Tests` GitHub Actions workflow runs tests and typecheck on pushes and pull requests.
- **Community files:** contributing guide, changelog, issue forms, pull-request template, animated demo GIF, and automated release notes.

### Changed

- Search fields use logical, normalized comparisons instead of raw lowercase `includes()`.
- Release publishing now generates notes from the script `scripts/fa/release-notes.mjs` with download links and update instructions.
- READMEs include the animated demo GIF and links to contribution and changelog docs.

### Fixed

- Project deletion no longer happens immediately on a single click.
- Persian search queries match content stored with Arabic letter forms or without ZWNJ.

## [4.2.8-fa1] — 2026-12-21

### Added

- First release shipping the Persian reading preferences (Jalali calendar, Persian digits, Vazirmatn/system font, Warm Sepia and Midnight Blue themes), bulk chat manager, Markdown/JSON/PDF chat export, backup & restore settings, normalized chat/command search, Persian command-palette keywords, project delete confirmation, tests/CI, demo GIF, and community documentation.

## [4.2.7-fa1] — 2026-12-20

### Added

- Direct **Delete chat** action in the sidebar chat context menu (with confirmation and permanent cleanup of archived session data).
- Linux and Windows packages built automatically from the fork's own update feed.

## [4.2.6-fa1] — 2026-12-20

### Added

- Windows NSIS installer alongside the Linux `.deb`; both are published with update manifests for in-app auto-update.
- Persian-first bidi heuristic for mixed Persian/English lines and isolated RTL rendering for Persian comments inside LTR code.

## [4.2.5-fa1] — 2026-12-20

### Added

- In-app auto-update verification against the fork's release feed.

## [4.2.4-fa1] — 2026-12-20

### Added

- First auto-update-enabled fork build (Linux `.deb`) served from `sardari-dev/ZCode` releases.

## [4.2.3-fa1] — 2026-12-20

### Added

- Linux installer staging scripts, manual upstream-update helper, and fork-specific documentation.

## [4.2.2-fa1] — 2026-12-19

### Added

- First Persian/RTL fork build: automatic RTL direction for chat, markdown, tables, code comments, chat input, reasoning, sidebar/header titles; bundled Vazirmatn font; LTR code blocks with RTL-isolated Persian comments.
