#!/usr/bin/env node
// Generate release notes for a fork build. Usage: node scripts/fa/release-notes.mjs <version> <tag>
import { execFileSync } from "node:child_process";

const version = process.argv[2];
const tag = process.argv[3] ?? `v${version}`;
if (!version) {
  console.error("Usage: release-notes.mjs <version> <tag>");
  process.exit(1);
}

function git(args) {
  try {
    return execFileSync("git", args, { encoding: "utf-8" }).trim();
  } catch {
    return "";
  }
}

const previousTag = git(["tag", "--list", "v*-fa*", "--sort=-v:refname"])
  .split(/\r?\n/)
  .find((candidate) => candidate && candidate !== tag);

let commitSubjects = [];
if (previousTag) {
  commitSubjects = git(["log", "--no-merges", "--pretty=format:%s", `${previousTag}..HEAD`])
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
if (commitSubjects.length === 0) {
  commitSubjects = git(["log", "--no-merges", "-30", "--pretty=format:%s"])
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
// Drop bot release-bump commits and keep the list readable.
commitSubjects = [...new Set(commitSubjects)]
  .filter((subject) => !/^chore\(fa\): release /i.test(subject))
  .slice(0, 15);

const deb = `ZCode-${version}-linux-amd64.deb`;
const exe = `ZCode-${version}-win-x64.exe`;
const repo = process.env.GITHUB_REPOSITORY || "sardari-dev/ZCode";

const lines = [
  `## ZCode ${version} — Persian RTL`,
  "",
  "Auto-built from upstream [zai-org/ZCode](https://github.com/zai-org/ZCode) plus the Persian/RTL customizations on `fa-rtl`.",
  "",
  "### Highlights",
  "- Smart Persian/English bidi rendering for chat, tables, and reasoning; English stays LTR.",
  "- LTR code blocks with isolated RTL spans for Persian comments.",
  "- Fork-owned update feed: Linux and Windows builds update inside the app without losing customizations.",
  "- Chat management: direct delete, bulk archive/delete/move-to-group, export to Markdown/JSON/PDF, full backup & restore.",
  "- Persian reading options: Jalali calendar, Persian digits, Vazirmatn/system font, extra themes, and Persian command-palette keywords.",
  "- Global search normalizes Arabic/Persian ی/ک variants, ZWNJ, and Persian digits.",
  "",
  "### Changes in this build",
];
if (commitSubjects.length > 0) {
  for (const subject of commitSubjects) lines.push(`- ${subject}`);
} else {
  lines.push("- Upstream sync and maintenance.");
}
lines.push(
  "",
  "### Downloads",
  `- **Linux (Ubuntu/Debian x64):** [\`${deb}\`](https://github.com/${repo}/releases/download/${tag}/${deb}) — install with \`sudo apt install ./${deb}\``,
  `- **Windows (x64):** [\`${exe}\`](https://github.com/${repo}/releases/download/${tag}/${exe}) — run the NSIS installer`,
  "- SHA-256 checksums are attached as `.sha256` files; updater manifests are `latest-linux.yml` and `latest.yml`.",
  "",
  "### Updating",
  "Installs from `4.2.4-fa1` onward see the green update button in the top bar and update in place from this release feed. Existing chats and settings are kept.",
  "",
  previousTag ? `Previous fork release: \`${previousTag}\`` : "",
  "",
  "See [CHANGELOG.md](https://github.com/" + repo + "/blob/fa-rtl/CHANGELOG.md) for the full history.",
);
process.stdout.write(lines.filter((line, index, all) => !(line === "" && all[index - 1] === "" && index > 0)).join("\n") + "\n");
