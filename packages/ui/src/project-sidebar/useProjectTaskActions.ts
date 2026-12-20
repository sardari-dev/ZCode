import { useCallback, useContext, useMemo } from "react";
import {
  mutateProjectTask,
  permanentlyDeleteProjectTask,
  previewProjectTaskDeletions,
  type ProjectTaskMutation,
} from "@/project-sidebar/task-mutation.js";
import type { ProjectTask } from "@/project-sidebar/contract.js";
import { ProjectTaskListContext } from "@/project-sidebar/ProjectTaskListContext.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useResolvedRemoteWorkspaceSessionId } from "@/hooks/useResolvedRemoteWorkspaceSessionId.js";
import { useZCodeSessionStore } from "@/store/zcodeSessionStore.js";
import { useZCodeIntl } from "@/i18n/IntlProvider.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { exportTaskConversation, type ChatExportFormat } from "@/lib/chatExport.js";

/** UI 命令适配：复用原 Host 入口，成功后仅处理本窗口展示，不保存会话事实。 */
export function useProjectTaskActions(task: ProjectTask, refresh: () => Promise<void>) {
  const { zcodeTaskService: service, windowControllerService: controller } =
    useBaseWorkspaceServices();
  const { onPin } = useContext(ProjectTaskListContext);
  const removeTaskState = useZCodeSessionStore((state) => state.removeTaskState);
  const { intl, locale } = useZCodeIntl();
  const confirm = useConfirmDialog();
  const platform = useOptionalPlatform();
  const remoteSessionId = useResolvedRemoteWorkspaceSessionId(
    task.workspacePath,
    undefined,
    task.workspaceIdentity,
  );
  const target = useMemo(
    () => ({
      workspacePath: task.workspacePath,
      workspaceIdentity: task.workspaceIdentity,
      taskId: task.taskId,
    }),
    [task.workspacePath, task.workspaceIdentity, task.taskId],
  );
  const mutate = useCallback(
    (mutation: ProjectTaskMutation) =>
      mutateProjectTask({ service, controller }, target, mutation, remoteSessionId),
    [service, controller, target, remoteSessionId],
  );
  const report = useCallback(
    (kind: string, error: unknown) => {
      logger.error("[project-sidebar] 任务操作失败", { ...target, kind, error });
      toast(intl.formatMessage({ id: `taskList.${kind}Failed` }));
    },
    [intl, target],
  );
  const rename = useCallback(
    async (_id: string, title: string) => {
      const result = await mutate({ kind: "rename", title });
      await refresh();
      return result ?? null;
    },
    [mutate, refresh],
  );
  const pin = useCallback(
    async (_id: string, pinned: boolean) => {
      try {
        const commit = async () => {
          const result = await mutate({ kind: "pin", pinned });
          await refresh();
          return result ?? null;
        };
        if (onPin) {
          await onPin(task, pinned, commit);
          return null;
        }
        return await commit();
      } catch (error) {
        report("pin", error);
        return null;
      }
    },
    [mutate, refresh, onPin, task, report],
  );
  const archive = useCallback(async () => {
    try {
      const result = await mutate({ kind: "archive", archived: !task.archived });
      // 重构漏掉了归档后的 UI 清理，导致侧栏消失而主区继续显示；与 Header 保持同一语义。
      if (!task.archived) removeTaskState(task.workspacePath, task.taskId, task.workspaceIdentity);
      await refresh();
      return result ?? null;
    } catch (error) {
      report("archive", error);
      return null;
    }
  }, [mutate, refresh, task, removeTaskState, report]);
  const unread = useCallback(
    async (_id: string, value: boolean) => {
      try {
        const result = await mutate(
          value ? { kind: "mark-unread" } : { kind: "mark-read", expectedUnreadAt: task.unreadAt },
        );
        await refresh();
        return result ?? null;
      } catch (error) {
        report("markAsUnread", error);
        return null;
      }
    },
    [mutate, refresh, task.unreadAt, report],
  );
  const removeTask = useCallback(async () => {
    const title = task.title?.trim() || intl.formatMessage({ id: "taskList.untitled" });
    const confirmed = await confirm({
      intent: "task-list-delete-chat",
      title: intl.formatMessage({ id: "taskList.deleteChatTitle" }, { title }),
      description: intl.formatMessage({ id: "taskList.deleteChatDescription" }),
      confirmLabel: intl.formatMessage({ id: "taskList.deleteChatConfirm" }),
      confirmVariant: "destructive",
    });
    if (!confirmed) return;
    try {
      // Permanent deletion only works on archived sessions.
      await mutate({ kind: "archive", archived: true });
      const archivedTask = { ...task, archived: true };
      const { results } = await previewProjectTaskDeletions(
        { service, controller },
        [{ task: archivedTask, remoteSessionId }],
      );
      const preview = results[0];
      if (!preview || !("preview" in preview) || preview.preview.blockedReason) {
        throw new Error(
          preview && "preview" in preview
            ? preview.preview.blockedReason
            : "delete preview failed",
        );
      }
      const deletion = await permanentlyDeleteProjectTask(
        { service, controller },
        archivedTask,
        preview.preview.revision,
        crypto.randomUUID(),
        remoteSessionId,
      );
      if (deletion.status !== "deleted") {
        throw new Error(deletion.status === "blocked" ? "blocked" : "incomplete");
      }
      for (const sessionId of deletion.sessionIds) {
        removeTaskState(task.workspacePath, sessionId, task.workspaceIdentity);
      }
      await refresh();
      toast(intl.formatMessage({ id: "taskList.deleteChatSucceeded" }));
    } catch (error) {
      report("deleteChat", error);
    }
  }, [
    confirm,
    intl,
    task,
    mutate,
    service,
    controller,
    remoteSessionId,
    removeTaskState,
    refresh,
    report,
  ]);

  const exportChat = useCallback(
    async (format: ChatExportFormat) => {
      const title = task.title?.trim() || intl.formatMessage({ id: "taskList.untitled" });
      try {
        if (!platform?.saveFile) {
          throw new Error("export-unavailable");
        }
        const result = await exportTaskConversation({
          platform,
          service,
          task: {
            taskId: task.taskId,
            title,
            workspacePath: task.workspacePath,
            ...(task.workspaceIdentity ? { workspaceIdentity: task.workspaceIdentity } : {}),
          },
          format,
          locale,
        });
        if (result.status === "canceled") return;
        if (result.status === "failed") throw new Error(result.error);
        toast(
          intl.formatMessage(
            { id: "taskList.exportChatSucceeded" },
            {
              format: intl.formatMessage({ id: `taskList.exportChat.${format}` }),
              path: result.path ?? title,
            },
          ),
        );
      } catch (error) {
        logger.error("[project-sidebar] 导出任务失败", { ...target, format, error });
        toast(intl.formatMessage({ id: "taskList.exportChatFailed" }));
      }
    },
    [platform, service, task, intl, locale, target],
  );

  return { remoteSessionId, rename, pin, archive, unread, removeTask, exportChat };
}
