#!/usr/bin/env bash
# Build the Persian/RTL ZCode Linux x64 .deb and stage it on the Desktop.
# Usage: bash scripts/fa/build-linux.sh
set -euo pipefail

REPO_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
DESKTOP_DIR="${ZCODE_FA_DESKTOP_DIR:-$HOME/Desktop}"
export PATH="$HOME/.local/bin:$PATH"
cd "$REPO_DIR"

if ! command -v node >/dev/null 2>&1 || ! command -v pnpm >/dev/null 2>&1; then
  echo "Node 24 and pnpm 10 are required. Expected them in \$HOME/.local/bin." >&2
  exit 1
fi

BASE_VERSION="$(node -p "require('./package.json').version")"
INSTALLED_VERSION="$(dpkg-query -W -f='${Version}' zcode 2>/dev/null || true)"

# The upstream package version may already be installed (or be newer than the
# checkout), so produce a Debian version that is guaranteed to upgrade cleanly.
compute_version() {
  local base="$1" installed="$2"
  local core="${base%%-*}"
  local core_no_build="${core%%+*}"
  local major minor patch_num
  IFS=. read -r major minor patch_num <<< "$core_no_build"
  patch_num="${patch_num%%[!0-9]*}"
  patch_num="${patch_num:-0}"
  local candidate="${major}.${minor}.${patch_num}-fa1"
  # electron-builder turns the semver prerelease `-fa1` into Debian `~fa1`, which
  # sorts BEFORE the plain version. Compare using the Debian spelling so the
  # generated package always upgrades the installed one.
  local candidate_deb="${major}.${minor}.${patch_num}~fa1"
  if [ -n "$installed" ] && ! dpkg --compare-versions "$candidate_deb" gt "$installed" 2>/dev/null; then
    # Start from whichever core is newer: upstream base or the installed package.
    local installed_core="${installed%%-*}"
    installed_core="${installed_core%%+*}"
    installed_core="${installed_core%%~*}"
    local inst_major inst_minor inst_patch
    if IFS=. read -r inst_major inst_minor inst_patch <<< "$installed_core"; then
      inst_patch="${inst_patch%%[!0-9]*}"
      if [ -n "$inst_major" ] && [ -n "$inst_minor" ] && [ -n "$inst_patch" ] && \
         dpkg --compare-versions "$installed_core" ge "$core_no_build" 2>/dev/null; then
        major="$inst_major"
        minor="$inst_minor"
        patch_num="$inst_patch"
      fi
    fi
    patch_num=$((patch_num + 1))
    candidate="${major}.${minor}.${patch_num}-fa1"
    while ! dpkg --compare-versions "${major}.${minor}.${patch_num}~fa1" gt "$installed" 2>/dev/null; do
      patch_num=$((patch_num + 1))
      candidate="${major}.${minor}.${patch_num}-fa1"
    done
  fi
  printf '%s' "$candidate"
}

if [ -n "${ZCODE_FA_VERSION:-}" ]; then
  VERSION="$ZCODE_FA_VERSION"
else
  VERSION="$(compute_version "$BASE_VERSION" "$INSTALLED_VERSION")"
fi
echo "==> Building ZCode $VERSION (upstream base $BASE_VERSION, installed ${INSTALLED_VERSION:-none})"

export ZCODE_FA_VERSION="$VERSION"
# Fork builds enable the in-app updater, pointed at this fork's GitHub Releases feed
# (see packages/desktop/src/main/faUpdateConfig.ts).
export ZCODE_AUTO_UPDATE="${ZCODE_AUTO_UPDATE:-1}"
# Build the production identity (ZCode, production endpoints) rather than the
# Preview/test identity that ZCODE_ENV=test would produce.
export ZCODE_ENV="${ZCODE_ENV:-production}"
export ZCODE_TARGET_OS=linux
export ZCODE_TARGET_ARCH=x64

pnpm bundle:desktop -- --os linux --arch x64

DEB="$(ls -1t packages/desktop/dist/ZCode-${VERSION}-linux-*.deb 2>/dev/null | head -n1 || true)"
if [ -z "$DEB" ] || [ ! -f "$DEB" ]; then
  DEB="$(ls -1t packages/desktop/dist/*.deb 2>/dev/null | head -n1 || true)"
fi
if [ -z "$DEB" ] || [ ! -f "$DEB" ]; then
  echo "Build finished but no .deb was found in packages/desktop/dist." >&2
  exit 1
fi

if [ "${ZCODE_FA_SKIP_DESKTOP:-0}" = "1" ]; then
  echo "==> Package ready: $DEB"
  exit 0
fi

mkdir -p "$DESKTOP_DIR"
cp -f "$DEB" "$DESKTOP_DIR/"
# Keep only the newest ZCode-FA package on the Desktop (electron-builder names the
# Linux x64 artifact with `amd64`, so match both spellings).
find "$DESKTOP_DIR" -maxdepth 1 -name 'ZCode-*-linux-*.deb' ! -name "$(basename "$DEB")" -delete
cp -f "$REPO_DIR/scripts/fa/install-desktop.sh" "$DESKTOP_DIR/install-zcode-fa.sh"
cp -f "$REPO_DIR/scripts/fa/update-upstream.sh" "$DESKTOP_DIR/update-zcode-fa.sh"
cp -f "$REPO_DIR/scripts/fa/README.md" "$DESKTOP_DIR/ZCODE-FA-README.md"
chmod +x "$DESKTOP_DIR/install-zcode-fa.sh" "$DESKTOP_DIR/update-zcode-fa.sh"

echo
echo "==> Package ready: $DESKTOP_DIR/$(basename "$DEB")"
echo "==> To install after closing ZCode: bash \"$DESKTOP_DIR/install-zcode-fa.sh\""
