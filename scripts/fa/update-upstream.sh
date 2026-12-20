#!/usr/bin/env bash
# Pull the latest upstream ZCode, rebase our Persian/RTL commits on top, rebuild
# the Linux .deb, and refresh the files on the Desktop.
#
# Usage:
#   bash ~/Desktop/update-zcode-fa.sh              # fetch + rebase + build
#   bash ~/Desktop/update-zcode-fa.sh --rebuild    # only rebuild current checkout
set -euo pipefail

REPO_DIR="${ZCODE_FA_REPO:-$HOME/projects/zcode-fa}"
DESKTOP_DIR="${ZCODE_FA_DESKTOP_DIR:-$HOME/Desktop}"
BRANCH="${ZCODE_FA_BRANCH:-fa-rtl}"
export PATH="$HOME/.local/bin:$PATH"

if [ ! -d "$REPO_DIR/.git" ]; then
  echo "Repository not found at $REPO_DIR" >&2
  echo "Set ZCODE_FA_REPO=/path/to/zcode-fa and retry." >&2
  exit 1
fi
cd "$REPO_DIR"

if [ "${1:-}" = "--rebuild" ]; then
  bash "$REPO_DIR/scripts/fa/build-linux.sh"
  exit 0
fi

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "You have uncommitted changes in $REPO_DIR." >&2
  echo "Commit or stash them first, then run the update again." >&2
  exit 1
fi

echo "==> Fetching upstream..."
git fetch upstream --tags --prune

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [ "$CURRENT_BRANCH" != "$BRANCH" ]; then
  echo "==> Switching from $CURRENT_BRANCH to $BRANCH"
  git checkout "$BRANCH"
fi

NEW_COMMITS="$(git log --oneline HEAD..upstream/main | wc -l | tr -d ' ')"
echo "==> Upstream commits not yet in $BRANCH: $NEW_COMMITS"

if [ "$NEW_COMMITS" != "0" ]; then
  echo "==> Rebasing $BRANCH onto upstream/main ..."
  if ! git rebase upstream/main; then
    echo
    echo "Rebase stopped because of conflicts." >&2
    echo "Resolve the conflicted files, then run:" >&2
    echo "  cd \"$REPO_DIR\" && git add <files> && git rebase --continue" >&2
    echo "and then:" >&2
    echo "  bash \"$REPO_DIR/scripts/fa/build-linux.sh\"" >&2
    exit 1
  fi
else
  echo "==> Already up to date with upstream/main."
fi

bash "$REPO_DIR/scripts/fa/build-linux.sh"

echo
echo "==> Update finished. Install the new package after closing ZCode:"
echo "    bash \"$DESKTOP_DIR/install-zcode-fa.sh\""
