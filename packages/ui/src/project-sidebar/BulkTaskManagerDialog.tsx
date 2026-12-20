import { useEffect, useMemo, useState } from "react";
import { Archive, ListChecks, Trash2 } from "lucide-react";
import type { ProjectTask } from "@/project-sidebar/contract.js";
import type { TaskGroupMenuItem } from "@/project-sidebar/grouped/types.js";
import { buildTaskWorkspaceKey } from "@/lib/taskQueryCache.js";
import { matchesAllSearchTokens } from "@/lib/searchNormalize.js";
import { useZCodeIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Input } from "@/components/ui/input.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";

const NO_GROUP_VALUE = "__none__";

function selectionKey(task: ProjectTask): string {
  return `${buildTaskWorkspaceKey(task.workspacePath, task.workspaceIdentity)}:${task.taskId}`;
}

export function BulkTaskManagerDialog({
  open,
  onOpenChange,
  tasks,
  groups,
  workspaceLabelFor,
  onArchiveTasks,
  onDeleteTasks,
  onMoveTasksToGroup,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tasks: ProjectTask[];
  groups: TaskGroupMenuItem[];
  workspaceLabelFor: (task: ProjectTask) => string;
  onArchiveTasks: (tasks: ProjectTask[]) => Promise<boolean>;
  onDeleteTasks: (tasks: ProjectTask[]) => Promise<boolean>;
  onMoveTasksToGroup: (tasks: ProjectTask[], groupId: string | null) => Promise<boolean>;
}) {
  const { intl } = useZCodeIntl();
  const [query, setQuery] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const [moveTarget, setMoveTarget] = useState(NO_GROUP_VALUE);
  const [busy, setBusy] = useState(false);

  const selectableTasks = useMemo(
    () => tasks.filter((task) => !task.archived),
    [tasks],
  );
  const taskByKey = useMemo(() => {
    const map = new Map<string, ProjectTask>();
    for (const task of selectableTasks) map.set(selectionKey(task), task);
    return map;
  }, [selectableTasks]);

  const filteredTasks = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return selectableTasks;
    return selectableTasks.filter((task) =>
      matchesAllSearchTokens(
        [
          task.title ?? "",
          task.taskId,
          task.workspacePath,
          workspaceLabelFor(task),
        ].join(" "),
        trimmed,
      ),
    );
  }, [query, selectableTasks, workspaceLabelFor]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedKeys(new Set());
    setMoveTarget(NO_GROUP_VALUE);
    setBusy(false);
  }, [open]);

  // Drop selections whose tasks disappeared after a refresh.
  useEffect(() => {
    setSelectedKeys((current) => {
      let changed = false;
      const next = new Set<string>();
      for (const key of current) {
        if (taskByKey.has(key)) next.add(key);
        else changed = true;
      }
      return changed ? next : current;
    });
  }, [taskByKey]);

  const selectedTasks = useMemo(
    () =>
      [...selectedKeys]
        .map((key) => taskByKey.get(key))
        .filter((task): task is ProjectTask => Boolean(task)),
    [selectedKeys, taskByKey],
  );
  const filteredKeys = useMemo(
    () => filteredTasks.map(selectionKey),
    [filteredTasks],
  );
  const selectedVisibleCount = filteredKeys.filter((key) => selectedKeys.has(key)).length;
  const allVisibleSelected = filteredKeys.length > 0 && selectedVisibleCount === filteredKeys.length;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  const toggleTask = (key: string) => {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const toggleAllVisible = () => {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (allVisibleSelected) {
        for (const key of filteredKeys) next.delete(key);
      } else {
        for (const key of filteredKeys) next.add(key);
      }
      return next;
    });
  };

  const runAction = async (work: () => Promise<boolean>) => {
    if (busy) return;
    setBusy(true);
    try {
      const applied = await work();
      if (applied) {
        setSelectedKeys(new Set());
      }
    } catch (error) {
      logger.error("[BulkTaskManager] action failed", error);
      toast(intl.formatMessage({ id: "taskList.bulkActionFailed" }));
    } finally {
      setBusy(false);
    }
  };

  const selectedCountLabel = intl.formatMessage(
    { id: "taskList.bulkSelectedCount" },
    { count: String(selectedTasks.length) },
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl gap-3">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ListChecks className="size-4" aria-hidden="true" />
            {intl.formatMessage({ id: "taskList.bulkManage" })}
          </DialogTitle>
          <DialogDescription>
            {intl.formatMessage({ id: "taskList.bulkManageDescription" })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder={intl.formatMessage({ id: "taskList.bulkSearchPlaceholder" })}
            aria-label={intl.formatMessage({ id: "taskList.bulkSearchPlaceholder" })}
            dir="auto"
            data-testid="bulk-task-search"
          />
          <span className="shrink-0 text-ui-sm text-foreground-subtle" data-testid="bulk-task-selected-count">
            {selectedCountLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface/40 px-2 py-1.5">
          <Checkbox
            id="bulk-task-select-all"
            checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
            disabled={filteredKeys.length === 0 || busy}
            onCheckedChange={toggleAllVisible}
            aria-label={intl.formatMessage({ id: "taskList.bulkSelectAll" })}
          />
          <label
            htmlFor="bulk-task-select-all"
            className="cursor-pointer select-none text-ui-sm text-foreground-subtle"
          >
            {intl.formatMessage({ id: "taskList.bulkSelectAll" })}
          </label>
        </div>

        <div
          className="max-h-[46vh] min-h-32 overflow-y-auto rounded-lg border border-border"
          data-testid="bulk-task-list"
        >
          {filteredTasks.length === 0 ? (
            <p className="px-3 py-6 text-center text-ui-base text-foreground-subtle">
              {intl.formatMessage({ id: "taskList.bulkEmpty" })}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {filteredTasks.map((task) => {
                const key = selectionKey(task);
                const title =
                  task.title?.trim() || intl.formatMessage({ id: "taskList.untitled" });
                const checked = selectedKeys.has(key);
                return (
                  <li
                    key={key}
                    className="flex min-h-9 items-center gap-2 px-2.5 py-1.5 hover:bg-surface-hover"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={busy}
                      onCheckedChange={() => toggleTask(key)}
                      aria-label={title}
                    />
                    <span
                      className="min-w-0 flex-1 truncate text-start text-ui-base text-foreground"
                      dir="auto"
                      title={title}
                    >
                      {title}
                    </span>
                    <span className="max-w-[35%] shrink-0 truncate text-ui-sm text-foreground-subtle">
                      {workspaceLabelFor(task)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <DialogFooter className="flex-wrap items-center gap-2 sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={selectedTasks.length === 0 || busy}
              onClick={() =>
                void runAction(async () => {
                  const applied = await onArchiveTasks(selectedTasks);
                  if (applied) {
                    toast(
                      intl.formatMessage(
                        { id: "taskList.bulkArchiveSucceeded" },
                        { count: String(selectedTasks.length) },
                      ),
                    );
                  }
                  return applied;
                })
              }
            >
              <Archive className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "taskList.bulkArchive" })}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              disabled={selectedTasks.length === 0 || busy}
              onClick={() =>
                void runAction(async () => {
                  const applied = await onDeleteTasks(selectedTasks);
                  if (applied) {
                    toast(
                      intl.formatMessage(
                        { id: "taskList.bulkDeleteSucceeded" },
                        { count: String(selectedTasks.length) },
                      ),
                    );
                  }
                  return applied;
                })
              }
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "taskList.bulkDelete" })}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Select value={moveTarget} onValueChange={setMoveTarget}>
              <SelectTrigger
                size="sm"
                className="w-40 min-w-0 justify-between"
                aria-label={intl.formatMessage({ id: "taskList.bulkMoveToGroup" })}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_GROUP_VALUE}>
                  {intl.formatMessage({ id: "taskList.bulkNoGroup" })}
                </SelectItem>
                {groups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              disabled={selectedTasks.length === 0 || busy}
              onClick={() =>
                void runAction(async () => {
                  const groupId = moveTarget === NO_GROUP_VALUE ? null : moveTarget;
                  const applied = await onMoveTasksToGroup(selectedTasks, groupId);
                  if (applied) {
                    toast(
                      intl.formatMessage(
                        { id: "taskList.bulkMoveSucceeded" },
                        { count: String(selectedTasks.length) },
                      ),
                    );
                  }
                  return applied;
                })
              }
            >
              {intl.formatMessage({ id: "taskList.bulkMove" })}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
