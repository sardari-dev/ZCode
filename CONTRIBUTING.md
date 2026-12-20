# Contributing to ZCode Persian (RTL fork)

Thanks for helping improve the Persian/RTL edition of ZCode! This fork keeps the upstream core intact and layers Persian-first UX, bidi rendering, cross-platform releases, and chat/data management on top.

- [Persian README](README.fa.md) · [English README](README.md) · [Changelog](CHANGELOG.md)

## Ways to contribute

- Report bugs with the [bug report template](https://github.com/sardari-dev/ZCode/issues/new?template=bug_report.yml).
- Suggest improvements with the [feature request template](https://github.com/sardari-dev/ZCode/issues/new?template=feature_request.yml).
- Improve bidi edge cases, translations, tests, documentation, or Windows/Linux packaging.
- Star the repository so more Persian developers can find it.

> **Privacy first:** never paste private chats, API keys, tokens, credentials, or personal file paths into issues, pull requests, screenshots, or demo assets. Redact or recreate examples. Use the sanitized demo screens in `docs/fa/screenshots/` as a reference.

## Development setup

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

Fork contributors should branch from `fa-rtl`, keep changes focused, and open a pull request against `fa-rtl` (not `main`).

## Checks before opening a PR

```bash
pnpm test:fa      # bidi heuristic, Persian code-comment isolation, search normalization
pnpm typecheck    # TypeScript project references across the workspace
```

Additional useful checks:

```bash
pnpm lint
bash scripts/fa/build-linux.sh   # Linux .deb (stages artifacts on ~/Desktop when run locally)
```

For Windows packaging from PowerShell:

```powershell
$env:ZCODE_ENV = "production"
$env:ZCODE_AUTO_UPDATE = "1"
$env:ZCODE_WINDOWS_CMAKE_GENERATOR = "Visual Studio 18 2026" # or "Visual Studio 17 2022" depending on your Visual Studio
pnpm bundle:desktop -- --os win --arch x64
```

## RTL and Persian UX guidelines

The UI ships in English, so Persian content is rendered inside an LTR document. Please follow these rules when touching chat or markdown rendering:

- **Use the shared direction heuristic** in `packages/ui/src/lib/bidi.ts` (`detectTextDirection`, `getTextDirectionProps`). Do not rely on the browser's first-strong `dir="auto"` alone: Persian technical answers often start with an English identifier or filename and still need RTL.
- **Mixed lines:** a line with at least two Persian words and a meaningful Persian letter/word share is RTL, even when it starts with English (`Node 24.14.0 و pnpm 10.33.2 نصب شد`). Pure English lines must stay LTR. When you change the heuristic, add positive and negative cases to `scripts/fa/tests/fa-core.test.ts`.
- **Code stays LTR.** Persian comments inside code are split into a comment marker plus an isolated RTL span by `splitPersianCodeComment` in `packages/ui/src/lib/codeCommentBidi.ts`. Do not move bidi styling into the code tokenizer; keep the Shadow DOM patch in `code-viewer.tsx` thin.
- **Tables** pick direction from the header row with `persianBias`, and each cell handles its own content direction. Keep table scroll/alignment logical (`text-start`, `ms-*`, `me-*`, `ps-*`, `pe-*`) instead of `left`/`right`/`ml-*`/`mr-*`.
- **Inputs and titles** use `dir="auto"` plus `text-start`; placeholders should use logical `start-0`.
- **Fonts:** Vazirmatn is loaded via unicode-range (`bidi.css`) and only covers Persian/Arabic glyphs. The `System font` preference removes Vazirmatn through `html[data-zcode-fa-font="system"]`; test both options when changing font stacks.
- **Date/number preferences:** read preferences through `packages/ui/src/lib/faPreferences.ts` and use `localizeDigits`, `formatJalaliDate`, or a component subscribed to `useFaPreferences()` so UI updates immediately when the setting changes. Do not cache formatted dates without including calendar/digit preferences in the cache key.

## Search normalization

Global search and local filters normalize both the query and the content: Arabic `ي`/`ك`/`ة` map to Persian forms, Persian/Arabic digits map to ASCII, diacritics and tatweel are stripped, and ZWNJ/space differences are ignored. The UI helper is `packages/ui/src/lib/searchNormalize.ts`; the task index SQL applies the same mapping in `packages/services/src/session/taskIndexRepo.ts`. If you add a new search entry point, use `matchesAllSearchTokens`/`matchesNormalizedSearch` instead of raw `toLocaleLowerCase().includes()`.

## Commit and PR conventions

- Commit subjects use conventional prefixes, e.g. `feat(fa): ...`, `fix(fa): ...`, `docs(fa): ...`, `ci(fa): ...`, `test(fa): ...`.
- Keep pull requests focused and describe the user-visible change in the PR template.
- Include screenshots only for UI changes, and use sanitized/demo content.
- Add `[skip ci]` to docs-only commits when a new release build is not needed.
- Do not commit `packages/desktop/dist/`, generated installers, private chats, credentials, or `setting.json` backups.
- Changes must remain compatible with the upstream layout so the hourly rebase workflow (`fa-auto-update.yml`) stays conflict-free.

## Upstream sync and releases

The `.github/workflows/fa-auto-update.yml` workflow checks `zai-org/ZCode` every hour. When upstream moves, it rebases `fa-rtl`, builds Linux and Windows packages, publishes a rolling GitHub Release with auto-update manifests, and advances `scripts/fa/version-core.txt`. Manual pushes to `fa-rtl` also trigger a build and release. If a rebase conflicts, the workflow stops before publishing; resolve the conflict locally and push again.

## License

By contributing, you agree that your contributions are licensed under the Apache-2.0 License in [LICENSE](LICENSE). Keep [NOTICE.md](NOTICE.md) and third-party notices intact.
