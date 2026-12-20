#!/usr/bin/env bash
# Install the latest ZCode Persian/RTL .deb placed next to this script.
#
# Usage:
#   bash ~/Desktop/install-zcode-fa.sh
#   bash ~/Desktop/install-zcode-fa.sh --kill   # close a running ZCode first
#   bash ~/Desktop/install-zcode-fa.sh /path/to/ZCode-*.deb
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
KILL_RUNNING=0
if [ "${1:-}" = "--kill" ]; then
  KILL_RUNNING=1
  shift
fi

DEB="${1:-$(ls -1t "$SCRIPT_DIR"/ZCode-*-linux-*.deb 2>/dev/null | head -n1 || true)}"
if [ -z "${DEB:-}" ] || [ ! -f "$DEB" ]; then
  echo "هیچ فایل .deb در کنار این اسکریپت پیدا نشد." >&2
  echo "No ZCode-*-linux-*.deb found next to $0" >&2
  exit 1
fi

if pgrep -f '/opt/ZCode/zcode' >/dev/null 2>&1; then
  if [ "$KILL_RUNNING" = "1" ]; then
    echo "==> Closing running ZCode..."
    pkill -f '/opt/ZCode/zcode' 2>/dev/null || true
    sleep 2
  else
    echo "ZCode is currently running." >&2
    echo "لطفاً ابتدا ZCode را کامل ببندید و دوباره این اسکریپت را در ترمینال اجرا کنید." >&2
    echo "یا از این دستور استفاده کنید: bash \"$0\" --kill" >&2
    exit 1
  fi
fi

echo "==> Installing $(basename "$DEB") ..."
if [ -t 0 ]; then
  sudo apt-get install -y "$DEB"
else
  # Non-interactive terminal: try pkexec (graphical password prompt).
  pkexec apt-get install -y "$DEB"
fi

echo "==> Installed version: $(dpkg-query -W -f='${Version}' zcode 2>/dev/null || echo unknown)"
echo "==> Done. Launch ZCode from the app menu or run: /opt/ZCode/zcode"
