import { useState } from "react";
import { Download, LoaderCircle, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.js";
import { toast } from "@/components/ui/toast.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useZCodeIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

type BackupAction = "backup" | "restore";

export function BackupRestoreSection({ isDesktop }: { isDesktop: boolean }) {
  const { intl } = useZCodeIntl();
  const platform = useOptionalPlatform();
  const confirm = useConfirmDialog();
  const [busy, setBusy] = useState<BackupAction | null>(null);
  const canBackup = Boolean(isDesktop && platform?.createDataBackup);
  const canRestore = Boolean(isDesktop && platform?.restoreDataBackup);

  const handleBackup = async () => {
    if (!platform?.createDataBackup || busy) return;
    setBusy("backup");
    try {
      const result = await platform.createDataBackup();
      if (result.canceled) return;
      if (!result.success) throw new Error(result.error ?? "backup_failed");
      toast(
        intl.formatMessage(
          { id: "settings.backup.backupSucceeded" },
          { path: result.path ?? "" },
        ),
      );
    } catch (error) {
      logger.error("[BackupRestoreSection] backup failed", error);
      toast(intl.formatMessage({ id: "settings.backup.backupFailed" }));
    } finally {
      setBusy(null);
    }
  };

  const handleRestore = async () => {
    if (!platform?.restoreDataBackup || busy) return;
    const confirmed = await confirm({
      intent: "data-restore",
      title: intl.formatMessage({ id: "settings.backup.restoreConfirmTitle" }),
      description: intl.formatMessage({ id: "settings.backup.restoreConfirmDescription" }),
      confirmLabel: intl.formatMessage({ id: "settings.backup.restoreConfirmLabel" }),
      confirmVariant: "destructive",
    });
    if (!confirmed) return;
    setBusy("restore");
    try {
      const result = await platform.restoreDataBackup();
      if (result.canceled) return;
      if (!result.success) throw new Error(result.error ?? "restore_failed");
      toast(intl.formatMessage({ id: "settings.backup.restoreSucceeded" }));
    } catch (error) {
      logger.error("[BackupRestoreSection] restore failed", error);
      toast(intl.formatMessage({ id: "settings.backup.restoreFailed" }));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h2 className="text-ui-settings-title font-semibold text-foreground">
          {intl.formatMessage({ id: "settings.backup.title" })}
        </h2>
        <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.backup.description" })}
        </p>
      </div>

      {!canBackup && !canRestore ? (
        <p className="text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "settings.backup.unavailable" })}
        </p>
      ) : null}

      <Card className="border border-border bg-card py-0 shadow-none">
        <CardHeader className="border-b border-border">
          <CardTitle className="flex items-center gap-2 text-ui-base font-semibold">
            <ShieldCheck className="size-4 text-foreground-subtle" aria-hidden="true" />
            {intl.formatMessage({ id: "settings.backup.backupTitle" })}
          </CardTitle>
          <CardDescription>
            {intl.formatMessage({ id: "settings.backup.backupDescription" })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 py-4">
          <Button
            type="button"
            size="sm"
            disabled={!canBackup || busy !== null}
            onClick={() => void handleBackup()}
            data-testid="backup-create"
          >
            {busy === "backup" ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="size-3.5" aria-hidden="true" />
            )}
            {intl.formatMessage({ id: "settings.backup.create" })}
          </Button>
        </CardContent>
      </Card>

      <Card className="border border-border bg-card py-0 shadow-none">
        <CardHeader className="border-b border-border">
          <CardTitle className="flex items-center gap-2 text-ui-base font-semibold">
            <Upload className="size-4 text-foreground-subtle" aria-hidden="true" />
            {intl.formatMessage({ id: "settings.backup.restoreTitle" })}
          </CardTitle>
          <CardDescription>
            {intl.formatMessage({ id: "settings.backup.restoreDescription" })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 py-4">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!canRestore || busy !== null}
            onClick={() => void handleRestore()}
            data-testid="backup-restore"
          >
            {busy === "restore" ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="size-3.5" aria-hidden="true" />
            )}
            {intl.formatMessage({ id: "settings.backup.restore" })}
          </Button>
          {busy === "restore" ? (
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "settings.backup.restarting" })}
            </span>
          ) : null}
        </CardContent>
      </Card>

      <p className="text-ui-sm leading-6 text-foreground-subtle">
        {intl.formatMessage({ id: "settings.backup.note" })}
      </p>
    </div>
  );
}
