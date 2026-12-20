import { createWriteStream, existsSync } from "node:fs";
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { ZipFile } from "yazl";
import { open as openZip, type Entry, type ZipFile as YauzlZipFile } from "yauzl";
import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { PlatformChannels, type DataBackupResult, type DataRestoreResult } from "@zcode/shared";
import { getZCodeDataRootDir } from "@zcode/services/node";
import {
  markFaRestoreReady,
  resolveFaRestoreStagingDir,
} from "./desktopFaRestoreBootstrap.js";

const BACKUP_FORMAT = "zcode-fa-backup";
const BACKUP_FORMAT_VERSION = 1;
const MAX_RESTORE_ENTRIES = 40_000;
const MAX_RESTORE_BYTES = 4 * 1024 * 1024 * 1024;
const MAX_RESTORE_ENTRY_BYTES = 1024 * 1024 * 1024;

interface BackupFileEntry {
  absolutePath: string;
  archivePath: string;
}

/**
 * Portable data roots included in a backup. Caches, logs, crash dumps, runtime
 * binaries and downloaded plugins are intentionally excluded so the archive stays
 * small and can move between Linux and Windows.
 */
const BACKUP_ROOTS: Array<{
  relativePath: string;
  directory?: boolean;
  file?: boolean;
  skipTopLevel?: string[];
}> = [
  {
    relativePath: "v2",
    directory: true,
    skipTopLevel: ["logs", "crash", "runtime"],
  },
  { relativePath: "cli/db", directory: true },
  { relativePath: "cli/memories", directory: true },
  { relativePath: "cli/config.json", file: true },
  { relativePath: "workspace/default", directory: true },
  { relativePath: "AGENTS.md", file: true },
];

export function isSkippedBackupFile(relativePath: string): boolean {
  const baseName = relativePath.split("/").at(-1) ?? relativePath;
  return (
    /^Singleton[A-Za-z]*$/u.test(baseName) ||
    baseName.endsWith(".lock") ||
    baseName.endsWith(".sqlite-shm") ||
    baseName.endsWith(".sqlite-journal") ||
    baseName === "LOCK"
  );
}

async function collectDirectoryFiles(
  absoluteDirectory: string,
  directoryRelativeToRoot: string,
  archivePrefix: string,
  skipTopLevel: string[] | undefined,
  output: BackupFileEntry[],
): Promise<void> {
  let entries: string[];
  try {
    entries = await readdir(absoluteDirectory);
  } catch {
    return;
  }
  entries.sort();
  for (const entry of entries) {
    if (!directoryRelativeToRoot && skipTopLevel?.includes(entry)) continue;
    const absolutePath = join(absoluteDirectory, entry);
    const relativeToRoot = directoryRelativeToRoot
      ? `${directoryRelativeToRoot}/${entry}`
      : entry;
    let info;
    try {
      info = await lstat(absolutePath);
    } catch {
      continue;
    }
    if (info.isSymbolicLink()) continue;
    if (info.isDirectory()) {
      await collectDirectoryFiles(absolutePath, relativeToRoot, archivePrefix, undefined, output);
      continue;
    }
    if (!info.isFile()) continue;
    if (isSkippedBackupFile(relativeToRoot)) continue;
    output.push({ absolutePath, archivePath: `${archivePrefix}/${relativeToRoot}` });
  }
}

export async function collectBackupFiles(dataRoot: string): Promise<BackupFileEntry[]> {
  const files: BackupFileEntry[] = [];
  for (const root of BACKUP_ROOTS) {
    const absolutePath = join(dataRoot, ...root.relativePath.split("/"));
    let info;
    try {
      info = await lstat(absolutePath);
    } catch {
      continue;
    }
    if (info.isSymbolicLink()) continue;
    if (root.directory && info.isDirectory()) {
      await collectDirectoryFiles(
        absolutePath,
        "",
        `zcode/${root.relativePath}`,
        root.skipTopLevel,
        files,
      );
    } else if (root.file && info.isFile()) {
      if (isSkippedBackupFile(root.relativePath)) continue;
      files.push({ absolutePath, archivePath: `zcode/${root.relativePath}` });
    }
  }
  return files;
}

async function createDataBackup(senderWindow: BrowserWindow | null): Promise<DataBackupResult> {
  const dataRoot = getZCodeDataRootDir();
  const stamp = new Date().toISOString().replace(/[:T]/gu, "-").slice(0, 16);
  const suggestedName = `ZCode-backup-${stamp}.zip`;
  const dialogOptions = {
    defaultPath: join(app.getPath("downloads"), suggestedName),
    filters: [{ name: "ZCode Backup", extensions: ["zip"] }],
  };
  const selection = senderWindow
    ? await dialog.showSaveDialog(senderWindow, dialogOptions)
    : await dialog.showSaveDialog(dialogOptions);
  if (selection.canceled || !selection.filePath) {
    return { success: false, canceled: true };
  }

  const destinationPath = selection.filePath.toLowerCase().endsWith(".zip")
    ? selection.filePath
    : `${selection.filePath}.zip`;

  try {
    const files = await collectBackupFiles(dataRoot);
    if (files.length === 0) {
      return { success: false, error: "no_data" };
    }
    const format = BACKUP_FORMAT;
    const version = BACKUP_FORMAT_VERSION;
    const manifest = {
      format,
      version,
      createdAt: new Date().toISOString(),
      sourcePlatform: process.platform,
      appVersion: app.getVersion(),
      fileCount: files.length,
      includes: BACKUP_ROOTS.map((root) => root.relativePath),
    };
    const zip = new ZipFile();
    zip.addBuffer(Buffer.from(JSON.stringify(manifest, null, 2), "utf-8"), "manifest.json");
    for (const file of files) {
      zip.addFile(file.absolutePath, file.archivePath);
    }
    const output = createWriteStream(destinationPath);
    const writePromise = pipeline(zip.outputStream, output);
    zip.end();
    await writePromise;
    const info = await stat(destinationPath);
    return {
      success: true,
      path: destinationPath,
      sizeBytes: info.size,
      fileCount: files.length,
    };
  } catch (error) {
    await rm(destinationPath, { force: true }).catch(() => undefined);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function safeZipRelativePath(fileName: string): string | null {
  const normalized = fileName.replace(/\\/gu, "/");
  if (!normalized || normalized.startsWith("/") || /^[a-zA-Z]:/u.test(normalized)) return null;
  const parts = normalized.split("/").filter(Boolean);
  if (parts.some((part) => part === ".." || part === ".")) return null;
  return parts.join("/");
}

function isZipSymlink(entry: Entry): boolean {
  const unixMode = (entry.externalFileAttributes >>> 16) & 0xffff;
  return (unixMode & 0o170000) === 0o120000;
}

function openZipFile(archivePath: string): Promise<YauzlZipFile> {
  return new Promise((resolvePromise, rejectPromise) => {
    openZip(
      archivePath,
      { autoClose: false, lazyEntries: true, strictFileNames: true, validateEntrySizes: true },
      (error, zip) => (error ? rejectPromise(error) : resolvePromise(zip)),
    );
  });
}

function openZipEntry(zip: YauzlZipFile, entry: Entry): Promise<NodeJS.ReadableStream> {
  return new Promise((resolvePromise, rejectPromise) => {
    zip.openReadStream(entry, (error, stream) =>
      error ? rejectPromise(error) : resolvePromise(stream),
    );
  });
}

async function extractZipSafely(archivePath: string, destination: string): Promise<void> {
  const zip = await openZipFile(archivePath);
  const seen = new Set<string>();
  let totalBytes = 0;
  try {
    await new Promise<void>((resolvePromise, rejectPromise) => {
      let settled = false;
      const fail = (error: unknown) => {
        if (settled) return;
        settled = true;
        rejectPromise(error);
      };
      zip.once("error", fail);
      zip.once("end", () => {
        if (settled) return;
        settled = true;
        resolvePromise();
      });
      zip.on("entry", (entry: Entry) => {
        void (async () => {
          if (seen.size >= MAX_RESTORE_ENTRIES) throw new Error("backup_too_many_files");
          if (isZipSymlink(entry)) throw new Error("backup_contains_symlink");
          const safePath = safeZipRelativePath(entry.fileName);
          if (!safePath) throw new Error("invalid_backup_entry");
          const relativePath = safePath.replace(/\/$/u, "");
          if (!relativePath) throw new Error("invalid_backup_entry");
          if (seen.has(relativePath)) throw new Error("duplicate_backup_entry");
          seen.add(relativePath);
          if (entry.uncompressedSize > MAX_RESTORE_ENTRY_BYTES) throw new Error("backup_too_large");
          totalBytes += entry.uncompressedSize;
          if (totalBytes > MAX_RESTORE_BYTES) throw new Error("backup_too_large");
          const outputPath = join(destination, ...relativePath.split("/"));
          if (entry.fileName.endsWith("/")) {
            await mkdir(outputPath, { recursive: true });
          } else {
            await mkdir(dirname(outputPath), { recursive: true });
            const input = await openZipEntry(zip, entry);
            await pipeline(input, createWriteStream(outputPath));
          }
          zip.readEntry();
        })().catch(fail);
      });
      zip.readEntry();
    });
  } finally {
    zip.close();
  }
}

async function restoreDataBackup(senderWindow: BrowserWindow | null): Promise<DataRestoreResult> {
  const dialogOptions = {
    properties: ["openFile" as const],
    filters: [{ name: "ZCode Backup", extensions: ["zip"] }],
  };
  const selection = senderWindow
    ? await dialog.showOpenDialog(senderWindow, dialogOptions)
    : await dialog.showOpenDialog(dialogOptions);
  if (selection.canceled || selection.filePaths.length === 0) {
    return { success: false, canceled: true };
  }
  const archivePath = selection.filePaths[0]!;
  let temporaryDirectory: string | null = null;
  const stagingRoot = resolveFaRestoreStagingDir();
  try {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "zcode-fa-restore-"));
    await extractZipSafely(archivePath, temporaryDirectory);
    const manifestPath = join(temporaryDirectory, "manifest.json");
    if (!existsSync(manifestPath)) return { success: false, error: "invalid_backup" };
    const manifest = JSON.parse(await readFile(manifestPath, "utf-8")) as {
      format?: unknown;
      version?: unknown;
      sourcePlatform?: unknown;
    };
    if (
      manifest.format !== BACKUP_FORMAT ||
      manifest.version !== BACKUP_FORMAT_VERSION
    ) {
      return { success: false, error: "invalid_backup" };
    }
    const sourceRoot = join(temporaryDirectory, "zcode");
    if (!existsSync(sourceRoot)) return { success: false, error: "invalid_backup" };

    // Stage under the user's home so the next launch can apply it before any DB opens.
    await rm(stagingRoot, { recursive: true, force: true });
    await mkdir(stagingRoot, { recursive: true });
    await cp(sourceRoot, stagingRoot, { recursive: true });
    await markFaRestoreReady(stagingRoot, {
      sourcePlatform: typeof manifest.sourcePlatform === "string" ? manifest.sourcePlatform : "unknown",
      archiveName: basename(archivePath),
    });

    // Give the renderer time to show its toast before relaunching.
    const timer = setTimeout(() => {
      app.relaunch();
      app.exit(0);
    }, 1500);
    timer.unref?.();
    return { success: true, restarting: true };
  } catch (error) {
    await rm(stagingRoot, { recursive: true, force: true }).catch(() => undefined);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    if (temporaryDirectory) {
      await rm(temporaryDirectory, { recursive: true, force: true }).catch(() => undefined);
    }
  }
}

export function registerDesktopDataBackupIpcHandler(): void {
  ipcMain.handle(PlatformChannels.CreateDataBackup, (event) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    return createDataBackup(senderWindow);
  });
  ipcMain.handle(PlatformChannels.RestoreDataBackup, (event) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    return restoreDataBackup(senderWindow);
  });
}

/** Exposed for tests. */
export const FA_BACKUP_TEST_HELPERS = {
  safeZipRelativePath,
  isSkippedBackupFile,
};
