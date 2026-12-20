#!/usr/bin/env node
// Rewrite electron-builder's latest-linux.yml so the update file URL is absolute.
// The app's ManifestUpdateProvider resolves relative URLs against the manifest
// origin root, which breaks GitHub Releases' /releases/download/... paths.
import { readFileSync, writeFileSync } from "node:fs";

const [manifestPath, assetUrl] = process.argv.slice(2);
if (!manifestPath || !assetUrl) {
  console.error("Usage: node scripts/fa/rewrite-manifest.mjs <latest-linux.yml> <absolute-asset-url>");
  process.exit(1);
}

let text = readFileSync(manifestPath, "utf8");
text = text.replace(/^(\s*(?:-\s*)?url:\s*).*$/gm, (_line, prefix) => `${prefix}${assetUrl}`);
text = text.replace(/^(\s*path:\s*).*$/gm, (_line, prefix) => `${prefix}${assetUrl}`);
writeFileSync(manifestPath, text);
console.log(`Rewrote ${manifestPath} -> ${assetUrl}`);
