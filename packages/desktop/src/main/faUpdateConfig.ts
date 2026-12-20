/**
 * Update feed for the Persian/RTL fork.
 *
 * The official ZCode feed only ships the official package (without the RTL/bidi
 * changes), so installing an official update would silently remove this fork's
 * customizations. Packaged builds of this fork therefore read the manifest
 * published by the fork's GitHub Actions workflow instead.
 */
const RELEASE_LATEST_BASE = "https://github.com/sardari-dev/ZCode/releases/latest/download";

export const FA_UPDATE_MANIFEST_URL =
  process.platform === "win32"
    ? `${RELEASE_LATEST_BASE}/latest.yml`
    : `${RELEASE_LATEST_BASE}/latest-linux.yml`;

/**
 * Fork Windows builds are unsigned (no Authenticode certificate). The upstream
 * Windows installer check rejects any unsigned update, so the fork skips that
 * check; electron-updater still verifies the SHA-512 checksum from the manifest
 * downloaded over HTTPS from this fork's GitHub Releases.
 */
export const FA_SKIP_WINDOWS_SIGNATURE_VERIFICATION = true;
