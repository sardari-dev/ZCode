/**
 * Update feed for the Persian/RTL fork.
 *
 * The official ZCode feed only ships the official package (without the RTL/bidi
 * changes), so installing an official update would silently remove this fork's
 * customizations. Packaged builds of this fork therefore read the manifest
 * published by the fork's GitHub Actions workflow instead.
 */
export const FA_UPDATE_MANIFEST_URL =
  "https://github.com/sardari-dev/ZCode/releases/latest/download/latest-linux.yml";
