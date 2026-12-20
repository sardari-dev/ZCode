#!/usr/bin/env node
// Generate an electron-updater YAML manifest for a release asset.
// Usage: node scripts/fa/write-manifest.mjs <out.yml> <version> <asset-path> <absolute-asset-url>
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const [outPath, version, assetPath, assetUrl] = process.argv.slice(2);
if (!outPath || !version || !assetPath || !assetUrl) {
  console.error(
    "Usage: node scripts/fa/write-manifest.mjs <out.yml> <version> <asset-path> <absolute-asset-url>",
  );
  process.exit(1);
}

const bytes = readFileSync(assetPath);
const sha512 = createHash("sha512").update(bytes).digest("base64");
const size = bytes.length;
const yaml = [
  `version: ${version}`,
  "files:",
  `  - url: ${assetUrl}`,
  `    sha512: ${sha512}`,
  `    size: ${size}`,
  `path: ${assetUrl}`,
  `sha512: ${sha512}`,
  `size: ${size}`,
  `releaseDate: '${new Date().toISOString()}'`,
  "",
].join("\n");

writeFileSync(outPath, yaml);
console.log(`Wrote ${outPath} for ${version} (${size} bytes)`);
