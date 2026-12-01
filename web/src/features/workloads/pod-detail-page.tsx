import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Box, FileCode2, LockKeyhole, RadioTower, ScrollText, Server, TerminalSquare, Trash2 } from "lucide-react";
import { api } from "@/api/client";
import type { ContainerInfo } from "@/api/types";
import { DataTable } from "@/components/data/data-table";
import { DetailItem } from "@/components/data/detail-item";
import { ErrorState, LoadingState } from "@/components/feedback/states";
import { StatusBadge } from "@/components/feedback/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { DeleteResourceDialog } from "@/components/resources/delete-resource-dialog";
import { YamlDialog, YamlPanel } from "@/components/resources/yaml-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResourceEvents } from "@/features/events/resource-events";
import { useCapabilities } from "@/features/auth/use-session";
import { DiagnoseButton } from "@/features/diagnostics/diagnose-button";
import { LogViewer } from "@/features/workloads/log-viewer";
import { ResourceRelationsPanel } from "@/features/resources/resource-relations-panel";
import { PodTerminal } from "@/features/workloads/pod-terminal";
import { PortForwardPanel } from "@/features/workloads/port-forward-panel";
import { resourceCapabilities } from "@/lib/capabilities";
import { formatCPU, formatDate, formatMemory } from "@/lib/utils";

const column = createColumnHelper<ContainerInfo>();
const podTabs = ["overview", "containers", "events", "logs", "terminal", "port-forward", "yaml"] as const;
const workloadKinds = new Set(["deployment", "statefulset", "daemonset", "job", "cronjob"]);
type PodTab = (typeof podTabs)[number];

function isPodTab(value: string | undefined): value is PodTab {
  return podTabs.includes(value as PodTab);
}

function TerminalPermissionState({ namespace }: { namespace: string }) {
  return (
    <Card className="min-w-0 border-amber-500/35">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><LockKeyhole className="h-5 w-5 text-amber-500" />{tr("当前身份不能进入容器终端")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-muted-foreground">
        <p>{tr("Pod 终端需要 Kubernetes")} <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">create pods/exec</code> {tr("权限，并且目标容器必须处于 Running 状态、容器内存在可用于登录的 Shell。")}</p>
        <p>{tr("当前检查的命名空间是")} <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">{namespace}</code>{tr("。管理员需要在该命名空间授予对应 RoleBinding 或 ClusterRoleBinding，前端隐藏或禁用按钮不是最终权限边界。")}</p>
        <Button variant="outline" asChild><Link to="/access"><TerminalSquare className="h-4 w-4" />{tr("前往权限与检查")}</Link></Button>
      </CardContent>
    </Card>
  );
}

export function PodDetailPage() {
  const params = useParams({ strict: false }) as { namespace: string; name: string };
  const search = useSearch({ from: "/app/pods/$namespace/$name" });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [yamlOpen, setYamlOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const tab = isPodTab(search.tab) ? search.tab : "overview";
  const changeTab = (value: string) => {
    if (!isPodTab(value)) return;
    void navigate({
      to: "/pods/$namespace/$name",
      params: { namespace: params.namespace, name: params.name },
      search: { ...search, tab: value === "overview" ? undefined : value },
      replace: true,
    });
  };
  const capabilityQuery = useCapabilities(params.namespace);
  const capabilities = capabilityQuery.data;
  const canExec = Boolean(capabilities?.podExec);
  const canPortForward = Boolean(capabilities?.podPortForward);
  const canEphemeralDebug = Boolean(capabilities?.podEphemeralDebug);
  const podCaps = resourceCapabilities(capabilities, "pods");
  const query = useQuery({
    queryKey: ["pod", params.namespace, params.name],
    queryFn: () => api.pod(params.namespace, params.name),
    refetchInterval: (current) => current.state.data?.containers.some((container) => container.ephemeral && container.state !== "Running") ? 2_000 : 20_000,
  });
  if (query.isLoading) return <LoadingState label={tr("正在加载 Pod 详情")} className="min-h-[60vh]" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const pod = query.data!;
  return (
    <>
      <PageHeader
        title={pod.name}
        breadcrumb={<span>{tr("工作负载 / Pod /")} {pod.namespace}</span>}
        description={<span className="flex flex-wrap items-center gap-2"><StatusBadge status={pod.status} /><span>{pod.ready} {tr("就绪")}</span><span>·</span><span>{pod.node}</span></span>}
        actions={<div className="flex flex-wrap items-center gap-2">
          <DiagnoseButton kind="pod" namespace={pod.namespace} name={pod.name} />
          <Button variant="outline" size="sm" onClick={() => changeTab("terminal")}><TerminalSquare className="h-4 w-4" />{tr("进入终端")}</Button>
          {canPortForward ? <Button variant="outline" size="sm" onClick={() => changeTab("port-forward")}><RadioTower className="h-4 w-4" />{tr("端口转发")}</Button> : null}
          <Button variant="outline" size="sm" onClick={() => setYamlOpen(true)}><FileCode2 className="h-4 w-4" />YAML</Button>
          {podCaps.delete ? <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}><Trash2 className="h-4 w-4" />{tr("删除")}</Button> : null}
        </div>}
      />
      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList><TabsTrigger value="overview">{tr("概览")}</TabsTrigger><TabsTrigger value="containers">{tr("容器 ({{v0}})", { v0: pod.containers.length })}</TabsTrigger><TabsTrigger value="events">{tr("事件")}</TabsTrigger><TabsTrigger value="logs"><ScrollText className="h-3.5 w-3.5" />{tr("日志")}</TabsTrigger><TabsTrigger value="terminal"><TerminalSquare className="h-3.5 w-3.5" />{tr("终端")}</TabsTrigger><TabsTrigger value="port-forward"><RadioTower className="h-3.5 w-3.5" />{tr("端口转发")}</TabsTrigger><TabsTrigger value="yaml"><FileCode2 className="h-3.5 w-3.5" />YAML</TabsTrigger></TabsList>
        <TabsContent value="overview">
          <div className="grid gap-4 xl:grid-cols-2">
            <Card><CardHeader><CardTitle>{tr("Pod 信息")}</CardTitle></CardHeader><CardContent><dl className="grid gap-5 sm:grid-cols-2">
              <DetailItem label={tr("名称")} value={pod.name} mono />
              <DetailItem label={tr("命名空间")} value={pod.namespace} />
              <DetailItem label={tr("状态")} value={<StatusBadge status={pod.status} />} />
              <DetailItem label={tr("就绪")} value={pod.ready} />
              <DetailItem label={tr("Pod IP")} value={pod.ip || "—"} mono />
              <DetailItem label={tr("节点")} value={pod.node || "—"} mono />
              <DetailItem label={tr("QoS Class")} value={pod.qosClass || "—"} />
              <DetailItem label={tr("Service Account")} value={pod.serviceAccount || "default"} mono />
              <DetailItem label={tr("创建时间")} value={formatDate(pod.createdAt)} />
              <DetailItem label={tr("重启次数")} value={String(pod.restarts)} />
              <DetailItem label={tr("CPU 使用")} value={pod.hasMetrics ? formatCPU(pod.cpuUsageMilli ?? 0) : tr("Metrics 不可用")} />
              <DetailItem label={tr("内存使用")} value={pod.hasMetrics ? formatMemory(pod.memoryUsageBytes ?? 0) : tr("Metrics 不可用")} />
            </dl></CardContent></Card>
            <Card><CardHeader><CardTitle>{tr("控制器与标签")}</CardTitle></CardHeader><CardContent className="space-y-5">
              <div><p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{tr("归属控制器")}</p>{pod.ownerKind && pod.ownerName ? (workloadKinds.has(pod.ownerKind.toLowerCase()) ? <Link to="/workloads/$kind/$namespace/$name" params={{ kind: pod.ownerKind.toLowerCase(), namespace: pod.namespace, name: pod.ownerName }} search={{}} className="inline-flex min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted"><Box className="h-4 w-4 shrink-0" /><span className="break-all">{pod.ownerKind}/{pod.ownerName}</span></Link> : <span className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Box className="h-4 w-4" />{pod.ownerKind}/{pod.ownerName}</span>) : <p className="text-sm text-muted-foreground">{tr("无控制器（裸 Pod）")}</p>}</div>
              <div><p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{tr("所在节点")}</p>{pod.node ? <Link to="/nodes/$name" params={{ name: pod.node }} search={{}} className="inline-flex min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted"><Server className="h-4 w-4 shrink-0" /><span className="break-all">{pod.node}</span></Link> : <p className="text-sm text-muted-foreground">{tr("尚未调度")}</p>}</div>
              <div><p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{tr("Labels")}</p><div className="flex flex-wrap gap-1.5">{Object.entries(pod.labels || {}).map(([key, value]) => <span key={key} className="rounded border bg-muted/30 px-2 py-1 font-mono text-[11px]">{key}={value}</span>)}</div></div>
            </CardContent></Card>
            <Card className="xl:col-span-2"><CardHeader><CardTitle>{tr("Pod Conditions")}</CardTitle></CardHeader><CardContent className="space-y-2">{pod.conditions.length ? pod.conditions.map((condition) => <div key={condition.type} className="grid gap-2 rounded-md border px-3 py-2.5 text-sm sm:grid-cols-[180px_120px_1fr]"><span className="font-medium">{condition.type}</span><StatusBadge status={condition.status === "True" ? tr("Ready") : tr("Failed")} /><span className="text-muted-foreground">{condition.message || condition.reason || "—"}</span></div>) : <p className="py-6 text-center text-sm text-muted-foreground">{tr("暂无 Condition 数据")}</p>}</CardContent></Card>
          </div>
          <div className="mt-4"><ResourceRelationsPanel reference={{ group: "", version: "v1", resource: "pods" }} name={pod.name} namespace={pod.namespace} title={tr("故障拓扑与直接关系")} /></div>
        </TabsContent>
        <TabsContent value="logs"><LogViewer namespace={pod.namespace} name={pod.name} containers={pod.containers} /></TabsContent>
        <TabsContent value="terminal">
          {capabilityQuery.isLoading ? <LoadingState label={tr("正在检查终端权限")} /> : capabilityQuery.isError ? <ErrorState error={capabilityQuery.error} onRetry={() => void capabilityQuery.refetch()} /> : canExec ? <PodTerminal namespace={pod.namespace} name={pod.name} containers={pod.containers} canDebugContainer={canEphemeralDebug} onContainerCreated={() => query.refetch()} /> : <TerminalPermissionState namespace={pod.namespace} />}
        </TabsContent>
        <TabsContent value="port-forward">
          {capabilityQuery.isLoading ? <LoadingState label={tr("正在检查端口转发权限")} /> : capabilityQuery.isError ? <ErrorState error={capabilityQuery.error} onRetry={() => void capabilityQuery.refetch()} /> : <PortForwardPanel namespace={pod.namespace} name={pod.name} kind="pod" canPortForward={canPortForward} ports={pod.containers.flatMap((container) => (container.ports ?? []).map((item) => ({ port: item.port, protocol: item.protocol, label: `${container.name}${item.name ? ` · ${item.name}` : ""}` })))} />}
        </TabsContent>
        <TabsContent value="containers">
          <DataTable columns={[
            column.accessor("name", { header: tr("容器"), cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
            column.accessor("init", { header: tr("类型"), cell: (info) => info.row.original.ephemeral ? <Badge variant="outline">{tr("Ephemeral")}</Badge> : info.getValue() ? <Badge variant="secondary">{tr("Init")}</Badge> : <span className="text-xs text-muted-foreground">{tr("App")}</span> }),
            column.accessor("image", { header: tr("镜像"), cell: (info) => <span className="block max-w-96 truncate font-mono text-xs" title={info.getValue()}>{info.getValue()}</span> }),
            column.accessor("ready", { header: tr("就绪"), cell: (info) => <StatusBadge status={info.getValue() ? tr("Ready") : tr("NotReady")} /> }),
            column.accessor("state", { header: tr("状态"), cell: (info) => <span>{info.getValue()}{info.row.original.reason ? ` · ${info.row.original.reason}` : ""}</span> }),
            column.accessor("restartCount", { header: tr("重启") }),
            column.accessor("cpuRequestMilli", { header: tr("CPU Request/Limit"), cell: (info) => <span className="text-xs">{formatCPU(info.getValue())} / {formatCPU(info.row.original.cpuLimitMilli)}</span> }),
            column.accessor("memoryRequestBytes", { header: tr("内存 Request/Limit"), cell: (info) => <span className="text-xs">{formatMemory(info.getValue())} / {formatMemory(info.row.original.memoryLimitBytes)}</span> }),
          ]} data={pod.containers} />
        </TabsContent>
        <TabsContent value="events"><ResourceEvents namespace={pod.namespace} objectKind="Pod" objectName={pod.name} /></TabsContent>
        <TabsContent value="yaml"><YamlPanel type="pod" name={pod.name} namespace={pod.namespace} height="64vh" /></TabsContent>
      </Tabs>
      <YamlDialog open={yamlOpen} onOpenChange={setYamlOpen} type="pod" name={pod.name} namespace={pod.namespace} />
      <DeleteResourceDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        resourceKind="Pod"
        name={pod.name}
        description={tr("Pod 将被删除；若由 Deployment/StatefulSet 等控制器管理，控制器会自动创建替代实例。")}
        onConfirm={async () => {
          await api.deletePod(pod.namespace, pod.name);
          await queryClient.invalidateQueries({ queryKey: ["pods"] });
          await queryClient.invalidateQueries({ queryKey: ["workloads"] });
          await navigate({ to: "/pods" });
        }}
      />
    </>
  );
}
