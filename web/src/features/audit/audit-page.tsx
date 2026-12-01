import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Download, Loader2, ScrollText, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { AuditExportFormat, AuditRecord } from "@/api/types";
import { DataTable } from "@/components/data/data-table";
import { ErrorState } from "@/components/feedback/states";
import { StatusBadge } from "@/components/feedback/status-badge";
import { NamespaceSelect } from "@/components/layout/namespace-select";
import { PageHeader } from "@/components/layout/page-header";
import { SearchInput } from "@/components/layout/search-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cursorPaginationProps, retryListQuery, useCursorPagination } from "@/hooks/use-cursor-pagination";
import { formatDate } from "@/lib/utils";

const column = createColumnHelper<AuditRecord>();
const results = ["success", "failure", "denied"] as const;

export function AuditPage() {
  const search = useSearch({ from: "/app/audit" });
  const navigate = useNavigate();
  const q = search.q ?? "";
  const namespace = search.namespace ?? "";
  const action = search.action ?? "";
  const result = search.result ?? "";
  const pager = useCursorPagination(`audit|${namespace}|${q}|${action}|${result}`, 20);
  const [selected, setSelected] = useState<AuditRecord | null>(null);
  const [exporting, setExporting] = useState<AuditExportFormat | null>(null);
  const updateSearch = (patch: { q?: string; namespace?: string; action?: string; result?: string }) => {
    void navigate({ to: "/audit", search: { ...search, ...patch }, replace: true });
  };
  const query = useQuery({
    queryKey: ["audit-events", namespace, q, action, result, pager.page, pager.cursor],
    queryFn: () => api.auditEvents({ namespace, q, action, result, page: pager.page, pageSize: pager.pageSize, cursor: pager.cursor }),
    refetchInterval: 30_000,
  });
  const actionsQuery = useQuery({ queryKey: ["audit-actions"], queryFn: api.auditActions, staleTime: 30_000 });
  const actions = action
    ? Array.from(new Set([...(actionsQuery.data ?? []), action])).sort()
    : (actionsQuery.data ?? []);
  const exportAudit = async (format: AuditExportFormat) => {
    setExporting(format);
    try {
      const { blob, filename } = await api.exportAuditEvents({ namespace, q, action, result, format });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success(tr("审计记录已导出为 {{v0}}", { v0: format.toUpperCase() }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : tr("导出审计记录失败"));
    } finally {
      setExporting(null);
    }
  };

  if (query.isError) return <ErrorState error={query.error} onRetry={() => retryListQuery(pager, query.error, query.refetch)} />;

  return (
    <>
      <PageHeader
        title={tr("审计日志")}
        breadcrumb={tr("可观测性 / 审计日志")}
        description={tr("查看当前实例记录的登录、Secret reveal、变更、拒绝和失败操作。")}
      />
      <div role="note" className="mb-3 flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>{tr("仅展示当前实例最近 1000 条记录，Pod 重启或副本切换后可能不同。导出只包含当前筛选条件下仍保留的快照；长期保留、告警和不可变存储由 stdout 采集或企业 SIEM 负责。")}</span>
      </div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchInput value={q} onChange={(value) => updateSearch({ q: value || undefined })} placeholder={tr("搜索用户、动作、资源或请求 ID")} />
        <NamespaceSelect value={namespace} onChange={(value) => updateSearch({ namespace: value || undefined })} />
        <Select value={action || "__all__"} onValueChange={(value) => updateSearch({ action: value === "__all__" ? undefined : value })}>
          <SelectTrigger className="w-full sm:w-40" aria-label={tr("审计动作筛选")}><SelectValue placeholder={tr("全部动作")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{tr("全部动作")}</SelectItem>
            {actions.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={result || "__all__"} onValueChange={(value) => updateSearch({ result: value === "__all__" ? undefined : value })}>
          <SelectTrigger className="w-full sm:w-36" aria-label={tr("审计结果筛选")}><SelectValue placeholder={tr("全部结果")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{tr("全部结果")}</SelectItem>
            {results.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="whitespace-nowrap text-xs text-muted-foreground sm:ml-auto">{query.data?.meta.total ?? 0} {tr("条记录")}</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" disabled={exporting !== null}>
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {tr("导出")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void exportAudit("csv")}>{tr("导出 CSV")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void exportAudit("json")}>{tr("导出 JSON")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <DataTable
        columns={[
          column.accessor("timestamp", { header: tr("时间"), cell: (info) => <span className="whitespace-nowrap tabular-nums text-muted-foreground">{formatDate(info.getValue())}</span> }),
          column.accessor("user", { header: tr("用户"), cell: (info) => <span className="font-medium">{info.getValue() || "anonymous"}</span> }),
          column.accessor("action", { header: tr("动作"), cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span> }),
          column.accessor("resource", { header: tr("资源"), cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span> }),
          column.accessor("namespace", { header: tr("命名空间 / 名称"), cell: (info) => <span className="font-mono text-xs text-muted-foreground">{info.getValue() || "—"}{info.row.original.name ? ` / ${info.row.original.name}` : ""}</span> }),
          column.accessor("result", { header: tr("结果"), cell: (info) => <StatusBadge status={info.getValue()} /> }),
          column.accessor("requestId", { header: tr("请求 ID"), cell: (info) => <span className="block max-w-40 truncate font-mono text-xs text-muted-foreground" title={info.getValue()}>{info.getValue() || "—"}</span> }),
        ]}
        data={query.data?.items ?? []}
        loading={query.isLoading}
        pagination={cursorPaginationProps(pager, query.data?.meta, query.data?.items.length ?? 0)}
        onRowClick={setSelected}
        stickyFirstColumn={false}
        empty={<div className="flex flex-col items-center gap-2"><ScrollText className="h-6 w-6" /><span>{tr("没有匹配的审计记录")}</span></div>}
      />
      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tr("审计记录 #")}{selected?.id}</DialogTitle>
            <DialogDescription>{selected ? `${formatDate(selected.timestamp)} · ${selected.user || "anonymous"}` : ""}</DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Detail label={tr("动作")} value={selected.action} mono />
                <Detail label={tr("资源")} value={selected.resource} mono />
                <Detail label={tr("命名空间")} value={selected.namespace || "—"} mono />
                <Detail label={tr("名称")} value={selected.name || "—"} mono />
                <Detail label={tr("结果")} value={selected.result} />
                <Detail label={tr("请求 ID")} value={selected.requestId || "—"} mono />
                <Detail label={tr("用户")} value={selected.user || "anonymous"} />
                <Detail label={tr("用户组")} value={selected.groups?.join(", ") || "—"} />
              </div>
              {selected.error ? (
                <div>
                  <p className="mb-1 font-medium">{tr("错误信息")}</p>
                  <pre className="soft-wrap max-h-56 max-w-full overflow-auto whitespace-pre-wrap rounded-md border bg-muted/40 p-3 font-mono text-xs text-destructive-strong">{selected.error}</pre>
                </div>
              ) : null}
              {selected.details && Object.keys(selected.details).length ? (
                <div>
                  <p className="mb-1 font-medium">{tr("操作详情")}</p>
                  <pre className="soft-wrap max-h-56 max-w-full overflow-auto whitespace-pre-wrap break-all rounded-md border bg-muted/40 p-3 font-mono text-xs">{JSON.stringify(selected.details, null, 2)}</pre>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={mono ? "mt-1 break-all font-mono text-xs" : "mt-1"}>{value}</p>
    </div>
  );
}
