import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { GitCompareArrows, History, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ApiError, api } from "@/api/client";
import type { WorkloadRevision } from "@/api/types";
import { DataTable } from "@/components/data/data-table";
import { ErrorState } from "@/components/feedback/states";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAge, formatDate } from "@/lib/utils";
import { diffStats, diffYAML } from "@/features/resources/yaml-diff";
import { cn } from "@/lib/utils";

const column = createColumnHelper<WorkloadRevision>();

export function WorkloadRevisionHistory({ kind, namespace, name, canRollback, onRolledBack }: {
  kind: string;
  namespace: string;
  name: string;
  canRollback: boolean;
  onRolledBack: () => Promise<void>;
}) {
  const [target, setTarget] = useState<WorkloadRevision>();
  const query = useQuery({
    queryKey: ["workload-revisions", kind, namespace, name],
    queryFn: () => api.workloadRevisions(kind, namespace, name),
  });
  const rollback = useMutation({
    mutationFn: (revision: WorkloadRevision) => api.rollbackWorkload(kind, namespace, name, {
      revision: revision.revision,
    }),
    onSuccess: async (_, revision) => {
      setTarget(undefined);
      await onRolledBack();
      toast.success(tr("已提交回滚到 revision {{v0}}", { v0: revision.revision }));
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error(tr("工作负载已被其他操作更新，历史版本已刷新，请重新确认"));
        await query.refetch();
        await onRolledBack();
        return;
      }
      toast.error(error.message);
    },
  });
  const currentRevision = query.data?.find((item) => item.current);
  const targetDiff = target?.template && currentRevision?.template ? diffYAML(currentRevision.template, target.template) : [];
  const targetStats = diffStats(targetDiff);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{tr("发布历史")}</CardTitle>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{tr("Deployment 使用 ReplicaSet、StatefulSet 使用 ControllerRevision 记录 Pod 模板。回滚通过定向 Patch 只恢复 Pod 模板和变更原因，保留副本数、Service 及其他并发修改。")}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()} disabled={query.isFetching}>
          <RefreshCw className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`} />{tr("刷新")}
        </Button>
      </CardHeader>
      <CardContent>
        {query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : (
          <DataTable
            columns={[
              column.accessor("revision", { header: tr("Revision"), cell: (info) => <span className="font-mono text-xs font-semibold">#{info.getValue()}</span> }),
              column.accessor("current", { header: tr("状态"), cell: (info) => <Badge variant={info.getValue() ? "success" : "secondary"}>{info.getValue() ? tr("当前") : tr("历史")}</Badge> }),
              column.accessor("changeCause", { header: tr("变更原因"), cell: (info) => <span className="block max-w-56 truncate text-xs" title={info.getValue()}>{info.getValue() || "—"}</span> }),
              column.accessor("images", { header: tr("镜像"), cell: (info) => <span className="block max-w-72 truncate font-mono text-xs text-muted-foreground" title={info.getValue().join("\n")}>{info.getValue().join(", ") || "—"}</span> }),
              column.accessor("replicas", { header: tr("副本"), cell: (info) => <span className="font-mono text-xs">{info.row.original.readyReplicas}/{info.getValue()}</span> }),
              column.accessor("createdAt", { header: tr("创建时间"), cell: (info) => <span title={formatDate(info.getValue())}>{formatAge(info.getValue())}</span> }),
              column.display({
                id: "actions", header: tr("操作"), size: 88,
                cell: (info) => (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!canRollback || info.row.original.current || rollback.isPending}
                    title={info.row.original.current ? tr("当前版本无需回滚") : !canRollback ? tr("当前身份没有回滚权限") : undefined}
                    onClick={() => setTarget(info.row.original)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />{tr("回滚")}
                  </Button>
                ),
              }),
            ]}
            data={query.data ?? []}
            loading={query.isLoading}
            empty={<div className="flex flex-col items-center gap-2"><History className="h-6 w-6" /><span>{tr("该工作负载还没有可用的发布历史")}</span></div>}
          />
        )}
      </CardContent>
      <AlertDialog open={Boolean(target)} onOpenChange={(open) => { if (!open && !rollback.isPending) setTarget(undefined); }}>
        <AlertDialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>{tr("回滚到 revision")} {target?.revision}{tr("？")}</AlertDialogTitle>
            <AlertDialogDescription>{tr("将把")} {namespace}/{name} {tr("的 Pod 模板和变更原因恢复为该版本并触发滚动更新。回滚只 Patch 目标字段，不会覆盖副本数、标签或其他并发修改。此操作会记录审计。")}</AlertDialogDescription>
          </AlertDialogHeader>
          {targetDiff.length ? (
            <div className="min-w-0 space-y-2">
              <p className="flex flex-wrap items-center gap-2 text-xs font-medium"><GitCompareArrows className="h-4 w-4" />{tr("Pod 模板变更 Preview")}<span className="font-mono text-success">+{targetStats.added}</span><span className="font-mono text-destructive-strong">-{targetStats.removed}</span></p>
              <div className="max-h-64 min-w-0 overflow-auto rounded-md border bg-muted/10 font-mono text-[11px]" aria-label={tr("回滚变更预览")}>
                {targetDiff.filter((line) => line.kind !== "context" || targetDiff.length < 80).map((line, index) => (
                  <div key={`${line.kind}-${line.oldLine ?? "n"}-${line.newLine ?? "n"}-${index}`} className={cn("flex min-w-0 items-start gap-2 border-b border-border/40 px-2 py-0.5 last:border-b-0", line.kind === "added" && "bg-success/10 text-success", line.kind === "removed" && "bg-destructive/10 text-destructive-strong", line.kind === "meta" && "bg-warning/10 font-sans text-warning")}>
                    <span className="w-7 shrink-0 select-none text-right text-muted-foreground">{line.oldLine ?? ""}</span>
                    <span className="w-3 shrink-0 select-none">{line.kind === "added" ? "+" : line.kind === "removed" ? "-" : " "}</span>
                    <span className="min-w-0 whitespace-pre-wrap break-words">{line.text || " "}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="rounded-md border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">{tr("历史记录未提供模板快照；回滚仍将按 Pod 模板定向 Patch 执行。")}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rollback.isPending}>{tr("取消")}</AlertDialogCancel>
            <AlertDialogAction onClick={(event) => { event.preventDefault(); if (target) rollback.mutate(target); }} disabled={rollback.isPending}>
              {rollback.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              {tr("确认回滚")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
