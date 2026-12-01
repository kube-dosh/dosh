import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { FileCode2, Network, Pencil, RadioTower, Trash2 } from "lucide-react";
import { api } from "@/api/client";
import type { ServiceEndpoint } from "@/api/types";
import { DataTable } from "@/components/data/data-table";
import { DetailItem } from "@/components/data/detail-item";
import { ErrorState, LoadingState } from "@/components/feedback/states";
import { StatusBadge } from "@/components/feedback/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { DeleteResourceDialog } from "@/components/resources/delete-resource-dialog";
import { YamlPanel } from "@/components/resources/yaml-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResourceEvents } from "@/features/events/resource-events";
import { ResourceRelationsPanel } from "@/features/resources/resource-relations-panel";
import { useCapabilities } from "@/features/auth/use-session";
import { DiagnoseButton } from "@/features/diagnostics/diagnose-button";
import { NetworkMetadataCard } from "@/features/network/network-detail-shared";
import { ServiceFormDialog } from "@/features/workloads/service-form-dialog";
import { PortForwardPanel } from "@/features/workloads/port-forward-panel";
import { resourceCapabilities } from "@/lib/capabilities";
import { formatDate } from "@/lib/utils";

const endpointColumn = createColumnHelper<ServiceEndpoint>();
const EMPTY_SELECTOR: Record<string, string> = {};
const serviceTabs = ["overview", "endpoints", "port-forward", "events", "yaml"] as const;
type ServiceTab = (typeof serviceTabs)[number];

function isServiceTab(value: string | undefined): value is ServiceTab {
  return serviceTabs.includes(value as ServiceTab);
}

export function ServiceDetailPage() {
  const params = useParams({ strict: false }) as { namespace: string; name: string };
  const search = useSearch({ from: "/app/network/services/$namespace/$name" });
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const tab = isServiceTab(search.tab) ? search.tab : "overview";
  const changeTab = (value: string) => {
    if (!isServiceTab(value)) return;
    void navigate({
      to: "/network/services/$namespace/$name",
      params,
      search: { ...search, tab: value === "overview" ? undefined : value },
      replace: true,
    });
  };
  const query = useQuery({
    queryKey: ["service", params.namespace, params.name],
    queryFn: () => api.service(params.namespace, params.name),
    refetchInterval: 20_000,
  });
  const capabilities = useCapabilities(params.namespace).data;
  const canPortForward = Boolean(capabilities?.podPortForward);
  const serviceCaps = resourceCapabilities(capabilities, "services");
  if (query.isLoading) return <LoadingState label={tr("正在加载 Service 详情")} className="min-h-[60vh]" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const service = query.data!;
  return (
    <>
      <PageHeader
        breadcrumb={<><Link to="/network" search={{ q: search.q, namespace: search.namespace, tab: "services" }} className="text-primary underline underline-offset-2">{tr("服务与路由")}</Link> / {service.namespace} / {service.name}</>}
        title={<span className="flex items-center gap-3"><Network className="h-5 w-5 text-muted-foreground" />{service.name}</span>}
        description={<span className="flex flex-wrap items-center gap-2"><Badge variant={service.headless ? "outline" : "secondary"}>{service.headless ? tr("Headless") : service.type}</Badge><StatusBadge status={service.endpointCount > 0 ? "Ready" : "NoReadyEndpoints"} /><span>{service.endpointCount} {tr("个就绪 Endpoint")}</span><span>·</span><span>{service.namespace}</span></span>}
        actions={<div className="flex flex-wrap items-center gap-2">
          <DiagnoseButton kind="service" namespace={service.namespace} name={service.name} />
          {serviceCaps.update ? <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}><Pencil className="h-4 w-4" />{tr("编辑")}</Button> : null}
          {canPortForward ? <Button variant="outline" size="sm" onClick={() => changeTab("port-forward")}><RadioTower className="h-4 w-4" />{tr("端口转发")}</Button> : null}
          {serviceCaps.delete ? <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}><Trash2 className="h-4 w-4" />{tr("删除")}</Button> : null}
        </div>}
      />
      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="overview">{tr("概览")}</TabsTrigger>
          <TabsTrigger value="endpoints">{tr("Endpoint (")}{service.endpoints.length})</TabsTrigger>
          <TabsTrigger value="port-forward"><RadioTower className="h-3.5 w-3.5" />{tr("端口转发")}</TabsTrigger>
          <TabsTrigger value="events">{tr("事件")}</TabsTrigger>
          <TabsTrigger value="yaml"><FileCode2 className="h-3.5 w-3.5" />YAML</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{tr("Service 信息")}</CardTitle></CardHeader>
              <CardContent><dl className="grid gap-5 sm:grid-cols-2">
                <DetailItem label={tr("名称")} value={service.name} mono />
                <DetailItem label={tr("命名空间")} value={service.namespace} />
                <DetailItem label={tr("类型")} value={service.headless ? "ClusterIP (Headless)" : service.type} />
                <DetailItem label={tr("ClusterIP")} value={service.headless ? tr("None（Headless）") : service.clusterIP} mono />
                <DetailItem label={tr("外部地址")} value={service.externalIP || "—"} mono />
                <DetailItem label={tr("ExternalName")} value={service.externalName || "—"} mono />
                <DetailItem label={tr("会话保持")} value={service.sessionAffinity || "None"} />
                <DetailItem label={tr("IP 族")} value={service.ipFamilies.join(", ") || "—"} />
                <DetailItem label={tr("IP 族策略")} value={service.ipFamilyPolicy || "—"} />
                <DetailItem label={tr("LoadBalancer Class")} value={service.loadBalancerClass || "—"} />
                <DetailItem label={tr("创建时间")} value={formatDate(service.createdAt)} />
              </dl>
                {service.headless ? <p className="mt-4 rounded-md border bg-muted/30 px-3 py-2 text-xs leading-5 text-muted-foreground">{tr("Headless Service 不分配 ClusterIP，也不经过 kube-proxy 负载均衡；DNS 直接返回匹配 Pod 的地址。它适合 StatefulSet、数据库等点对点发现，不适合直接作为外部入口。")}</p> : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>{tr("端口与 Selector")}</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  {service.ports.map((port) => (
                    <div key={`${port.name}-${port.protocol}-${port.port}`} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                      <span className="font-medium">{port.name || tr("未命名")}</span>
                      <span className="font-mono text-xs text-muted-foreground">{port.port} → {port.targetPort}/{port.protocol}{port.nodePort ? ` · NodePort ${port.nodePort}` : ""}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{tr("Selector")}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(service.selector || {}).map(([key, value]) => <Badge key={key} variant="outline" className="font-mono text-[11px]">{key}={value}</Badge>)}
                    {!Object.keys(service.selector || {}).length ? <span className="text-sm text-muted-foreground">{tr("无 Selector")}</span> : null}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="mt-4"><ResourceRelationsPanel reference={{ group: "", version: "v1", resource: "services" }} name={service.name} namespace={service.namespace} title={tr("流量拓扑与直接关系")} /></div>
          <div className="mt-4"><NetworkMetadataCard labels={service.labels} annotations={service.annotations} /></div>
        </TabsContent>
        <TabsContent value="endpoints">
          <DataTable
            columns={[
              endpointColumn.accessor("addresses", { header: tr("地址"), cell: (info) => <span className="font-mono text-xs">{info.getValue().join(", ")}</span> }),
              endpointColumn.accessor("ready", { header: tr("状态"), cell: (info) => <StatusBadge status={info.getValue() ? "Ready" : "NotReady"} /> }),
              endpointColumn.accessor("targetKind", { header: tr("目标类型"), cell: (info) => info.getValue() || "—" }),
              endpointColumn.accessor("targetName", { header: tr("目标资源"), cell: (info) => <span className="font-mono text-xs">{info.getValue() || "—"}</span> }),
              endpointColumn.accessor("targetNamespace", { header: tr("目标命名空间"), cell: (info) => info.getValue() || "—" }),
              endpointColumn.accessor("nodeName", { header: tr("节点"), cell: (info) => <span className="font-mono text-xs">{info.getValue() || "—"}</span> }),
            ]}
            data={service.endpoints}
            stickyFirstColumn={false}
            empty={tr("当前 Service 没有 EndpointSlice 地址")}
            pageSize={20}
          />
        </TabsContent>
        <TabsContent value="port-forward">
          <PortForwardPanel namespace={service.namespace} name={service.name} kind="service" canPortForward={canPortForward} ports={service.ports.map((item) => ({ port: item.port, protocol: item.protocol, label: item.name || tr("Service 端口 {{v0}}", { v0: item.port }) }))} />
        </TabsContent>
        <TabsContent value="events"><ResourceEvents namespace={service.namespace} objectKind="Service" objectName={service.name} /></TabsContent>
        <TabsContent value="yaml"><YamlPanel type="service" name={service.name} namespace={service.namespace} height="64vh" /></TabsContent>
      </Tabs>
      <ServiceFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        namespace={service.namespace}
        workloadName=""
        workloadSelector={EMPTY_SELECTOR}
        contextLabel={tr("编辑 Service 的访问类型、Selector 与端口")}
        service={service}
        onSaved={async () => { await query.refetch(); }}
      />
      <DeleteResourceDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        resourceKind="Service"
        name={service.name}
        description={tr("删除后 EndpointSlice 与访问入口将被移除，已有 Pod 不会受影响。")}
        onConfirm={async () => {
          await api.deleteService(service.namespace, service.name, service.resourceVersion);
          await navigate({ to: "/network", search: { ...search, tab: "services" } });
        }}
      />
    </>
  );
}
