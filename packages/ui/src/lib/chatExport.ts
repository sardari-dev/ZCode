import type {
  IPlatformService,
  ZCodePersistedMessage,
  ZCodeTaskSnapshot,
} from "@zcode/shared";
import {
  formatJalaliDate,
  getFaPreferences,
  localizeDigits,
} from "@/lib/faPreferences.js";

export type ChatExportFormat = "markdown" | "json" | "pdf";

export interface ChatExportTask {
  taskId: string;
  title?: string;
  workspacePath: string;
  workspaceIdentity?: string;
}

export interface ChatExportSnapshotService {
  getTaskSnapshot(params: {
    taskId: string;
    workspacePath: string;
    workspaceIdentity?: string;
    clientMode?: "desktop-continuous";
  }): Promise<ZCodeTaskSnapshot | null>;
}

const UNSAFE_FILE_NAME_CHARS = /[\\/:*?"<>|\p{Cc}]+/gu;

export function buildChatExportFileName(title: string | undefined, format: ChatExportFormat): string {
  const stem = (title ?? "")
    .replace(UNSAFE_FILE_NAME_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
  const extension = format === "markdown" ? "md" : format;
  return `${stem || "chat"}.${extension}`;
}

function formatExportTimestamp(timestamp: number, locale: string): string {
  const date = new Date(timestamp);
  if (!Number.isFinite(timestamp) || Number.isNaN(date.getTime())) return "";
  const prefs = getFaPreferences();
  if (prefs.calendar === "jalali") {
    return formatJalaliDate(date, {
      digits: prefs.digits,
      includeYear: true,
      includeTime: true,
      locale,
    });
  }
  return localizeDigits(
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date),
    prefs.digits,
  );
}

function messageRoleLabel(message: ZCodePersistedMessage): string {
  return message.role === "user" ? "User" : "Assistant";
}

function messageBody(message: ZCodePersistedMessage): string {
  const parts: string[] = [];
  if (message.content.trim()) parts.push(message.content.trim());
  if (message.thought?.trim()) {
    const quoted = message.thought
      .trim()
      .split(/\r?\n/)
      .map((line) => `> ${line}`)
      .join("\n");
    parts.push(`<details>\n<summary>Reasoning</summary>\n\n${quoted}\n\n</details>`);
  }
  return parts.join("\n\n");
}

export function buildChatMarkdown(
  task: ChatExportTask,
  snapshot: ZCodeTaskSnapshot,
  options: { locale?: string; exportedAt?: number } = {},
): string {
  const locale = options.locale ?? "en-US";
  const exportedAt = options.exportedAt ?? Date.now();
  const title = task.title?.trim() || snapshot.meta?.title?.trim() || "Chat";
  const lines: string[] = [`# ${title}`, ""];
  lines.push(`- Workspace: \`${task.workspacePath}\``);
  lines.push(`- Exported: ${formatExportTimestamp(exportedAt, locale)}`);
  if (snapshot.meta?.model) lines.push(`- Model: ${snapshot.meta.model}`);
  lines.push("", "---", "");

  for (const message of snapshot.messages) {
    const body = messageBody(message);
    const timestamp = formatExportTimestamp(message.timestamp, locale);
    lines.push(`## ${messageRoleLabel(message)}${timestamp ? ` · ${timestamp}` : ""}`, "");
    if (body) {
      lines.push(body, "");
    } else {
      lines.push("_(empty)_", "");
    }
    lines.push("---", "");
  }
  return lines.join("\n").trimEnd() + "\n";
}

export function buildChatJson(
  task: ChatExportTask,
  snapshot: ZCodeTaskSnapshot,
  options: { exportedAt?: number } = {},
): string {
  return JSON.stringify(
    {
      format: "zcode-chat-export",
      version: 1,
      exportedAt: options.exportedAt ?? Date.now(),
      task: {
        taskId: task.taskId,
        title: task.title ?? snapshot.meta?.title ?? "",
        workspacePath: task.workspacePath,
        ...(task.workspaceIdentity ? { workspaceIdentity: task.workspaceIdentity } : {}),
        model: snapshot.meta?.model ?? undefined,
      },
      messages: snapshot.messages.map((message) => ({
        id: message.id,
        role: message.role,
        timestamp: message.timestamp,
        content: message.content,
        ...(message.thought ? { thought: message.thought } : {}),
        ...(message.tools?.length ? { tools: message.tools } : {}),
        ...(message.attachments?.length ? { attachments: message.attachments } : {}),
      })),
    },
    null,
    2,
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Lightweight Markdown-ish rendering for PDF: paragraphs keep bidi auto-direction, code stays LTR. */
function renderMessageHtml(markdown: string): string {
  const fencePattern = /```[^\n]*\n([\s\S]*?)```/g;
  const chunks: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = fencePattern.exec(markdown)) !== null) {
    if (match.index > lastIndex) {
      chunks.push(
        `<div class="text" dir="auto">${escapeHtml(markdown.slice(lastIndex, match.index)).replace(/\n/g, "<br/>")}</div>`,
      );
    }
    chunks.push(
      `<pre class="code" dir="ltr"><code>${escapeHtml(match[1] ?? "")}</code></pre>`,
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < markdown.length) {
    chunks.push(
      `<div class="text" dir="auto">${escapeHtml(markdown.slice(lastIndex)).replace(/\n/g, "<br/>")}</div>`,
    );
  }
  return chunks.join("");
}

function buildChatPrintHtml(
  task: ChatExportTask,
  snapshot: ZCodeTaskSnapshot,
  options: { locale?: string; exportedAt?: number } = {},
): string {
  const locale = options.locale ?? "en-US";
  const exportedAt = options.exportedAt ?? Date.now();
  const title = task.title?.trim() || snapshot.meta?.title?.trim() || "Chat";
  const messagesHtml = snapshot.messages
    .map((message) => {
      const body = messageBody(message);
      const timestamp = formatExportTimestamp(message.timestamp, locale);
      return `<section class="message ${message.role}">
        <header><span class="role">${escapeHtml(messageRoleLabel(message))}</span>${
          timestamp ? `<span class="time">${escapeHtml(timestamp)}</span>` : ""
        }</header>
        ${body ? renderMessageHtml(body) : '<div class="text" dir="auto">(empty)</div>'}
      </section>`;
    })
    .join("\n");

  return `<article class="chat">
    <h1 dir="auto">${escapeHtml(title)}</h1>
    <p class="meta" dir="auto">${escapeHtml(task.workspacePath)} · ${escapeHtml(
      formatExportTimestamp(exportedAt, locale),
    )}</p>
    ${messagesHtml}
  </article>`;
}

const PRINT_HOST_ATTRIBUTE = "data-zcode-chat-print-host";
const PRINT_STYLE_ATTRIBUTE = "data-zcode-chat-print-style";
const PRINT_CSS = `
[${PRINT_HOST_ATTRIBUTE}] { font-family: "ZCode Persian", ui-sans-serif, system-ui, sans-serif; color: #1a1a1a; }
[${PRINT_HOST_ATTRIBUTE}] .chat { max-width: 820px; margin: 0 auto; direction: ltr; }
[${PRINT_HOST_ATTRIBUTE}] h1 { font-size: 22px; margin: 0 0 6px; unicode-bidi: plaintext; }
[${PRINT_HOST_ATTRIBUTE}] .meta { color: #666; font-size: 12px; margin: 0 0 20px; unicode-bidi: plaintext; }
[${PRINT_HOST_ATTRIBUTE}] .message { margin: 0 0 18px; padding: 10px 14px; border: 1px solid #e2e2e2; border-radius: 10px; break-inside: avoid-page; }
[${PRINT_HOST_ATTRIBUTE}] .message header { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 6px; font-size: 12px; color: #555; }
[${PRINT_HOST_ATTRIBUTE}] .role { font-weight: 600; }
[${PRINT_HOST_ATTRIBUTE}] .text { white-space: normal; line-height: 1.75; unicode-bidi: plaintext; }
[${PRINT_HOST_ATTRIBUTE}] .code { direction: ltr; text-align: left; unicode-bidi: isolate; background: #f5f5f5; border-radius: 6px; padding: 8px 10px; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
[${PRINT_HOST_ATTRIBUTE}] pre { margin: 8px 0; }
@media screen {
  [${PRINT_HOST_ATTRIBUTE}] { position: fixed; top: 0; left: -200vw; width: 820px; z-index: -1; pointer-events: none; }
}
@media print {
  body > :not([${PRINT_HOST_ATTRIBUTE}]) { display: none !important; }
  html, body { height: auto !important; margin: 0 !important; padding: 0 !important; background: #fff !important; }
  @page { size: A4; margin: 16mm; }
  [${PRINT_HOST_ATTRIBUTE}] { position: static !important; width: auto !important; }
}
`;

function mountPrintHost(doc: Document, html: string): () => void {
  const style = doc.createElement("style");
  style.setAttribute(PRINT_STYLE_ATTRIBUTE, "");
  style.textContent = PRINT_CSS;
  const host = doc.createElement("div");
  host.setAttribute(PRINT_HOST_ATTRIBUTE, "");
  host.setAttribute("aria-hidden", "true");
  host.setAttribute("inert", "");
  host.innerHTML = html;
  doc.head.append(style);
  doc.body.append(host);
  return () => {
    host.remove();
    style.remove();
  };
}

function encodeUtf8(value: string): ArrayBuffer {
  return new TextEncoder().encode(value).buffer;
}

export type ChatExportResult =
  | { status: "saved"; path?: string }
  | { status: "canceled" }
  | { status: "failed"; error: string };

export async function exportTaskConversation({
  platform,
  service,
  task,
  format,
  locale = "en-US",
}: {
  platform: Pick<IPlatformService, "saveFile" | "printPageToPdf">;
  service: ChatExportSnapshotService;
  task: ChatExportTask;
  format: ChatExportFormat;
  locale?: string;
}): Promise<ChatExportResult> {
  const snapshot = await service.getTaskSnapshot({
    taskId: task.taskId,
    workspacePath: task.workspacePath,
    ...(task.workspaceIdentity ? { workspaceIdentity: task.workspaceIdentity } : {}),
    clientMode: "desktop-continuous",
  });
  if (!snapshot) {
    return { status: "failed", error: "snapshot-unavailable" };
  }
  if (!platform.saveFile) {
    return { status: "failed", error: "save-unavailable" };
  }

  const suggestedName = buildChatExportFileName(
    task.title ?? snapshot.meta?.title,
    format,
  );

  try {
    if (format === "markdown" || format === "json") {
      const content =
        format === "markdown"
          ? buildChatMarkdown(task, snapshot, { locale })
          : buildChatJson(task, snapshot);
      const result = await platform.saveFile({
        data: encodeUtf8(content),
        suggestedName,
      });
      if (result.canceled) return { status: "canceled" };
      if (!result.success) return { status: "failed", error: result.error ?? "save-failed" };
      return { status: "saved", path: result.path };
    }

    if (!platform.printPageToPdf) {
      return { status: "failed", error: "pdf-unavailable" };
    }
    const dispose = mountPrintHost(
      document,
      buildChatPrintHtml(task, snapshot, { locale }),
    );
    let pdf: Awaited<ReturnType<NonNullable<IPlatformService["printPageToPdf"]>>>;
    try {
      await document.fonts?.ready;
      pdf = await platform.printPageToPdf();
    } finally {
      dispose();
    }
    if (!pdf.success || !pdf.data) return { status: "failed", error: pdf.error ?? "print-failed" };
    const result = await platform.saveFile({ data: pdf.data, suggestedName });
    if (result.canceled) return { status: "canceled" };
    if (!result.success) return { status: "failed", error: result.error ?? "save-failed" };
    return { status: "saved", path: result.path };
  } catch (error) {
    return {
      status: "failed",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
