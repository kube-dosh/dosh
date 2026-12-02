import { currentLocale, tr } from "@/lib/i18n";
import type {
  AccessReview,
  AccessTokenIssueInput,
  AutoscalerInput,
  AutoscalerSummary,
  AuditExportParams,
  AuditRecord,
  AuthConfig,
  Capabilities,
  ClusterConfiguration,
  ConfigMapDetail,
  ConfigMapCreateInput,
  ConfigMapSummary,
  ConfigMapUpdateInput,
  ConnectivityDiagnosis,
  ConnectivityRequest,
  ContainerRegistry,
  ContainerRegistryRepository,
  ContainerRegistryTag,
  ContainerRegistryUpsertInput,
  CronJobSuspendInput,
  DeploymentCreateInput,
  DeploymentPreview,
  Diagnosis,
  DisruptionBudgetInput,
  DisruptionBudgetSummary,
  EgressPreflight,
  EgressSettings,
  EgressSettingsUpdate,
  EventItem,
  GenericResourceDetail,
  GenericResourceMutationInput,
  GenericResourceSearch,
  GenericResourceSummary,
  GatewayAPIOverview,
  IngressDetail,
  IngressCreateInput,
  IngressClassSummary,
  IngressSummary,
  IngressUpdateInput,
  IssuedAccessToken,
  ImageReferenceResolution,
  HelmChartDetail,
  HelmChartOperation,
  HelmChartOperationInput,
  HelmChartPlan,
  HelmChartPlanInput,
  HelmChartRollbackInput,
  HelmChartSummary,
  HelmChartUninstallInput,
  HelmCacheCleanupResult,
  HelmCacheStats,
  HelmRepository,
  HelmRepositoryUpsertInput,
  HelmReleaseDetail,
  HelmReleaseDiff,
  HelmReleaseRollbackInput,
  HelmReleaseRollbackResult,
  HelmReleaseSummary,
  HelmReleaseUpgradePreview,
  HelmReleaseUpgradeRequest,
  HelmReleaseTestResult,
  HelmSupplyChainStatus,
  ListParams,
  ListResponse,
  NamespaceItem,
  NamespaceCreateInput,
  NamespaceDetail,
  NetworkPolicyOverview,
  NodeDetail,
  NodeDrainOptions,
  NodeDrainPlan,
  NodeDrainResult,
  NodeLabelUpdate,
  NodeSummary,
  NodeTaintUpdate,
  Overview,
  PersistentVolume,
  PersistentVolumeCreateInput,
  PersistentVolumeClaim,
  PersistentVolumeClaimCreateInput,
  PersistentVolumeClaimDetail,
  PersistentVolumeClaimUpdateInput,
  PersistentVolumeDetail,
  PersistentVolumeUpdateInput,
  PodDetail,
  PodEphemeralContainerInput,
  PodEphemeralContainerResult,
  PodSummary,
  PortForwardCreateInput,
  PortForwardSession,
  Problem,
  ResourceCapabilities,
  ResourceDiscovery,
  ResourceReference,
  ResourceRelations,
  ResourceSchema,
  SecretReveal,
  SecretSummary,
  SecretWriteInput,
  ServiceCreateInput,
  ServiceDetail,
  ServiceSummary,
  ServiceUpdateInput,
  SessionResponse,
  ServerCertificate,
  StorageCenter,
  StorageClass,
  StorageClassDetail,
  StorageClassWriteInput,
  StoragePreflight,
  StoragePreflightRequest,
  StorageVerification,
  StorageVerifyRequest,
  SystemInfo,
  TokenAccessReview,
  UpdateStatus,
  VolumeSnapshot,
  VolumeSnapshotCreateInput,
  VolumeSnapshotFeature,
  VerticalAutoscalerInput,
  VerticalAutoscalerSummary,
  UserPreferences,
  CronJobRunInput,
  WorkloadDetail,
  WorkloadCreateInput,
  WorkloadRolloutInput,
  WorkloadContainerConfigUpdateInput,
  WorkloadImageUpdateInput,
  WorkloadContainerInventory,
  WorkloadPodTemplate,
  WorkloadPodTemplateResult,
  WorkloadPodTemplateUpdateInput,
  WorkloadProbe,
  WorkloadRevision,
  WorkloadRollbackInput,
  WorkloadSummary,
  YAMLResource,
} from "./types";

export class ApiError extends Error {
  status: number;
  code: string;
  detail: string;
  requestId?: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, problem: Partial<Problem>) {
    super(localizedProblemMessage(problem, status));
    this.name = "ApiError";
    this.status = status;
    this.code = problem.code || "request_failed";
    this.detail = problem.message || "";
    this.requestId = problem.requestId;
    this.fieldErrors = problem.fieldErrors;
  }
}

const problemMessages: Record<string, string> = {
  unauthorized: tr("认证失败，请检查凭据或重新登录"),
  forbidden: tr("没有执行该操作的权限"),
  not_found: tr("资源不存在或已被删除"),
  conflict: tr("资源已发生变化，请刷新后重试"),
  already_exists: tr("资源已存在，请更换名称"),
  dependency_unavailable: tr("集群服务暂不可用，请稍后重试"),
  dependency_unauthorized: tr("镜像仓认证失败，请检查镜像仓凭证配置"),
  not_supported: tr("当前资源或操作不受支持"),
  rate_limited: tr("操作过于频繁，请稍后重试"),
  stale_cursor: tr("列表数据已更新，请刷新后重试"),
  internal_error: tr("服务端处理失败，请稍后重试"),
  request_failed: tr("请求失败，请稍后重试"),
};

function localizedProblemMessage(problem: Partial<Problem>, status: number): string {
  if (problem.code === "not_supported" && problem.message) return problem.message;
  if (problem.code && problemMessages[problem.code]) return problemMessages[problem.code];
  return problem.message || tr("请求失败（HTTP {{v0}}）", { v0: status });
}

let csrfToken = "";
const unauthorizedHandlers = new Set<() => void>();

export function setCSRFToken(token: string) {
  csrfToken = token;
}

export function onUnauthorized(handler: () => void): () => void {
  unauthorizedHandlers.add(handler);
  return () => {
    unauthorizedHandlers.delete(handler);
  };
}

function notifyUnauthorized(status: number, problem: Partial<Problem>) {
  if (status !== 401 || (problem.code && problem.code !== "unauthorized")) return;
  setCSRFToken("");
  unauthorizedHandlers.forEach((handler) => handler());
}

function query(params?: ListParams): string {
  if (!params) return "";
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const value = search.toString();
  return value ? `?${value}` : "";
}

function resourceBasePath(reference: ResourceReference): string {
  const group = reference.group || "_core";
  return `/api/v1/resources/${encodeURIComponent(group)}/${encodeURIComponent(reference.version)}/${encodeURIComponent(reference.resource)}`;
}

function list<T>(value: T[] | null | undefined): T[] {
  return value ?? [];
}

function record<T>(value: Record<string, T> | null | undefined): Record<string, T> {
  return value ?? {};
}

function normalizeList<T>(value: ListResponse<T>): ListResponse<T> {
  const items = list(value.items);
  const pageSize = value.meta?.pageSize ?? Math.max(items.length, 1);
  return {
    ...value,
    items,
    meta: value.meta ?? {
      total: items.length,
      totalKnown: true,
      page: 1,
      pageSize,
      totalPages: items.length ? 1 : 0,
      hasMore: false,
      warnings: [],
    },
  };
}

function normalizeOverview(value: Overview): Overview {
  return { ...value, recentEvents: list(value.recentEvents), warnings: list(value.warnings) };
}

function normalizeWorkloadDetail(value: WorkloadDetail): WorkloadDetail {
  const normalizeContainer = (container: WorkloadDetail["containers"][number]) => ({
    ...container,
    ports: list(container.ports),
    resources: container.resources ?? {
      cpuRequestMilli: 0, cpuLimitMilli: 0, memoryRequestBytes: 0, memoryLimitBytes: 0,
    },
    env: list(container.env).map((variable) => ({ ...variable, value: variable.value ?? "" })),
    volumeMounts: list(container.volumeMounts).map((mount) => ({ ...mount, readOnly: Boolean(mount.readOnly) })),
    livenessProbe: normalizeWorkloadProbe(container.livenessProbe),
    readinessProbe: normalizeWorkloadProbe(container.readinessProbe),
    startupProbe: normalizeWorkloadProbe(container.startupProbe),
  });
  return {
    ...value,
    images: list(value.images),
    conditions: list(value.conditions),
    selector: record(value.selector),
    pods: list(value.pods),
    volumes: list(value.volumes).map((volume) => ({ ...volume, readOnly: Boolean(volume.readOnly) })),
    containers: list(value.containers).map(normalizeContainer),
    initContainers: list(value.initContainers).map(normalizeContainer),
    replicaSets: list(value.replicaSets).map((replicaSet) => ({ ...replicaSet, images: list(replicaSet.images) })),
    batch: value.batch ? { ...value.batch, activeJobs: list(value.batch.activeJobs) } : undefined,
  };
}

function normalizeWorkloadProbe(probe: WorkloadProbe | undefined): WorkloadProbe | undefined {
  return probe ? { ...probe, command: list(probe.command) } : undefined;
}

function normalizePodDetail(value: PodDetail): PodDetail {
  return { ...value, containers: list(value.containers), conditions: list(value.conditions) };
}

function normalizeNodeDetail(value: NodeDetail): NodeDetail {
  return {
    ...value,
    roles: list(value.roles),
    conditions: list(value.conditions),
    taints: list(value.taints),
    labels: record(value.labels),
    annotations: record(value.annotations),
    pods: list(value.pods),
  };
}

function normalizeNamespaceDetail(value: NamespaceDetail): NamespaceDetail {
  return {
    ...value,
    resourceQuotas: list(value.resourceQuotas).map((quota) => ({
      ...quota,
      hard: record(quota.hard),
      used: record(quota.used),
    })),
    limitRanges: list(value.limitRanges).map((limitRange) => ({
      ...limitRange,
      limits: list(limitRange.limits).map((limit) => ({
        ...limit,
        min: record(limit.min),
        max: record(limit.max),
        default: record(limit.default),
        defaultRequest: record(limit.defaultRequest),
      })),
    })),
  };
}

function normalizeServiceDetail(value: ServiceDetail): ServiceDetail {
  return {
    ...value,
    ports: list(value.ports),
    ipFamilies: list(value.ipFamilies),
    endpoints: list(value.endpoints).map((endpoint) => ({ ...endpoint, addresses: list(endpoint.addresses) })),
  };
}

function normalizeIngressDetail(value: IngressDetail): IngressDetail {
  return {
    ...value,
    paths: list(value.paths),
    tlsHosts: list(value.tlsHosts),
    tls: list(value.tls).map((tls) => ({ ...tls, hosts: list(tls.hosts) })),
  };
}

function normalizeConfigMapDetail(value: ConfigMapDetail): ConfigMapDetail {
  return { ...value, keys: list(value.keys), data: record(value.data) };
}

function normalizeSecretReveal(value: SecretReveal): SecretReveal {
  return { ...value, keys: list(value.keys), data: record(value.data) };
}

function normalizeStorageClassDetail(value: StorageClassDetail): StorageClassDetail {
  return { ...value, mountOptions: list(value.mountOptions), parameters: record(value.parameters) };
}

function normalizePersistentVolumeDetail(value: PersistentVolumeDetail): PersistentVolumeDetail {
  return {
    ...value,
    accessModes: list(value.accessModes),
    mountOptions: list(value.mountOptions),
    impact: value.impact ? { ...value.impact, mounts: list(value.impact.mounts), warnings: list(value.impact.warnings) } : undefined,
  };
}

function normalizePersistentVolumeClaimDetail(value: PersistentVolumeClaimDetail): PersistentVolumeClaimDetail {
  return {
    ...value,
    accessModes: list(value.accessModes),
    conditions: list(value.conditions),
    impact: value.impact ? { ...value.impact, mounts: list(value.impact.mounts), warnings: list(value.impact.warnings) } : undefined,
  };
}

function normalizeServerCertificate(value: ServerCertificate): ServerCertificate {
  return { ...value, dnsNames: list(value.dnsNames), ipAddresses: list(value.ipAddresses) };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (method !== "GET" && method !== "HEAD" && csrfToken) headers.set("X-CSRF-Token", csrfToken);
  headers.set("Accept", "application/json");
  headers.set("Accept-Language", currentLocale());
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeout = window.setTimeout(abort, 30_000);
  if (init.signal?.aborted) controller.abort();
  init.signal?.addEventListener("abort", abort, { once: true });
  try {
    const response = await fetch(path, { ...init, headers, credentials: "same-origin", signal: controller.signal });
    if (!response.ok) {
      let problem: Partial<Problem> = {};
      try {
        problem = (await response.json()) as Problem;
      } catch {
        problem = { code: "request_failed", message: response.statusText };
      }
      notifyUnauthorized(response.status, problem);
      throw new ApiError(response.status, problem);
    }
    if (response.status === 204) return undefined as T;
    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError(response.status, { code: "invalid_response", message: tr("服务端响应格式无效") });
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (init.signal?.aborted) throw error;
    if (controller.signal.aborted) {
      throw new ApiError(0, { code: "request_timeout", message: tr("请求超时，请稍后重试") });
    }
    throw new ApiError(0, { code: "network_error", message: tr("网络连接失败，请检查网络后重试") });
  } finally {
    window.clearTimeout(timeout);
    init.signal?.removeEventListener("abort", abort);
  }
}

async function listRequest<T>(path: string): Promise<ListResponse<T>> {
  return normalizeList(await request<ListResponse<T>>(path));
}

async function download(path: string): Promise<{ blob: Blob; filename: string }> {
  const response = await fetch(path, { credentials: "same-origin", headers: { Accept: "text/csv, application/json", "Accept-Language": currentLocale() } });
  if (!response.ok) {
    let problem: Partial<Problem> = {};
    try {
      problem = (await response.json()) as Problem;
    } catch {
      problem = { code: "request_failed", message: response.statusText };
    }
    notifyUnauthorized(response.status, problem);
    throw new ApiError(response.status, problem);
  }
  const disposition = response.headers.get("Content-Disposition") ?? "";
  return {
    blob: await response.blob(),
    filename: /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? "dosh-audit-export",
  };
}

export const api = {
  authConfig: () => request<AuthConfig>("/api/v1/auth/config"),
  async login(username: string, password: string): Promise<SessionResponse> {
    const session = await request<SessionResponse>("/api/v1/session", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    setCSRFToken(session.csrfToken);
    return session;
  },
  async loginWithToken(token: string): Promise<SessionResponse> {
    const session = await request<SessionResponse>("/api/v1/session", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    setCSRFToken(session.csrfToken);
    return session;
  },
  async session(): Promise<SessionResponse> {
    const session = await request<SessionResponse>("/api/v1/session");
    setCSRFToken(session.csrfToken);
    return session;
  },
  async logout(): Promise<void> {
    await request<void>("/api/v1/session", { method: "DELETE" });
    setCSRFToken("");
  },
  capabilities: (namespace?: string) => request<Capabilities>(`/api/v1/capabilities${query({ namespace })}`),
  accessReview: (input: { verb: string; resource: string; apiGroup?: string; subresource?: string; namespace?: string; name?: string }) =>
    request<AccessReview>(`/api/v1/capabilities/review?${new URLSearchParams(Object.entries(input).filter((entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1])).map(([key, value]) => [key, value])).toString()}`),
  reviewAccessToken: (input: { token: string; verb: string; resource: string; apiGroup?: string; subresource?: string; namespace?: string; name?: string; rulesNamespace?: string }) =>
    request<TokenAccessReview>("/api/v1/access/tokens/review", { method: "POST", body: JSON.stringify(input) }),
  issueAccessToken: (input: AccessTokenIssueInput) =>
    request<IssuedAccessToken>("/api/v1/access/tokens", { method: "POST", body: JSON.stringify(input) }),
  cleanupAccessTokens: (namespace: string) =>
    request<{ deleted: number }>("/api/v1/access/tokens/cleanup", { method: "POST", body: JSON.stringify({ namespace }) }),
  overview: async () => normalizeOverview(await request<Overview>("/api/v1/overview")),
  systemInfo: () => request<SystemInfo>("/api/v1/system/info"),
  systemUpdate: () => request<UpdateStatus>("/api/v1/system/update"),
  checkSystemUpdate: () => request<UpdateStatus>("/api/v1/system/update/check", { method: "POST" }),
  systemEgress: () => request<EgressSettings>("/api/v1/system/egress"),
  preflightSystemEgress: (input: EgressSettingsUpdate) =>
    request<EgressPreflight>("/api/v1/system/egress/preflight", { method: "POST", body: JSON.stringify(input) }),
  updateSystemEgress: (input: EgressSettingsUpdate) =>
    request<EgressSettings>("/api/v1/system/egress", { method: "PUT", body: JSON.stringify(input) }),
  clusterConfiguration: async () => {
    const configuration = await request<ClusterConfiguration>("/api/v1/cluster/config");
    return {
      ...configuration,
      nodeCIDRs: list(configuration.nodeCIDRs).map((node) => ({ ...node, podCIDRs: list(node.podCIDRs) })),
      warnings: list(configuration.warnings),
    };
  },
  auditEvents: (params?: ListParams) => listRequest<AuditRecord>(`/api/v1/audit-events${query(params)}`),
  auditActions: async () => {
    const value = await request<{ items?: string[] }>("/api/v1/audit-events/actions");
    return list(value.items);
  },
  exportAuditEvents: (params: AuditExportParams) => download(`/api/v1/audit-events/export${query({ namespace: params.namespace, q: params.q, action: params.action, result: params.result, format: params.format })}`),
  nodes: (params?: ListParams) => listRequest<NodeSummary>(`/api/v1/nodes${query(params)}`),
  node: async (name: string) => normalizeNodeDetail(await request<NodeDetail>(`/api/v1/nodes/${encodeURIComponent(name)}`)),
  diagnose: (kind: string, name: string, namespace?: string) => request<Diagnosis>(
    `/api/v1/diagnostics/${encodeURIComponent(kind)}${namespace ? `/${encodeURIComponent(namespace)}` : ""}/${encodeURIComponent(name)}`,
  ),
  cordonNode: (name: string) => request<NodeSummary>(`/api/v1/nodes/${encodeURIComponent(name)}/cordon`, { method: "POST" }),
  uncordonNode: (name: string) => request<NodeSummary>(`/api/v1/nodes/${encodeURIComponent(name)}/uncordon`, { method: "POST" }),
  nodeDrainPlan: (name: string, options: { ignoreDaemonSets: boolean; force: boolean }) =>
    request<NodeDrainPlan>(`/api/v1/nodes/${encodeURIComponent(name)}/drain-plan?${new URLSearchParams({
      ignoreDaemonSets: String(options.ignoreDaemonSets),
      force: String(options.force),
    }).toString()}`),
  drainNode: (name: string, input: NodeDrainOptions) =>
    request<NodeDrainResult>(`/api/v1/nodes/${encodeURIComponent(name)}/drain`, { method: "POST", body: JSON.stringify(input) }),
  setNodeLabels: async (name: string, input: NodeLabelUpdate) =>
    normalizeNodeDetail(await request<NodeDetail>(`/api/v1/nodes/${encodeURIComponent(name)}/labels`, { method: "PUT", body: JSON.stringify(input) })),
  setNodeTaints: async (name: string, input: NodeTaintUpdate) =>
    normalizeNodeDetail(await request<NodeDetail>(`/api/v1/nodes/${encodeURIComponent(name)}/taints`, { method: "PUT", body: JSON.stringify(input) })),
  namespaces: (params?: ListParams) => listRequest<NamespaceItem>(`/api/v1/namespaces${query(params)}`),
  createNamespace: (input: NamespaceCreateInput) =>
    request<NamespaceItem>("/api/v1/namespaces", { method: "POST", body: JSON.stringify(input) }),
  namespace: async (name: string) => normalizeNamespaceDetail(await request<NamespaceDetail>(`/api/v1/namespaces/${encodeURIComponent(name)}`)),
  deleteNamespace: (name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/namespaces/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, {
      method: "DELETE",
    }),
  workloads: (params?: ListParams) => listRequest<WorkloadSummary>(`/api/v1/workloads${query(params)}`),
  workload: async (kind: string, namespace: string, name: string) =>
    normalizeWorkloadDetail(await request<WorkloadDetail>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`)),
  createDeployment: (input: DeploymentCreateInput) =>
    request<WorkloadSummary>("/api/v1/workloads/deployments", { method: "POST", body: JSON.stringify(input) }),
  previewDeployment: (input: DeploymentCreateInput) =>
    request<DeploymentPreview>("/api/v1/workloads/deployments/preview", { method: "POST", body: JSON.stringify(input) }),
  createWorkload: (input: WorkloadCreateInput) =>
    request<WorkloadSummary>("/api/v1/workloads/create", { method: "POST", body: JSON.stringify(input) }),
  previewWorkload: (input: WorkloadCreateInput) =>
    request<DeploymentPreview>("/api/v1/workloads/create/preview", { method: "POST", body: JSON.stringify(input) }),
  runCronJobOnce: (namespace: string, name: string, input: CronJobRunInput = {}) =>
    request<WorkloadSummary>(`/api/v1/workloads/cronjob/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/run`, { method: "POST", body: JSON.stringify(input) }),
  updateWorkloadRollout: (kind: string, namespace: string, name: string, input: WorkloadRolloutInput) =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/rollout`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  autoscalers: (namespace: string, params?: ListParams) =>
    listRequest<AutoscalerSummary>(`/api/v1/resilience/autoscalers${query({ ...params, namespace })}`),
  upsertAutoscaler: (input: AutoscalerInput) =>
    request<AutoscalerSummary>(input.resourceVersion
      ? `/api/v1/resilience/autoscalers/${encodeURIComponent(input.namespace)}/${encodeURIComponent(input.name)}`
      : "/api/v1/resilience/autoscalers", {
      method: input.resourceVersion ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
  deleteAutoscaler: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/resilience/autoscalers/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  disruptionBudgets: (namespace: string, params?: ListParams) =>
    listRequest<DisruptionBudgetSummary>(`/api/v1/resilience/disruption-budgets${query({ ...params, namespace })}`),
  upsertDisruptionBudget: (input: DisruptionBudgetInput) =>
    request<DisruptionBudgetSummary>(input.resourceVersion
      ? `/api/v1/resilience/disruption-budgets/${encodeURIComponent(input.namespace)}/${encodeURIComponent(input.name)}`
      : "/api/v1/resilience/disruption-budgets", {
      method: input.resourceVersion ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
  deleteDisruptionBudget: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/resilience/disruption-budgets/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  verticalAutoscalers: (namespace: string, params?: ListParams) =>
    listRequest<VerticalAutoscalerSummary>(`/api/v1/resilience/verticalpodautoscalers${query({ ...params, namespace })}`),
  upsertVerticalAutoscaler: (input: VerticalAutoscalerInput) =>
    request<VerticalAutoscalerSummary>(input.resourceVersion
      ? `/api/v1/resilience/verticalpodautoscalers/${encodeURIComponent(input.namespace)}/${encodeURIComponent(input.name)}`
      : "/api/v1/resilience/verticalpodautoscalers", {
      method: input.resourceVersion ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
  deleteVerticalAutoscaler: (namespace: string, name: string, resourceVersion: string) =>
    request<{ status: string }>(`/api/v1/resilience/verticalpodautoscalers/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}?resourceVersion=${encodeURIComponent(resourceVersion)}`, { method: "DELETE" }),
  scaleWorkload: (kind: string, namespace: string, name: string, replicas: number) =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/scale`, {
      method: "POST",
      body: JSON.stringify({ replicas }),
    }),
  restartWorkload: (kind: string, namespace: string, name: string) =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/restart`, { method: "POST" }),
  updateWorkloadImage: (kind: string, namespace: string, name: string, input: WorkloadImageUpdateInput) =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/image`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  workloadPodTemplate: (kind: string, namespace: string, name: string) =>
    request<WorkloadPodTemplate>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/pod-template`),
  updateWorkloadPodTemplate: (kind: string, namespace: string, name: string, input: WorkloadPodTemplateUpdateInput) =>
    request<WorkloadPodTemplateResult>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/pod-template`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  workloadContainerInventory: (kind: string, namespace: string, name: string) =>
    request<WorkloadContainerInventory>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/containers`),
  workloadRevisions: async (kind: string, namespace: string, name: string) => {
    const value = await request<{ items?: WorkloadRevision[] }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/revisions`);
    return list(value.items);
  },
  rollbackWorkload: (kind: string, namespace: string, name: string, input: WorkloadRollbackInput) =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/rollback`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateWorkloadContainerConfig: (kind: string, namespace: string, name: string, container: string, input: WorkloadContainerConfigUpdateInput) =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/containers/${encodeURIComponent(container)}/config`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  setCronJobSuspend: (kind: string, namespace: string, name: string, input: CronJobSuspendInput) =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/suspend`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  deleteWorkload: (kind: string, namespace: string, name: string, propagation = "Background") =>
    request<{ status: string }>(`/api/v1/workloads/${kind}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}?propagation=${encodeURIComponent(propagation)}`, {
      method: "DELETE",
    }),
  pods: (params?: ListParams) => listRequest<PodSummary>(`/api/v1/pods${query(params)}`),
  serviceTunnelTargets: (namespace: string, name: string) =>
    listRequest<PodSummary>(`/api/v1/services/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/tunnel-targets`),
  pod: async (namespace: string, name: string) => normalizePodDetail(await request<PodDetail>(`/api/v1/pods/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`)),
  createPodTunnel: (namespace: string, name: string, input: PortForwardCreateInput) =>
    request<PortForwardSession>(`/api/v1/pods/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/tunnels`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  createServiceTunnel: (namespace: string, name: string, input: PortForwardCreateInput) =>
    request<PortForwardSession>(`/api/v1/services/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/tunnels`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  closeTunnel: (id: string) => request<void>(`/api/v1/tunnels/${encodeURIComponent(id)}`, { method: "DELETE" }),
  listTunnels: () => listRequest<PortForwardSession>("/api/v1/tunnels"),
  closeAllTunnels: () => request<{ closed: number }>("/api/v1/tunnels", { method: "DELETE" }),
  createPodEphemeralContainer: (namespace: string, name: string, input: PodEphemeralContainerInput) =>
    request<PodEphemeralContainerResult>(`/api/v1/pods/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/ephemeral-containers`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  helmRepositories: async () => {
    const value = await request<{ items?: HelmRepository[] }>("/api/v1/helm/repositories");
    return list(value.items);
  },
  createHelmRepository: (input: HelmRepositoryUpsertInput) =>
    request<HelmRepository>("/api/v1/helm/repositories", { method: "POST", body: JSON.stringify(input) }),
  updateHelmRepository: (id: string, input: HelmRepositoryUpsertInput) =>
    request<HelmRepository>(`/api/v1/helm/repositories/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteHelmRepository: (id: string, revision?: string) =>
    request<{ status: string }>(`/api/v1/helm/repositories/${encodeURIComponent(id)}${revision ? `?revision=${encodeURIComponent(revision)}` : ""}`, { method: "DELETE" }),
  syncHelmRepository: (id: string) =>
    request<HelmRepository>(`/api/v1/helm/repositories/${encodeURIComponent(id)}/sync`, { method: "POST" }),
  helmCacheStats: () => request<HelmCacheStats>("/api/v1/helm/cache"),
  cleanupHelmCache: () => request<HelmCacheCleanupResult>("/api/v1/helm/cache/cleanup", { method: "POST" }),
  helmCharts: async (params: { repositoryId?: string; q?: string } = {}) => {
    const search = new URLSearchParams();
    if (params.repositoryId) search.set("repositoryId", params.repositoryId);
    if (params.q) search.set("q", params.q);
    const suffix = search.toString();
    const value = await request<{ items?: HelmChartSummary[]; warnings?: string[] }>(`/api/v1/helm/charts${suffix ? `?${suffix}` : ""}`);
    return { items: list(value.items), warnings: list(value.warnings) };
  },
  helmChart: (repositoryId: string, chartName: string) =>
    request<HelmChartDetail>(`/api/v1/helm/charts/${encodeURIComponent(repositoryId)}/${encodeURIComponent(chartName)}`),
  syncHelmChart: (repositoryId: string, chartName: string) =>
    request<HelmChartDetail>(`/api/v1/helm/charts/${encodeURIComponent(repositoryId)}/${encodeURIComponent(chartName)}/sync`, { method: "POST" }),
  verifyHelmChartSupplyChain: (repositoryId: string, chartName: string, version: string) =>
    request<HelmSupplyChainStatus>(`/api/v1/helm/charts/${encodeURIComponent(repositoryId)}/${encodeURIComponent(chartName)}/supply-chain?${new URLSearchParams({ version })}`),
  planHelmChart: (input: HelmChartPlanInput) =>
    request<HelmChartPlan>("/api/v1/helm/charts/plan", { method: "POST", body: JSON.stringify(input) }),
  installHelmChart: (input: HelmChartOperationInput) =>
    request<HelmChartOperation>("/api/v1/helm/charts/install", { method: "POST", body: JSON.stringify(input) }),
  upgradeHelmChart: (input: HelmChartOperationInput) =>
    request<HelmChartOperation>("/api/v1/helm/charts/upgrade", { method: "POST", body: JSON.stringify(input) }),
  uninstallHelmChart: (input: HelmChartUninstallInput) =>
    request<HelmChartOperation>("/api/v1/helm/charts/uninstall", { method: "POST", body: JSON.stringify(input) }),
  rollbackHelmChart: (input: HelmChartRollbackInput) =>
    request<HelmChartOperation>("/api/v1/helm/charts/rollback", { method: "POST", body: JSON.stringify(input) }),
  helmChartOperation: (id: string) =>
    request<HelmChartOperation>(`/api/v1/helm/operations/${encodeURIComponent(id)}`),
  helmChartOperations: async (params: { status?: string; namespace?: string; releaseName?: string; limit?: number } = {}) => {
    const value = await request<{ items?: HelmChartOperation[] }>(`/api/v1/helm/operations${query(params)}`);
    return list(value.items);
  },
  cancelHelmChartOperation: (id: string) =>
    request<HelmChartOperation>(`/api/v1/helm/operations/${encodeURIComponent(id)}/cancel`, { method: "POST" }),
  helmReleases: async (namespace: string) => {
    const value = await request<{ items?: HelmReleaseSummary[]; warnings?: string[] }>(`/api/v1/helm/releases${query({ namespace })}`);
    return { items: list(value.items), warnings: list(value.warnings) };
  },
  helmRelease: async (namespace: string, name: string) => {
    const value = await request<HelmReleaseDetail>(`/api/v1/helm/releases/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`);
    return { ...value, history: list(value.history), warnings: list(value.warnings) };
  },
  helmReleaseDiff: async (namespace: string, name: string, from: number, to: number) => {
    const value = await request<HelmReleaseDiff>(`/api/v1/helm/releases/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/diff?${new URLSearchParams({ from: String(from), to: String(to) })}`);
    return { ...value, warnings: list(value.warnings) };
  },
  rollbackHelmRelease: async (namespace: string, name: string, input: HelmReleaseRollbackInput) => {
    const value = await request<HelmReleaseRollbackResult>(`/api/v1/helm/releases/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/rollback`, { method: "POST", body: JSON.stringify(input) });
    return { ...value, warnings: list(value.warnings) };
  },
  previewHelmReleaseUpgrade: async (namespace: string, name: string, input: HelmReleaseUpgradeRequest) => {
    const value = await request<HelmReleaseUpgradePreview>(`/api/v1/helm/releases/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/upgrade/preview`, { method: "POST", body: JSON.stringify(input) });
    return { ...value, warnings: list(value.warnings) };
  },
  upgradeHelmRelease: async (namespace: string, name: string, input: HelmReleaseUpgradeRequest) => {
    const value = await request<HelmChartOperation>(`/api/v1/helm/releases/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/upgrade`, { method: "POST", body: JSON.stringify(input) });
    return { ...value, warnings: list(value.warnings), resources: list(value.resources) };
  },
  testHelmRelease: async (namespace: string, name: string) => {
    const value = await request<HelmReleaseTestResult>(`/api/v1/helm/releases/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/test`, { method: "POST" });
    return { ...value, hooks: list(value.hooks), warnings: list(value.warnings) };
  },
  deletePod: (namespace: string, name: string) =>
    request<{ status: string }>(`/api/v1/pods/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`, { method: "DELETE" }),
  events: (params?: ListParams) => listRequest<EventItem>(`/api/v1/events${query(params)}`),
  services: (params?: ListParams) => listRequest<ServiceSummary>(`/api/v1/services${query(params)}`),
  service: async (namespace: string, name: string) => normalizeServiceDetail(await request<ServiceDetail>(`/api/v1/services/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`)),
  createService: async (input: ServiceCreateInput) => normalizeServiceDetail(await request<ServiceDetail>("/api/v1/services", {
    method: "POST",
    body: JSON.stringify(input),
  })),
  updateService: async (namespace: string, name: string, input: ServiceUpdateInput) => normalizeServiceDetail(await request<ServiceDetail>(`/api/v1/services/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })),
  deleteService: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/services/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, {
      method: "DELETE",
    }),
  ingresses: (params?: ListParams) => listRequest<IngressSummary>(`/api/v1/ingresses${query(params)}`),
  ingress: async (namespace: string, name: string) => normalizeIngressDetail(await request<IngressDetail>(`/api/v1/ingresses/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`)),
  createIngress: async (input: IngressCreateInput) => normalizeIngressDetail(await request<IngressDetail>("/api/v1/ingresses", {
    method: "POST",
    body: JSON.stringify(input),
  })),
  updateIngress: async (namespace: string, name: string, input: IngressUpdateInput) => normalizeIngressDetail(await request<IngressDetail>(`/api/v1/ingresses/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })),
  deleteIngress: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/ingresses/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  ingressClasses: (params?: ListParams) => listRequest<IngressClassSummary>(`/api/v1/ingressclasses${query(params)}`),
  gatewayAPI: (params?: { namespace?: string; q?: string }) => request<GatewayAPIOverview>(`/api/v1/network/gateway-api${query(params)}`),
  networkPolicies: (params?: { namespace?: string; q?: string }) => {
    const value = request<NetworkPolicyOverview>(`/api/v1/network/policies${query(params)}`);
    return value.then((overview) => ({ ...overview, items: list(overview.items), warnings: list(overview.warnings) }));
  },
  connectivityDiagnosis: (params: ConnectivityRequest) => {
    const search = new URLSearchParams({
      sourceNamespace: params.sourceNamespace,
      sourcePod: params.sourcePod,
      destinationNamespace: params.destinationNamespace,
      destinationService: params.destinationService,
      port: String(params.port),
      protocol: params.protocol,
    });
    return request<ConnectivityDiagnosis>(`/api/v1/network/connectivity?${search.toString()}`);
  },
  configmaps: (params?: ListParams) => listRequest<ConfigMapSummary>(`/api/v1/configmaps${query(params)}`),
  configmap: async (namespace: string, name: string) => normalizeConfigMapDetail(await request<ConfigMapDetail>(`/api/v1/configmaps/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`)),
  createConfigMap: async (input: ConfigMapCreateInput) => normalizeConfigMapDetail(await request<ConfigMapDetail>("/api/v1/configmaps", {
    method: "POST",
    body: JSON.stringify(input),
  })),
  updateConfigMap: async (namespace: string, name: string, input: ConfigMapUpdateInput) => normalizeConfigMapDetail(await request<ConfigMapDetail>(`/api/v1/configmaps/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })),
  deleteConfigMap: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/configmaps/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  serverCertificate: async () => normalizeServerCertificate(await request<ServerCertificate>("/api/v1/certificate")),
  reloadServerCertificate: async () => normalizeServerCertificate(await request<ServerCertificate>("/api/v1/certificate/reload", { method: "POST" })),
  secrets: (params?: ListParams) => listRequest<SecretSummary>(`/api/v1/secrets${query(params)}`),
  revealSecret: async (namespace: string, name: string) =>
    normalizeSecretReveal(await request<SecretReveal>(`/api/v1/secrets/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/reveal`, { method: "POST" })),
  createSecret: (input: SecretWriteInput) => request<SecretSummary>("/api/v1/secrets", { method: "POST", body: JSON.stringify(input) }),
  updateSecret: (namespace: string, name: string, input: SecretWriteInput) =>
    request<SecretSummary>(`/api/v1/secrets/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteSecret: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/secrets/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  storageCenter: async (): Promise<StorageCenter> => {
    const value = await request<StorageCenter>("/api/v1/storage/center");
    return { ...value, catalog: list(value.catalog), integrations: list(value.integrations), diagnostics: list(value.diagnostics), warnings: list(value.warnings) };
  },
  storagePreflight: async (input: StoragePreflightRequest): Promise<StoragePreflight> => {
    const value = await request<StoragePreflight>("/api/v1/storage/center/preflight", { method: "POST", body: JSON.stringify(input) });
    return { ...value, checks: list(value.checks), warnings: list(value.warnings) };
  },
  verifyStorage: async (input: StorageVerifyRequest): Promise<StorageVerification> => {
    const value = await request<StorageVerification>("/api/v1/storage/center/verify", { method: "POST", body: JSON.stringify(input) });
    return { ...value, checks: list(value.checks), warnings: list(value.warnings) };
  },
  storageclasses: (params?: ListParams) => listRequest<StorageClass>(`/api/v1/storageclasses${query(params)}`),
  storageclass: async (name: string) => normalizeStorageClassDetail(await request<StorageClassDetail>(`/api/v1/storageclasses/${encodeURIComponent(name)}`)),
  createStorageClass: async (input: StorageClassWriteInput) => normalizeStorageClassDetail(await request<StorageClassDetail>("/api/v1/storageclasses", { method: "POST", body: JSON.stringify(input) })),
  updateStorageClass: async (name: string, input: StorageClassWriteInput) => normalizeStorageClassDetail(await request<StorageClassDetail>(`/api/v1/storageclasses/${encodeURIComponent(name)}`, { method: "PUT", body: JSON.stringify(input) })),
  deleteStorageClass: (name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/storageclasses/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  persistentvolumes: (params?: ListParams) => listRequest<PersistentVolume>(`/api/v1/persistentvolumes${query(params)}`),
  persistentvolume: async (name: string) => normalizePersistentVolumeDetail(await request<PersistentVolumeDetail>(`/api/v1/persistentvolumes/${encodeURIComponent(name)}`)),
  createPersistentVolume: async (input: PersistentVolumeCreateInput) => normalizePersistentVolumeDetail(await request<PersistentVolumeDetail>("/api/v1/persistentvolumes", { method: "POST", body: JSON.stringify(input) })),
  updatePersistentVolume: async (name: string, input: PersistentVolumeUpdateInput) => normalizePersistentVolumeDetail(await request<PersistentVolumeDetail>(`/api/v1/persistentvolumes/${encodeURIComponent(name)}`, { method: "PUT", body: JSON.stringify(input) })),
  deletePersistentVolume: (name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/persistentvolumes/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  persistentvolumeclaims: (params?: ListParams) =>
    listRequest<PersistentVolumeClaim>(`/api/v1/persistentvolumeclaims${query(params)}`),
  persistentvolumeclaim: async (namespace: string, name: string) =>
    normalizePersistentVolumeClaimDetail(await request<PersistentVolumeClaimDetail>(`/api/v1/persistentvolumeclaims/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`)),
  createPersistentVolumeClaim: async (input: PersistentVolumeClaimCreateInput) =>
    normalizePersistentVolumeClaimDetail(await request<PersistentVolumeClaimDetail>("/api/v1/persistentvolumeclaims", { method: "POST", body: JSON.stringify(input) })),
  updatePersistentVolumeClaim: async (namespace: string, name: string, input: PersistentVolumeClaimUpdateInput) =>
    normalizePersistentVolumeClaimDetail(await request<PersistentVolumeClaimDetail>(`/api/v1/persistentvolumeclaims/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`, { method: "PUT", body: JSON.stringify(input) })),
  deletePersistentVolumeClaim: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/persistentvolumeclaims/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  volumeSnapshotFeature: () => request<VolumeSnapshotFeature>("/api/v1/volume-snapshots/feature"),
  volumeSnapshots: (params?: ListParams) => listRequest<VolumeSnapshot>(`/api/v1/volume-snapshots${query(params)}`),
  createVolumeSnapshot: (input: VolumeSnapshotCreateInput) => request<VolumeSnapshot>("/api/v1/volume-snapshots", { method: "POST", body: JSON.stringify(input) }),
  deleteVolumeSnapshot: (namespace: string, name: string, resourceVersion?: string) =>
    request<{ status: string }>(`/api/v1/volume-snapshots/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}${resourceVersion ? `?resourceVersion=${encodeURIComponent(resourceVersion)}` : ""}`, { method: "DELETE" }),
  yaml: (type: string, name: string, namespace?: string) =>
    request<YAMLResource>(`/api/v1/yaml?${new URLSearchParams({ type, name, ...(namespace ? { namespace } : {}) }).toString()}`),
  resourceDiscovery: async (namespace?: string) => {
    const value = await request<ResourceDiscovery>(`/api/v1/resources/discovery${query({ namespace })}`);
    return { ...value, items: list(value.items), warnings: list(value.warnings) };
  },
  resources: (reference: ResourceReference, params?: ListParams) =>
    listRequest<GenericResourceSummary>(`${resourceBasePath(reference)}${query(params)}`),
  resourceSearch: async (q: string, namespace?: string, limit = 20) => {
    const params = new URLSearchParams({ q, limit: String(limit) });
    if (namespace) params.set("namespace", namespace);
    const value = await request<GenericResourceSearch>(`/api/v1/resources/search?${params.toString()}`);
    return { ...value, items: list(value.items), warnings: list(value.warnings) };
  },
  resource: async (reference: ResourceReference, name: string, namespace?: string) => {
    const value = await request<GenericResourceDetail>(`${resourceBasePath(reference)}/${encodeURIComponent(name)}${query({ namespace })}`);
    return { ...value, object: value.object ?? {}, yaml: value.yaml ?? "", warnings: list(value.warnings) };
  },
  resourceRelations: async (reference: ResourceReference, name: string, namespace?: string) => {
    const value = await request<ResourceRelations>(`${resourceBasePath(reference)}/${encodeURIComponent(name)}/relations${query({ namespace })}`);
    return { ...value, items: list(value.items), warnings: list(value.warnings) };
  },
  preferences: async () => {
    const value = await request<UserPreferences>("/api/v1/preferences");
    return { ...value, favorites: list(value.favorites), recent: list(value.recent), savedViews: record(value.savedViews), hiddenColumns: record(value.hiddenColumns) };
  },
  savePreferences: (preferences: UserPreferences, options?: { signal?: AbortSignal }) =>
    request<UserPreferences>("/api/v1/preferences", { method: "PUT", body: JSON.stringify(preferences), signal: options?.signal }),
  containerRegistries: async () => {
    const value = await request<{ items?: ContainerRegistry[] }>("/api/v1/container-registries");
    return list(value.items);
  },
  createContainerRegistry: (input: ContainerRegistryUpsertInput) =>
    request<ContainerRegistry>("/api/v1/container-registries", { method: "POST", body: JSON.stringify(input) }),
  updateContainerRegistry: (id: string, input: ContainerRegistryUpsertInput) =>
    request<ContainerRegistry>(`/api/v1/container-registries/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteContainerRegistry: (id: string, revision?: string) =>
    request<{ status: string }>(`/api/v1/container-registries/${encodeURIComponent(id)}${revision ? `?revision=${encodeURIComponent(revision)}` : ""}`, { method: "DELETE" }),
  testContainerRegistry: (id: string) =>
    request<ContainerRegistry>(`/api/v1/container-registries/${encodeURIComponent(id)}/test`, { method: "POST" }),
  containerRegistryRepositories: (id: string, params?: ListParams) =>
    listRequest<ContainerRegistryRepository>(`/api/v1/container-registries/${encodeURIComponent(id)}/repositories${query(params)}`),
  containerRegistryTags: (id: string, repository: string, params?: ListParams) => {
    const existing = query(params);
    return listRequest<ContainerRegistryTag>(`/api/v1/container-registries/${encodeURIComponent(id)}/tags${existing}${existing ? "&" : "?"}repository=${encodeURIComponent(repository)}`);
  },
  resolveContainerRegistryImage: (image: string) =>
    request<ImageReferenceResolution>(`/api/v1/container-registries/resolve?image=${encodeURIComponent(image)}`),
  genericResourceCapabilities: (reference: ResourceReference, namespace?: string) =>
    request<ResourceCapabilities>(`/api/v1/resources/capabilities?${new URLSearchParams({
      group: reference.group, version: reference.version, resource: reference.resource, ...(namespace ? { namespace } : {}),
    }).toString()}`),
  resourceSchema: (reference: ResourceReference) =>
    request<ResourceSchema>(`/api/v1/resources/schema?${new URLSearchParams({
      group: reference.group, version: reference.version, resource: reference.resource,
    }).toString()}`),
  createGenericResource: async (reference: ResourceReference, input: GenericResourceMutationInput) => {
    const value = await request<GenericResourceDetail>(resourceBasePath(reference), { method: "POST", body: JSON.stringify(input) });
    return { ...value, object: value.object ?? {}, yaml: value.yaml ?? "", warnings: list(value.warnings) };
  },
  updateGenericResource: async (reference: ResourceReference, name: string, input: GenericResourceMutationInput) => {
    const value = await request<GenericResourceDetail>(`${resourceBasePath(reference)}/${encodeURIComponent(name)}`, { method: "PUT", body: JSON.stringify(input) });
    return { ...value, object: value.object ?? {}, yaml: value.yaml ?? "", warnings: list(value.warnings) };
  },
  deleteGenericResource: (reference: ResourceReference, name: string, namespace?: string, resourceVersion?: string, propagation = "Background", confirmation?: string) => {
    const params = new URLSearchParams();
    if (namespace) params.set("namespace", namespace);
    if (resourceVersion) params.set("resourceVersion", resourceVersion);
    params.set("propagation", propagation);
    if (confirmation) params.set("confirmation", confirmation);
    return request<{ status: string }>(`${resourceBasePath(reference)}/${encodeURIComponent(name)}?${params.toString()}`, { method: "DELETE" });
  },
  applyYAML: (yaml: string, resourceVersion?: string, dryRun = false) =>
    request<YAMLResource>("/api/v1/yaml/apply", {
      method: "POST",
      body: JSON.stringify({ yaml, resourceVersion, dryRun }),
    }),
};

export async function streamLogs(
  namespace: string,
  name: string,
  options: { container?: string; tailLines?: number; follow?: boolean; previous?: boolean; timestamps?: boolean; sinceSeconds?: number; signal?: AbortSignal } = {},
): Promise<ReadableStreamDefaultReader<Uint8Array>> {
  const params = new URLSearchParams();
  if (options.container) params.set("container", options.container);
  if (options.tailLines) params.set("tailLines", String(options.tailLines));
  if (options.follow) params.set("follow", "true");
  if (options.previous) params.set("previous", "true");
  if (options.timestamps) params.set("timestamps", "true");
  if (options.sinceSeconds) params.set("sinceSeconds", String(options.sinceSeconds));
  const response = await fetch(`/api/v1/pods/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/logs?${params}`, {
    credentials: "same-origin",
    signal: options.signal,
  });
  if (!response.ok || !response.body) {
    let problem: Partial<Problem> = {};
    try { problem = (await response.json()) as Problem; } catch { /* noop */ }
    notifyUnauthorized(response.status, problem);
    throw new ApiError(response.status, problem);
  }
  return response.body.getReader();
}

export async function streamWorkloadLogs(
  kind: string,
  namespace: string,
  name: string,
  options: { container?: string; tailLines?: number; follow?: boolean; previous?: boolean; timestamps?: boolean; sinceSeconds?: number; signal?: AbortSignal } = {},
): Promise<ReadableStreamDefaultReader<Uint8Array>> {
  const params = new URLSearchParams();
  if (options.container) params.set("container", options.container);
  if (options.tailLines) params.set("tailLines", String(options.tailLines));
  if (options.follow) params.set("follow", "true");
  if (options.previous) params.set("previous", "true");
  if (options.timestamps) params.set("timestamps", "true");
  if (options.sinceSeconds) params.set("sinceSeconds", String(options.sinceSeconds));
  const response = await fetch(`/api/v1/workloads/${encodeURIComponent(kind)}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}/logs?${params}`, {
    credentials: "same-origin",
    signal: options.signal,
  });
  if (!response.ok || !response.body) {
    let problem: Partial<Problem> = {};
    try { problem = (await response.json()) as Problem; } catch { /* noop */ }
    notifyUnauthorized(response.status, problem);
    throw new ApiError(response.status, problem);
  }
  return response.body.getReader();
}

export function eventSource(namespace?: string): EventSource {
  const suffix = namespace ? `?namespace=${encodeURIComponent(namespace)}` : "";
  return new EventSource(`/api/v1/events/stream${suffix}`);
}

