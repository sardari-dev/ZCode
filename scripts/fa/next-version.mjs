#!/usr/bin/env node
// Compute the next fork version for CI: max(upstream base, last released core) + 1 patch.
// Usage:
//   node scripts/fa/next-version.mjs          -> prints e.g. 4.2.4-fa1
//   node scripts/fa/next-version.mjs --write  -> also writes scripts/fa/version-core.txt
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "../..");
const packageJson = JSON.parse(readFileSync(resolve(repoRoot, "package.json"), "utf8"));
const baseCore = String(packageJson.version ?? "0.0.0")
  .split("-")[0]
  .split("+")[0];
const coreFile = resolve(import.meta.dirname, "version-core.txt");
const lastCore = existsSync(coreFile) ? readFileSync(coreFile, "utf8").trim() : baseCore;

function parseCore(value) {
  const [major = 0, minor = 0, patch = 0] = value
    .split(".")
    .map((part) => Number.parseInt(part, 10) || 0);
  return [major, minor, patch];
}

function compareCore(left, right) {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return 0;
}

const base = parseCore(baseCore);
const last = parseCore(lastCore);
const current = compareCore(base, last) > 0 ? base : last;
const nextCore = `${current[0]}.${current[1]}.${current[2] + 1}`;

if (process.argv.includes("--write")) {
  writeFileSync(coreFile, `${nextCore}\n`);
}
process.stdout.write(`${nextCore}-fa1\n`);
