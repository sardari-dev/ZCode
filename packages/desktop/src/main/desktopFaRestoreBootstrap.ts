import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { getZCodeDataRootDir } from "@zcode/services/node";

/** Staging directory lives outside ~/.zcode so it survives the replacement copy. */
export const FA_RESTORE_STAGING_DIR_NAME = ".zcode-fa-restore-staging";
export const FA_RESTORE_READY_MARKER = ".ready";

export function resolveFaRestoreStagingDir(homePath: string = homedir()): string {
  return join(homePath, FA_RESTORE_STAGING_DIR_NAME);
}

function removeStaleSqliteSidecars(targetRoot: string, stagingRoot: string, relativeDir = ""): void {
  const directory = join(targetRoot, relativeDir);
  let entries: string[];
  try {
    entries = readdirSync(directory);
  } catch {
    return;
  }
  for (const entry of entries) {
    const relativePath = relativeDir ? `${relativeDir}/${entry}` : entry;
    const absolutePath = join(directory, entry);
    let info;
    try {
      info = lstatSync(absolutePath);
    } catch {
      continue;
    }
    if (info.isDirectory()) {
      removeStaleSqliteSidecars(targetRoot, stagingRoot, relativePath);
      continue;
    }
    if (!info.isFile()) continue;
    if (
      (entry.endsWith(".sqlite-wal") ||
        entry.endsWith(".sqlite-shm") ||
        entry.endsWith(".sqlite-journal")) &&
      !existsSync(join(stagingRoot, relativePath))
    ) {
      rmSync(absolutePath, { force: true });
    }
  }
}

function copyRestoreTree(stagingRoot: string, targetRoot: string, relativeDir = ""): number {
  const directory = join(stagingRoot, relativeDir);
  let copied = 0;
  for (const entry of readdirSync(directory)) {
    if (!relativeDir && entry === FA_RESTORE_READY_MARKER) continue;
    const sourcePath = join(directory, entry);
    const relativePath = relativeDir ? `${relativeDir}/${entry}` : entry;
    const destinationPath = join(targetRoot, relativePath);
    let info;
    try {
      info = lstatSync(sourcePath);
    } catch {
      continue;
    }
    if (info.isDirectory()) {
      if (existsSync(destinationPath)) {
        try {
          if (!lstatSync(destinationPath).isDirectory()) rmSync(destinationPath, { force: true });
        } catch {
          // Let mkdirSync surface any remaining error.
        }
      }
      mkdirSync(destinationPath, { recursive: true });
      copied += copyRestoreTree(stagingRoot, targetRoot, relativePath);
    } else if (info.isFile()) {
      try {
        if (existsSync(destinationPath) && lstatSync(destinationPath).isDirectory()) {
          rmSync(destinationPath, { recursive: true, force: true });
        }
      } catch {
        // Ignore and overwrite below.
      }
      cpSync(sourcePath, destinationPath, { force: true });
      copied += 1;
    }
  }
  return copied;
}

/**
 * Runs before the desktop host/data services start. If a backup was staged by the
 * previous session, copy it over the data root, clean stale SQLite sidecars, then
 * remove the staging directory. Returns true when a restore was applied.
 */
export function applyPendingFaDataRestore(
  log: (message: string) => void = () => {},
): boolean {
  const stagingRoot = resolveFaRestoreStagingDir();
  const marker = join(stagingRoot, FA_RESTORE_READY_MARKER);
  if (!existsSync(marker)) return false;

  try {
    const targetRoot = getZCodeDataRootDir();
    mkdirSync(targetRoot, { recursive: true });
    removeStaleSqliteSidecars(targetRoot, stagingRoot);
    const copied = copyRestoreTree(stagingRoot, targetRoot);
    rmSync(stagingRoot, { recursive: true, force: true });
    log(`[fa-restore] restored ${copied} file(s) into ${targetRoot}`);
    return true;
  } catch (error) {
    // Prevent a broken archive from retrying on every launch.
    try {
      renameSync(marker, join(stagingRoot, ".failed"));
    } catch {
      // ignore
    }
    log(
      `[fa-restore] apply failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return false;
  }
}

/** Test/helper: write marker so the next startup applies the staged tree. */
export function markFaRestoreReady(stagingRoot: string, metadata: Record<string, unknown>): void {
  mkdirSync(stagingRoot, { recursive: true });
  writeFileSync(
    join(stagingRoot, FA_RESTORE_READY_MARKER),
    JSON.stringify({ stagedAt: Date.now(), ...metadata }),
    "utf-8",
  );
}
