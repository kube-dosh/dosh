import { devices, expect, test, type Page, type Route } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type {
  AccessReview,
  AutoscalerSummary,
  ContainerRegistry,
  ContainerRegistryUpsertInput,
  Diagnosis,
  DisruptionBudgetSummary,
  EgressPreflight,
  EgressSettings,
  EgressSettingsUpdate,
  HelmChartDetail,
  HelmChartOperation,
  HelmChartPlan,
  HelmChartPlanInput,
  HelmChartSummary,
  HelmRepository,
  HelmRepositoryUpsertInput,
  HelmReleaseDetail,
  HelmReleaseDiff,
  HelmReleaseRollbackResult,
  HelmReleaseSummary,
  HelmReleaseTestResult,
  HelmReleaseUpgradePreview,
  ListResponse,
  ClusterConfiguration,
  IngressDetail,
  ImageReferenceResolution,
  NodeDetail,
  NodeDrainPlan,
  NodeDrainResult,
  NodeSummary,
  Overview,
  PodDetail,
  PodSummary,
  PortForwardSession,
  PersistentVolumeClaimDetail,
  PersistentVolumeDetail,
  ResourceDescriptor,
  ResourceRelations,
  ServerCertificate,
  ServiceDetail,
  SessionResponse,
  StorageCenter,
  StorageClassDetail,
  StoragePreflight,
  StorageVerification,
  SystemInfo,
  UpdateStatus,
  VolumeSnapshot,
  WorkloadContainerInventory,
  WorkloadDetail,
  WorkloadPodTemplate,
  WorkloadPodTemplateResult,
  WorkloadPodTemplateUpdateInput,
  WorkloadRevision,
  WorkloadSummary,
  UserPreferences,
} from "../src/api/types";

const csrfToken = "e2e-csrf-token";

function logFrames(...lines: string[]): string {
  return `${lines.map((line) => JSON.stringify({ type: "log", data: `${line}\n` })).join("\n")}\n{"type":"end"}\n`;
}

function workloadLogFrames(...lines: Array<{ pod: string; container: string; data: string }>): string {
  return `${lines.map((line) => JSON.stringify({ type: "log", data: `${line.data}\n`, pod: line.pod, container: line.container })).join("\n")}\n{"type":"end"}\n`;
}

const session: SessionResponse = {
  user: { username: "admin", admin: true, groups: ["dosh-admins"] },
  csrfToken,
  expiresAt: "2099-01-01T00:00:00Z",
  authMode: "local",
  capabilities: {
    read: true,
    scale: true,
    restart: true,
    updateImage: true,
    suspendCronJob: true,
    delete: true,
    create: true,
    createService: true,
    updateService: true,
    deleteService: true,
    deleteNamespace: true,
    revealSecrets: true,
    editYAML: true,
    nodeCordon: true,
    nodeDrain: true,
    podExec: true,
    podEphemeralDebug: true,
    podPortForward: true,
    helmReleases: true,
    helmUpgrade: true,
    helmChartRepositories: true,
    helmChartWrite: true,
    reloadCertificate: true,
    resourceActions: {
      pods: { create: false, update: true, delete: true, scale: false },
      deployments: { create: true, update: true, delete: true, scale: true },
      statefulsets: { create: false, update: true, delete: true, scale: true },
      daemonsets: { create: false, update: true, delete: true, scale: false },
      jobs: { create: false, update: true, delete: true, scale: false },
      cronjobs: { create: false, update: true, delete: true, scale: false },
      services: { create: true, update: true, delete: true, scale: false },
      ingresses: { create: true, update: true, delete: true, scale: false },
      configmaps: { create: true, update: true, delete: true, scale: false },
      secrets: { create: true, update: true, delete: true, scale: false },
      persistentvolumeclaims: { create: true, update: true, delete: true, scale: false },
      persistentvolumes: { create: true, update: true, delete: true, scale: false },
      storageclasses: { create: true, update: true, delete: true, scale: false },
      volumesnapshots: { create: true, update: false, delete: true, scale: false },
      nodes: { create: false, update: true, delete: false, scale: false },
      namespaces: { create: true, update: false, delete: true, scale: false },
      horizontalpodautoscalers: { create: true, update: true, delete: true, scale: false },
      poddisruptionbudgets: { create: true, update: true, delete: true, scale: false },
    },
  },
};

const podSummary: PodSummary = {
  name: "web-abcdef-12345",
  namespace: "default",
  status: "Running",
  ready: "1/1",
  restarts: 0,
  ip: "10.244.1.10",
  node: "worker-0001",
  ownerKind: "ReplicaSet",
  ownerName: "web-abcdef",
  createdAt: "2026-11-02T00:00:00Z",
  hasMetrics: true,
  cpuUsageMilli: 25,
  memoryUsageBytes: 33554432,
};

const nodeSummary: NodeSummary = {
  name: "worker-0001",
  status: "Ready",
  roles: ["worker"],
  internalIP: "192.168.122.200",
  version: "v1.36.5",
  osImage: "Fedora",
  kernelVersion: "6.19",
  containerRuntime: "containerd://2.3.6",
  cpuCapacityMilli: 2000,
  memoryCapacityBytes: 4294967296,
  podCapacity: 110,
  podCount: 12,
  cpuRequestsMilli: 800,
  memoryRequestsBytes: 1073741824,
  hasMetrics: true,
  cpuUsageMilli: 350,
  memoryUsageBytes: 1073741824,
  unschedulable: false,
  createdAt: "2026-11-02T00:00:00Z",
};

const nodeDetail: NodeDetail = {
  ...nodeSummary,
  conditions: [{ type: "Ready", status: "True", reason: "KubeletReady" }],
  taints: [{
    key: "node-role.kubernetes.io/control-plane",
    value: "",
    effect: "NoSchedule",
    timeAdded: "2026-11-02T00:00:00Z",
  }],
  resourceVersion: "1",
  labels: { "kubernetes.io/hostname": nodeSummary.name },
  annotations: { "node.alpha.kubernetes.io/ttl": "0" },
  pods: [podSummary],
};

const workloadSummary: WorkloadSummary = {
  kind: "Deployment",
  name: "web",
  namespace: "default",
  resourceVersion: "42",
  status: "Running",
  ready: "2/2",
  desired: 2,
  restarts: 0,
  images: ["nginx:alpine"],
  createdAt: "2026-11-02T00:00:00Z",
};

const workloadDetail: WorkloadDetail = {
  ...workloadSummary,
  conditions: [{ type: "Available", status: "True" }],
  selector: { app: "web" },
  pods: [podSummary],
  volumes: [
    { name: "config", type: "configMap", source: "web-config", readOnly: true },
    { name: "data", type: "persistentVolumeClaim", source: "web-data", readOnly: false },
  ],
  containers: [{
    name: "web",
    image: "nginx:alpine",
    ports: [{ name: "http", containerPort: 80, protocol: "TCP" }],
    resources: { cpuRequestMilli: 100, cpuLimitMilli: 500, memoryRequestBytes: 134217728, memoryLimitBytes: 536870912 },
    env: [
      { name: "MODE", value: "production" },
      { name: "TOKEN", value: "", valueFrom: { kind: "secretKeyRef", name: "web-secret", key: "token" } },
    ],
    volumeMounts: [{ name: "config", mountPath: "/etc/web", readOnly: true }],
    readinessProbe: { type: "httpGet", path: "/ready", port: "80", scheme: "HTTP", command: [], initialDelaySeconds: 5, periodSeconds: 10, timeoutSeconds: 1, successThreshold: 1, failureThreshold: 3 },
  }],
  initContainers: [{
    name: "init-config",
    image: "busybox:1.37",
    ports: [],
    resources: { cpuRequestMilli: 10, cpuLimitMilli: 50, memoryRequestBytes: 16777216, memoryLimitBytes: 33554432 },
    env: [],
    volumeMounts: [],
  }],
  rollout: {
    paused: false,
    strategy: "RollingUpdate",
    maxSurge: "25%",
    maxUnavailable: "0",
    observedGeneration: 8,
    updatedReplicas: 1,
    readyReplicas: 2,
    availableReplicas: 2,
    unavailableReplicas: 0,
  },
  replicaSets: [
    { name: "web-7d8f9c6b5", revision: 4, current: true, desired: 2, ready: 2, available: 2, images: ["nginx:alpine"], createdAt: "2026-11-02T00:00:00Z" },
    { name: "web-64c8b7d9f", revision: 3, current: false, desired: 0, ready: 0, available: 0, images: ["nginx:1.24"], createdAt: "2026-10-20T00:00:00Z" },
  ],
};

const workloadPodTemplate: WorkloadPodTemplate = {
  kind: "Deployment",
  namespace: "default",
  name: "web",
  resourceVersion: "42",
  selector: { app: "web" },
  protectedLabels: ["app"],
  editable: true,
  warnings: [],
  template: {
    metadata: { labels: { app: "web" }, annotations: {} },
    spec: {
      initContainers: [{ name: "init-config", image: "busybox:1.37" }],
      containers: [{
        name: "web",
        image: "nginx:alpine",
        ports: [{ name: "http", containerPort: 80, protocol: "TCP" }],
        resources: { requests: { cpu: "100m", memory: "128Mi" }, limits: { cpu: "500m", memory: "512Mi" } },
        env: [
          { name: "MODE", value: "production" },
          { name: "TOKEN", valueFrom: { secretKeyRef: { name: "web-secret", key: "token" } } },
        ],
        volumeMounts: [{ name: "config", mountPath: "/etc/web", readOnly: true }],
        readinessProbe: { httpGet: { path: "/ready", port: 80 }, initialDelaySeconds: 5, periodSeconds: 10 },
      }],
      volumes: [{ name: "config", configMap: { name: "web-config" } }],
    },
  },
  yaml: "metadata:\n  labels:\n    app: web\nspec:\n  containers:\n    - name: web\n      image: nginx:alpine\n",
};

const workloadContainerInventory: WorkloadContainerInventory = {
  kind: "Deployment",
  namespace: "default",
  name: "web",
  resourceVersion: "42",
  selector: { app: "web" },
  templateEditable: true,
  metricsAvailable: true,
  warnings: [],
  refreshedAt: "2026-11-25T10:00:00Z",
  containers: [
    {
      ...workloadDetail.initContainers![0],
      type: "initContainer",
      init: true,
      sidecar: false,
      runtime: { pods: 1, running: 0, ready: 0, terminated: 1, restarts: 0, metricsAvailable: false },
      instances: [{
        pod: "web-abcdef-12345",
        namespace: "default",
        node: "worker-0001",
        image: "busybox:1.37",
        state: "Terminated",
        reason: "Completed",
        ready: false,
        restartCount: 0,
        metricsAvailable: false,
      }],
    },
    {
      ...workloadDetail.containers[0],
      type: "container",
      init: false,
      sidecar: false,
      runtime: { pods: 2, running: 2, ready: 2, terminated: 0, restarts: 0, metricsAvailable: true, cpuUsageMilli: 43, memoryUsageBytes: 58720256 },
      instances: [{
        pod: "web-abcdef-12345",
        namespace: "default",
        node: "worker-0001",
        image: "nginx:alpine",
        state: "Running",
        ready: true,
        restartCount: 0,
        startedAt: "2026-11-02T00:00:00Z",
        metricsAvailable: true,
        cpuUsageMilli: 25,
        memoryUsageBytes: 33554432,
      }, {
        pod: "web-abcdef-67890",
        namespace: "default",
        node: "worker-0002",
        image: "nginx:alpine",
        state: "Running",
        ready: true,
        restartCount: 0,
        startedAt: "2026-11-02T00:00:00Z",
        metricsAvailable: true,
        cpuUsageMilli: 18,
        memoryUsageBytes: 25165824,
      }],
    },
  ],
};

const mockContainerRegistries: ContainerRegistry[] = [
  {
    id: "primary",
    name: "Primary Registry",
    endpoint: "https://registry.example.com",
    repositoryPrefix: "platform",
    authType: "basic",
    hasCredentials: true,
    hasCustomCa: false,
    insecureSkipTlsVerify: false,
    pullSecretName: "registry-pull",
    default: true,
    capabilities: { catalog: true, tags: true },
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
    revision: "registry-revision-1",
  },
  {
    id: "harbor",
    name: "Harbor",
    endpoint: "https://harbor.example.com",
    repositoryPrefix: "",
    authType: "anonymous",
    hasCredentials: false,
    hasCustomCa: false,
    insecureSkipTlsVerify: false,
    pullSecretName: "",
    default: false,
    capabilities: { catalog: true, tags: true },
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
    revision: "registry-revision-1",
  },
];

const mockRegistryRepositories: Record<string, string[]> = {
  primary: ["platform/api", "platform/worker"],
  harbor: ["library/nginx", "team/toolbox"],
};

const mockRegistryTags: Record<string, string[]> = {
  "primary/platform/api": ["1.0.0", "1.1.0", "2.0.0"],
  "primary/platform/worker": ["latest", "nightly"],
  "harbor/library/nginx": ["1.25", "1.27"],
  "harbor/team/toolbox": ["debug", "latest"],
};

function resolveMockRegistryImage(image: string, registries: ContainerRegistry[]): ImageReferenceResolution {
  let name = image.trim();
  let digest = "";
  if (name.includes("@")) {
    const parts = name.split("@");
    name = parts[0];
    digest = parts[1] ?? "";
  }
  const lastSlash = name.lastIndexOf("/");
  let tag = "";
  const colon = name.lastIndexOf(":");
  if (colon > lastSlash) {
    tag = name.slice(colon + 1);
    name = name.slice(0, colon);
  }
  const components = name.split("/");
  const explicitRegistry = components.length > 1 && (components[0].includes(".") || components[0].includes(":") || components[0] === "localhost");
  const fallback = { image, explicitRegistry, repository: explicitRegistry ? components.slice(1).join("/") : name, tag: tag || (digest ? "" : "latest"), digest, matched: false };
  if (!explicitRegistry) return fallback;
  for (const registry of registries) {
    const host = new URL(registry.endpoint).host;
    if (components[0].toLowerCase() !== host.toLowerCase()) continue;
    const repository = components.slice(1).join("/");
    const prefix = registry.repositoryPrefix?.replace(/^\/+|\/+$/g, "") ?? "";
    if (prefix && repository !== prefix && !repository.startsWith(`${prefix}/`)) continue;
    return {
      image,
      explicitRegistry: true,
      registryId: registry.id,
      registryName: registry.name,
      registryEndpoint: registry.endpoint,
      repository,
      tag: tag || (digest ? "" : "latest"),
      digest,
      matched: true,
    };
  }
  return fallback;
}

const cronJobDetail: WorkloadDetail = {
  ...workloadSummary,
  kind: "CronJob",
  name: "backup",
  resourceVersion: "77",
  status: "Idle",
  ready: "0/0",
  desired: 0,
  conditions: [],
  selector: {},
  pods: [],
  volumes: [],
  containers: [
    { ...workloadDetail.containers[0], name: "app", image: "backup:1" },
    { ...workloadDetail.containers[0], name: "worker", image: "worker:1" },
  ],
  batch: {
    active: 1,
    succeeded: 4,
    failed: 1,
    completions: 1,
    parallelism: 1,
    backoffLimit: 3,
    activeDeadlineSeconds: 900,
    ttlSecondsAfterFinished: 120,
    lastScheduleTime: "2026-11-02T01:00:00Z",
    lastSuccessfulTime: "2026-11-02T00:30:00Z",
    failureReason: "BackoffLimitExceeded",
    failureMessage: "backup-2: job has reached the specified backoff limit",
    activeJobs: [
      { name: "backup-1", status: "Running", succeeded: 0, failed: 0, startTime: "2026-11-02T01:00:00Z" },
      { name: "backup-2", status: "Failed", succeeded: 0, failed: 1, startTime: "2026-11-02T00:30:00Z", completionTime: "2026-11-02T00:35:00Z" },
    ],
  },
};

const podDetail: PodDetail = {
  ...podSummary,
  qosClass: "BestEffort",
  serviceAccount: "default",
  conditions: [],
  containers: [
    {
      name: "migrate",
      image: "busybox:1.36",
      init: true,
      ready: false,
      restartCount: 0,
      state: "Terminated",
      reason: "Completed",
      cpuRequestMilli: 10,
      cpuLimitMilli: 50,
      memoryRequestBytes: 16777216,
      memoryLimitBytes: 33554432,
    },
    {
      name: "web",
      image: "nginx:alpine",
      ports: [{ name: "http", protocol: "TCP", port: 80 }],
      ready: true,
      restartCount: 0,
      state: "Running",
      cpuRequestMilli: 100,
      cpuLimitMilli: 500,
      memoryRequestBytes: 134217728,
      memoryLimitBytes: 536870912,
    },
  ],
};

const diagnosisFixture: Diagnosis = {
  target: { kind: "Pod", namespace: "default", name: "web-abcdef-12345", status: "CrashLoopBackOff" },
  severity: "critical",
  summary: "发现 1 个需要立即处理的问题",
  generatedAt: "2026-11-17T08:00:00Z",
  checks: [
    { id: "phase", label: "Pod 阶段", status: "critical", message: "当前状态为 Running" },
    { id: "containers", label: "容器状态", status: "critical", message: "1 个容器尚未就绪" },
    { id: "events", label: "相关事件", status: "warning", message: "发现 2 条 Warning 事件" },
    { id: "logs", label: "容器日志", status: "warning", message: "日志中发现值得关注的错误模式" },
  ],
  findings: [
    {
      id: "web.crashloop", severity: "critical", title: "容器处于 CrashLoopBackOff",
      cause: "容器启动后反复退出，Kubernetes 正在指数退避重启。应结合上次退出码和容器日志定位启动失败原因。",
      evidence: [
        { label: "容器", value: "web" },
        { label: "镜像", value: "nginx:alpine" },
        { label: "上次终止", value: "OOMKilled（退出码 137）" },
      ],
      recommendations: [
        { label: "查看容器日志", path: "/pods/default/web-abcdef-12345?tab=logs" },
        { label: "复制排查命令", command: "kubectl describe pod web-abcdef-12345 -n default" },
      ],
    },
    {
      id: "logs.out-of-memory", severity: "warning", title: "日志显示内存耗尽",
      cause: "进程可能超过了容器内存限制，或被运行时终止。",
      evidence: [{ label: "web", value: "fatal: out of memory while serving request" }],
      recommendations: [{ label: "建议", description: "结合 OOMKilled 状态提高内存 Limit，或排查内存泄漏。" }],
    },
  ],
  related: [
    { kind: "Pod", namespace: "default", name: "web-abcdef-12345", status: "CrashLoopBackOff", relationship: "当前对象", path: "/pods/default/web-abcdef-12345" },
    { kind: "Node", name: "worker-0001", relationship: "运行于节点", path: "/nodes/worker-0001" },
  ],
  warnings: ["当前身份缺少部分日志权限，日志检查已跳过"],
};

const helmReleaseSummary: HelmReleaseSummary = {
  name: "web",
  namespace: "default",
  chart: "web",
  chartVersion: "1.2.3",
  appVersion: "2.0.0",
  revision: 2,
  status: "deployed",
  description: "upgrade complete",
  updatedAt: "2026-11-06T08:00:00Z",
};

const helmReleaseDetail: HelmReleaseDetail = {
  ...helmReleaseSummary,
  firstDeployed: "2026-11-01T08:00:00Z",
  lastDeployed: "2026-11-06T08:00:00Z",
  notes: "Visit https://web.example.test after rollout.",
  values: "replicaCount: 2\nimage:\n  repository: nginx\n  tag: alpine\npassword: <redacted>\n",
  manifest: "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: 2\n---\napiVersion: v1\nkind: Secret\nmetadata:\n  name: web-secret\ndata:\n  token: <redacted>\n",
  history: [
    helmReleaseSummary,
    { ...helmReleaseSummary, revision: 1, status: "superseded", description: "install complete", appVersion: "1.0.0", updatedAt: "2026-11-01T08:00:00Z" },
  ],
  warnings: [],
};

const helmReleaseDiff: HelmReleaseDiff = {
  namespace: "default",
  name: "web",
  from: { ...helmReleaseSummary, revision: 1, status: "superseded", appVersion: "1.0.0" },
  to: helmReleaseSummary,
  valuesDiff: "--- values rev 1\n+++ values rev 2\n@@\n-image:\n-  tag: 1.0.0\n+image:\n+  tag: alpine\n",
  manifestDiff: "--- manifest rev 1\n+++ manifest rev 2\n@@\n-  replicas: 1\n+  replicas: 2\n",
  warnings: [],
};

const helmRollbackResult: HelmReleaseRollbackResult = {
  namespace: "default",
  name: "web",
  targetRevision: 1,
  revision: 3,
  appliedObjects: 2,
  warnings: ["已跳过 1 个 Helm Hook"],
};

const helmUpgradePreview: HelmReleaseUpgradePreview = {
  namespace: "default",
  name: "web",
  currentRevision: 2,
  nextRevision: 3,
  valuesDiff: "--- current values\n+++ next values\n@@\n-replicas: 2\n+replicaCount: 3\n",
  manifestDiff: "--- current manifest\n+++ next manifest\n@@\n-  replicas: 2\n+  replicas: 3\n",
  warnings: [],
};

const helmReleaseTestResult: HelmReleaseTestResult = {
  namespace: "default",
  name: "web",
  revision: 2,
  status: "succeeded",
  message: "Helm test 通过",
  hooks: [
    { name: "web-test-connection", kind: "Pod", path: "templates/tests/test-connection.yaml", status: "Succeeded", startedAt: "2026-11-20T08:01:00Z", completedAt: "2026-11-20T08:01:04Z" },
  ],
  logs: "POD_NAME: web-test-connection\nConnection to web succeeded\n",
  warnings: [],
  startedAt: "2026-11-20T08:01:00Z",
  finishedAt: "2026-11-20T08:01:05Z",
};

const helmRepository: HelmRepository = {
  id: "repo-bitnami",
  name: "Bitnami",
  url: "https://charts.bitnami.com/bitnami",
  description: "受控的公共 Chart 仓库镜像",
  default: true,
  enabled: true,
  syncEnabled: true,
  syncIntervalSeconds: 10800,
  insecureSkipTLSVerify: false,
  authType: "basic",
  hasCredentials: true,
  hasCustomCA: true,
  chartCount: 2,
  lastSync: { ok: true, message: "同步成功", chartCount: 2, trigger: "scheduled", durationMs: 420, syncedAt: "2026-11-20T08:00:00Z" },
  syncHistory: [{ ok: true, message: "同步成功", chartCount: 2, trigger: "scheduled", durationMs: 420, syncedAt: "2026-11-20T08:00:00Z" }],
  nextSyncAt: "2026-11-20T11:00:00Z",
  revision: "repo-revision-1",
  createdAt: "2026-11-18T08:00:00Z",
  updatedAt: "2026-11-20T08:00:00Z",
};

const helmChartSummary: HelmChartSummary = {
  repositoryId: helmRepository.id,
  repositoryName: helmRepository.name,
  name: "nginx",
  version: "18.2.0",
  appVersion: "1.27.0",
  description: "NGINX Open Source is a web server that can be deployed as a reverse proxy, load balancer, or caching server.",
  deprecated: false,
  digest: "sha256:1fb9d7a205f0f9d6c55b8bb6c2f8f6a8fd9ba6a7d27fc4e7f7a552eec0d0975a",
  createdAt: "2026-11-19T08:00:00Z",
  keywords: ["nginx", "http", "web", "reverse-proxy"],
};

const helmChartDetail: HelmChartDetail = {
  ...helmChartSummary,
  home: "https://github.com/bitnami/charts",
  sources: ["https://github.com/bitnami/charts/tree/main/bitnami/nginx"],
  maintainers: [{ name: "Bitnami", email: "containers@bitnami.com" }],
  readme: "# NGINX\n\nA fast and reliable web server.",
  values: "replicaCount: 1\nservice:\n  type: ClusterIP\n  port: 80\n",
  schema: '{"$schema":"https://json-schema.org/draft-07/schema#","type":"object"}',
  dependencies: [],
  versions: [
    { version: "18.2.0", appVersion: "1.27.0", digest: helmChartSummary.digest, createdAt: "2026-11-19T08:00:00Z", deprecated: false },
    { version: "18.1.0", appVersion: "1.27.0", digest: "sha256:older", createdAt: "2026-11-12T08:00:00Z", deprecated: false },
  ],
  warnings: [],
};

const helmChartPlan: HelmChartPlan = {
  repositoryId: helmRepository.id,
  repositoryName: helmRepository.name,
  chartName: helmChartSummary.name,
  action: "install",
  chartVersion: helmChartSummary.version,
  appVersion: helmChartSummary.appVersion,
  digest: helmChartSummary.digest!,
  namespace: "default",
  releaseName: "nginx",
  currentRevision: 0,
  manifest: "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: nginx\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: nginx\n",
  values: "replicaCount: 1\nservice:\n  type: ClusterIP\n  port: 80\n",
  resources: [
    { apiVersion: "apps/v1", kind: "Deployment", namespace: "default", name: "nginx", hook: false, crd: false, action: "create", apiGroup: "apps", resource: "deployments", exists: false },
    { apiVersion: "v1", kind: "Service", namespace: "default", name: "nginx", hook: false, crd: false, action: "create", resource: "services", exists: false },
  ],
  hookCount: 0,
  crdCount: 0,
  warnings: [],
  planDigest: "sha256:reviewed-plan-e2e",
  options: {
    timeoutSeconds: 600,
    wait: true,
    waitForJobs: true,
    atomic: true,
    cleanupOnFail: true,
    maxHistory: 10,
    createNamespace: false,
    disableHooks: false,
    skipCRDs: false,
    keepHistory: false,
  },
};

const helmChartOperation: HelmChartOperation = {
  id: "helm-operation-e2e",
  type: "install",
  status: "success",
  message: "操作成功",
  repositoryId: helmRepository.id,
  chartName: helmChartSummary.name,
  chartVersion: helmChartSummary.version,
  digest: helmChartSummary.digest,
  namespace: "default",
  releaseName: "nginx",
  revision: 1,
  warnings: [],
  startedAt: "2026-11-20T08:00:00Z",
  finishedAt: "2026-11-20T08:00:05Z",
};

const helmUpgradeResult: HelmChartOperation = {
  ...helmChartOperation,
  id: "helm-upgrade-e2e",
  type: "upgrade",
  status: "success",
  message: "操作成功",
  namespace: "default",
  releaseName: "web",
  revision: 3,
  warnings: [],
};

const resourceRelations: ResourceRelations = {
  items: [
    { apiVersion: "apps/v1", kind: "ReplicaSet", resource: "replicasets", name: "web-abcdef", namespace: "default", relationship: "owner", direction: "upstream" },
    { apiVersion: "v1", kind: "Service", resource: "services", name: "web", namespace: "default", relationship: "selects", direction: "downstream", status: "Running" },
    { apiVersion: "v1", kind: "Pod", resource: "pods", name: "web-broken", namespace: "default", relationship: "selects", direction: "downstream", status: "CrashLoopBackOff" },
    { apiVersion: "v1", kind: "Node", resource: "nodes", name: "worker-0001", relationship: "scheduled on", direction: "upstream" },
  ],
  warnings: [],
};

const emptyPreferences: UserPreferences = {
  favorites: [],
  recent: [],
  savedViews: {},
  hiddenColumns: {},
  updatedAt: "2026-11-16T00:00:00Z",
};

const nodeDrainPlan: NodeDrainPlan = {
  node: "worker-0001",
  unschedulable: false,
  evictCount: 1,
  skippedCount: 1,
  pods: [
    { name: "web-abcdef-12345", namespace: "default", status: "Running", ownerKind: "ReplicaSet", ownerName: "web-abcdef", action: "evict", pdbNames: ["web-pdb"] },
    { name: "node-agent", namespace: "kube-system", status: "Running", ownerKind: "DaemonSet", ownerName: "node-agent", action: "block", reason: "存在 DaemonSet Pod，需要显式忽略 DaemonSet" },
  ],
};

const nodeDrainResult: NodeDrainResult = {
  node: "worker-0001",
  cordoned: true,
  evictedCount: 1,
  blockedCount: 1,
  failedCount: 0,
  skippedCount: 0,
  warnings: ["Pod 已被 PodDisruptionBudget 阻止，后续 Pod 未驱逐"],
  pods: [
    { ...nodeDrainPlan.pods[0], action: "evict" },
    { ...nodeDrainPlan.pods[1], action: "blocked", evictionError: "Cannot evict pod as it would violate the pod's disruption budget." },
  ],
};

const workloadRevisions: WorkloadRevision[] = [
  {
    kind: "Deployment", name: "web", revision: 2, current: true, changeCause: "kubectl set image", status: "active", replicas: 2, readyReplicas: 2,
    images: ["nginx:alpine"], createdAt: "2026-11-06T08:00:00Z",
    template: "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  template:\n    spec:\n      containers:\n        - name: web\n          image: nginx:alpine\n",
  },
  {
    kind: "Deployment", name: "web", revision: 1, current: false, changeCause: "initial rollout", status: "superseded", replicas: 0, readyReplicas: 0,
    images: ["nginx:1.25"], createdAt: "2026-11-01T08:00:00Z",
    template: "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  template:\n    spec:\n      containers:\n        - name: web\n          image: nginx:1.25\n",
  },
];

const serviceDetail: ServiceDetail = {
  name: "web",
  namespace: "default",
  type: "ClusterIP",
  headless: false,
  clusterIP: "10.96.0.10",
  externalIP: "",
  ports: [{ name: "http", protocol: "TCP", port: 80, targetPort: "8080" }],
  selector: { app: "web" },
  endpointCount: 1,
  resourceVersion: "42",
  createdAt: "2026-11-02T00:00:00Z",
  labels: { app: "web" },
  annotations: { team: "platform" },
  sessionAffinity: "None",
  ipFamilies: ["IPv4"],
  ipFamilyPolicy: "SingleStack",
  endpoints: [{ addresses: ["10.244.1.10"], ready: true, targetKind: "Pod", targetName: "web-abcdef-12345", targetNamespace: "default", nodeName: "worker-0001" }],
};

const ingressDetail: IngressDetail = {
  name: "web",
  namespace: "default",
  class: "nginx",
  createdAt: "2026-11-02T00:00:00Z",
  paths: [{ host: "web.example.test", path: "/", pathType: "Prefix", service: "web", port: "80", targetStatus: "Ready" }],
  tlsHosts: ["web.example.test"],
  labels: { app: "web" },
  annotations: { "nginx.ingress.kubernetes.io/rewrite-target": "/" },
  defaultBackend: { host: "", path: "", pathType: "", service: "web", port: "80", targetStatus: "Ready" },
  tls: [{ hosts: ["web.example.test"], secretName: "web-tls" }],
};

const storageClassDetail: StorageClassDetail = {
  name: "data-standard", provisioner: "csi.example.test", reclaimPolicy: "Delete", volumeBinding: "WaitForFirstConsumer",
  default: true, createdAt: "2026-11-02T00:00:00Z", labels: { tier: "gold" }, annotations: { owner: "platform" },
  parameters: { type: "premium-rwo", encrypted: "true" }, mountOptions: ["discard"], allowVolumeExpansion: true,
};

const persistentVolumeDetail: PersistentVolumeDetail = {
  name: "pv-data", capacityBytes: 10 * 1024 * 1024 * 1024, accessModes: ["ReadWriteOnce"], reclaimPolicy: "Retain",
  status: "Bound", claim: "production/data-claim", storageClass: "data-standard", createdAt: "2026-11-02T00:00:00Z",
  labels: { tier: "gold" }, annotations: { owner: "platform" }, volumeMode: "Filesystem", mountOptions: ["discard"],
  claimNamespace: "production", claimName: "data-claim", csiDriver: "csi.example.test",
  source: { type: "CSI", csiDriver: "csi.example.test", csiVolumeHandle: "vol-1", csiFsType: "ext4" },
  impact: { mountCount: 1, volumeSnapshotCount: 1, mounts: [{ pod: "db-0", namespace: "production", workloadKind: "StatefulSet", workloadName: "db", containers: ["postgres", "metrics"], mountPaths: ["/var/lib/postgresql/data"] }] },
};

const persistentVolumeClaimDetail: PersistentVolumeClaimDetail = {
  name: "data-claim", namespace: "production", status: "Bound", volumeName: "pv-data", capacityBytes: 10 * 1024 * 1024 * 1024,
  accessModes: ["ReadWriteOnce"], storageClass: "data-standard", createdAt: "2026-11-02T00:00:00Z",
  labels: { app: "database" }, annotations: { backup: "daily" }, volumeMode: "Filesystem", requestedCapacityBytes: 5 * 1024 * 1024 * 1024,
  conditions: [{ type: "Resizing", status: "True", reason: "Expanding", message: "volume expansion in progress", lastTransitionTime: "2026-11-02T01:00:00Z" }],
  storageClassAvailable: true, allowVolumeExpansion: true,
  impact: { mountCount: 1, volumeSnapshotCount: 1, mounts: [{ pod: "db-0", namespace: "production", workloadKind: "StatefulSet", workloadName: "db", containers: ["postgres"], mountPaths: ["/var/lib/postgresql/data"] }] },
};

const volumeSnapshot: VolumeSnapshot = {
  name: "snap-daily", namespace: "production", resourceVersion: "21", sourcePvc: "data-claim", volumeSnapshotClassName: "csi-snap",
  status: "Ready", readyToUse: true, restoreSizeBytes: 5 * 1024 * 1024 * 1024, createdAt: "2026-11-19T01:00:00Z",
};

const storageCenterFixture: StorageCenter = {
  summary: {
    nodeCount: 3, readyNodeCount: 3, storageClassCount: 2, defaultStorageClassCount: 1,
    persistentVolumeCount: 1, persistentVolumeClaimCount: 1, pendingClaimCount: 0,
    managedIntegrationCount: 1, adoptedIntegrationCount: 1, volumeSnapshotAvailable: true,
  },
  catalog: [
    {
      id: "local-path-provisioner", name: "Local Path Provisioner", vendor: "Rancher", project: "rancher/local-path-provisioner", category: "node-local",
      description: "使用节点本地目录动态供应 PV，适合单节点、开发、边缘和测试环境。",
      supportLevel: "verified", status: "available", defaultNamespace: "local-path-storage", defaultReleaseName: "local-path-provisioner",
      provisioners: ["rancher.io/local-path"], expectedStorageClasses: ["local-path"], capabilities: ["动态供应", "ReadWriteOnce", "节点本地数据"],
      prerequisites: ["节点本地磁盘可用"], warnings: ["Local Path 不是高可用存储。"], installed: true, integrationId: "storage-local-path",
      chart: { repositoryId: "repo-1", repositoryName: "trusted", chartName: "local-path-provisioner", version: "0.0.30", digest: "sha256:abc", deprecated: false },
    },
    {
      id: "csi-driver-nfs", name: "CSI Driver for NFS", vendor: "Kubernetes CSI", project: "kubernetes-csi/csi-driver-nfs", category: "csi-network-file",
      description: "通过 CSI 接口挂载外部 NFS 共享。", supportLevel: "verified", status: "chart-missing",
      statusMessage: "已配置 Helm 仓库，但未找到 Chart csi-driver-nfs。", defaultNamespace: "kube-system",
      defaultReleaseName: "csi-driver-nfs", provisioners: ["nfs.csi.k8s.io"], expectedStorageClasses: ["nfs-csi"],
      capabilities: ["CSI Driver", "动态供应", "ReadWriteMany"], prerequisites: ["可访问的 NFS Server"], installed: false,
    },
  ],
  integrations: [
    {
      id: "storage-local-path", name: "Local Path Provisioner", kind: "provisioner", provisioner: "rancher.io/local-path",
      source: "managed", status: "healthy", releaseName: "local-path-provisioner", releaseNamespace: "local-path-storage",
      storageClasses: ["local-path"], driverRegistered: false, podCount: 1, readyPodCount: 1, defaultClass: "local-path",
      message: "驱动工作负载全部处于 Running 状态。",
    },
    {
      id: "storage-adopted", name: "CSI Example", kind: "csi", provisioner: "csi.example.test", source: "adopted",
      status: "healthy", storageClasses: ["data-standard"], driverRegistered: true, podCount: 1, readyPodCount: 1,
      message: "驱动工作负载全部处于 Running 状态。",
    },
  ],
  diagnostics: [
    { id: "storage.no-default-class", severity: "info", title: "存储策略检查", message: "建议为业务显式指定 StorageClass。", suggestion: "按业务需要配置默认类。" },
  ],
  generatedAt: "2026-11-24T00:00:00Z",
};

const storagePreflightFixture: StoragePreflight = {
  catalogId: "local-path-provisioner", status: "pass",
  checks: [
    { id: "chart", title: "Chart 来源", status: "pass", message: "trusted / local-path-provisioner v0.0.30 已固定。" },
    { id: "namespace", title: "目标命名空间", status: "pass", message: "安装目标为 local-path-storage" },
    { id: "nodes", title: "节点可用性", status: "pass", message: "3/3 个节点 Ready。" },
    { id: "helm-rbac", title: "Helm 存储权限", status: "pass", message: "已具备目标命名空间 Helm Release Secret 写入权限。" },
  ],
  warnings: [],
};

const storageVerificationFixture: StorageVerification = {
  status: "pass", namespace: "production", storageClass: "data-standard",
  checks: [
    { id: "storage-class", title: "StorageClass", status: "pass", message: "data-standard 使用 Provisioner csi.example.test。" },
    { id: "driver-pods", title: "驱动工作负载", status: "pass", message: "发现 1/1 个驱动工作负载 Running。" },
    { id: "smoke-test", title: "Smoke Test", status: "pass", message: "PVC 已绑定且 Pod 已成功挂载存储。" },
  ],
  smokeTest: {
    name: "dosh-smoke", namespace: "production", storageClass: "data-standard", pvcName: "dosh-smoke", podName: "dosh-smoke",
    bound: true, podRunning: true, volumeName: "pv-smoke", durationMs: 3200, cleanedUp: true, message: "PVC 已绑定且 Pod 已成功挂载存储。",
  },
  warnings: [],
};

const overview: Overview = {
  cluster: {
    name: "kubedo-lab",
    version: "v1.36.5",
    cni: "Cilium",
    status: "Healthy",
    metricsAvailable: true,
  },
  counts: {
    nodes: 8,
    readyNodes: 8,
    pods: 42,
    runningPods: 40,
    workloads: 12,
    namespaces: 9,
    unhealthyPods: 2,
    warningEvents: 1,
  },
  capacity: {
    cpuAllocatableMilli: 16000,
    memoryAllocatableBytes: 34359738368,
    podCapacity: 880,
    cpuRequestsMilli: 4200,
    memoryRequestsBytes: 8589934592,
    cpuLimitsMilli: 8000,
    memoryLimitsBytes: 17179869184,
    cpuUsageMilli: 2800,
    memoryUsageBytes: 5368709120,
  },
  recentEvents: [{
    uid: "event-1",
    namespace: "default",
    type: "Warning",
    reason: "BackOff",
    message: "Back-off restarting failed container",
    objectKind: "Pod",
    objectName: "web-abcdef-12345",
    count: 3,
    firstSeen: "2026-11-02T00:00:00Z",
    lastSeen: "2026-11-02T00:00:00Z",
  }],
};

const clusterConfiguration: ClusterConfiguration = {
  name: "kubedo-lab",
  version: "v1.36.5",
  platform: "linux/amd64",
  cni: "Cilium",
  controlPlaneEndpoint: "192.168.122.50:16443",
  podCIDR: "10.244.0.0/16",
  serviceCIDR: "10.96.0.0/12",
  dnsDomain: "cluster.local",
  kubernetesServiceIP: "10.96.0.1",
  dnsServiceIP: "10.96.0.10",
  source: "kubeadm-config",
  nodeCIDRs: [{ name: "worker-0001", internalIP: "192.168.122.200", podCIDRs: ["10.244.1.0/24"] }],
  warnings: [],
};

const serverCertificate: ServerCertificate = {
  mode: "https",
  enabled: true,
  configured: true,
  status: "valid",
  subject: "CN=dosh.xuthus.cc",
  issuer: "CN=Cloudflare Inc ECC CA-3, O=Cloudflare, Inc., C=US",
  serialNumber: "05a1b2c3d4e5f60718293a4b5c6d7e8f",
  dnsNames: ["dosh.xuthus.cc"],
  ipAddresses: ["10.244.2.211"],
  notBefore: "2026-10-01T00:00:00Z",
  notAfter: "2027-01-01T00:00:00Z",
  daysRemaining: 56,
  fingerprintSha256: "8F:40:69:8B:64:50:A5:69:B0:31:1D:E3:A6:70:68:6A:86:90:63:0C:99:59:45:66:8F:62:52:C6:45:AE:DA:50",
  keyAlgorithm: "ECDSA P-256",
  autoReload: true,
  reloadIntervalSeconds: 30,
  lastReloadedAt: "2026-11-06T06:30:00Z",
};

const systemInfo: SystemInfo = {
  version: "0.1.9",
  commit: "a2a568e9c4f52f8f0b97e7d06dfef4f2f7d4c2ab",
  buildDate: "2026-11-22T08:30:00Z",
  chartVersion: "0.1.9",
  goVersion: "go1.25.4",
  clusterName: "commercial-e2e",
  authMode: "local",
  readOnly: false,
  requestTimeout: "15s",
  egress: {
    mode: "explicit",
    enabled: true,
    httpProxy: "http://egress-proxy.operations.internal.example.test:3128",
    httpsProxy: "https://egress-proxy.operations.internal.example.test:8443",
    noProxy: "127.0.0.1,localhost,.svc,.cluster.local,kubernetes.default.svc,internal.example.test",
    credentialsConfigured: true,
    caConfigured: true,
    source: "bootstrap",
  },
};

const systemEgressSettings: EgressSettings = {
  mode: "bootstrap",
  effectiveMode: "explicit",
  enabled: true,
  httpProxy: systemInfo.egress.httpProxy,
  httpsProxy: systemInfo.egress.httpsProxy,
  noProxy: systemInfo.egress.noProxy,
  username: "dosh",
  credentialsConfigured: true,
  caConfigured: true,
  source: "bootstrap",
  revision: "egress-1",
  updatedAt: "2026-11-22T08:30:00Z",
  networkPolicy: {
    enabled: true,
    mode: "runtime",
    autoManage: true,
    canAutoManage: true,
    policyName: "dosh-egress-runtime",
    message: "Dosh 自动维护专用代理 NetworkPolicy",
  },
};

const systemEgressPreflight: EgressPreflight = {
  status: "ok",
  message: "Dosh 将按解析出的精确 IP 和端口自动维护专用 NetworkPolicy；不会放行 0.0.0.0/0 或 ::/0。",
  networkPolicy: systemEgressSettings.networkPolicy,
  targets: [{
    kind: "http",
    url: "http://proxy.example.internal:3128",
    host: "proxy.example.internal",
    port: 3128,
    hostname: true,
    addresses: ["192.0.2.10"],
    cidrs: ["192.0.2.10/32"],
    reachable: true,
    latencyMs: 12,
    allowed: true,
    policySource: "runtime:dosh-egress-runtime",
  }],
  requiredIpBlocks: ["192.0.2.10/32"],
  requiredPorts: [3128],
};

const systemUpdate: UpdateStatus = {
  enabled: true,
  status: "update_available",
  currentVersion: "0.1.9",
  latestVersion: "0.2.0",
  latestUrl: "https://github.com/kube-dosh/dosh/releases/tag/v0.2.0",
  publishedAt: "2026-11-20T10:00:00Z",
  checkedAt: "2026-11-22T08:31:00Z",
  source: "https://releases.operations.internal.example.test/projects/platform/dosh/releases/latest",
  message: "发现新版本 v0.2.0。",
  notes: "Improves unified egress diagnostics and adds safer update checking for production clusters.",
};

const checkedSystemUpdate: UpdateStatus = {
  ...systemUpdate,
  status: "current",
  latestVersion: "0.1.9",
  checkedAt: "2026-11-22T08:35:00Z",
  message: "当前已是最新版本。",
};

function json(route: Route, value: unknown, status = 200) {
  return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(value) });
}

function list<T>(items: T[]): ListResponse<T> {
  return { items, meta: { total: items.length, totalKnown: true, page: 1, pageSize: Math.max(items.length, 1), totalPages: items.length ? 1 : 0, hasMore: false, warnings: [], filters: {} } };
}

async function openResourceMenu(page: Page, resource: string) {
  await page.getByRole("button", { name: `操作 ${resource}` }).click();
}

type NodeSchedulingRequest = { method: string; path: string; csrf: string | null };
type NodeMetadataRequest = { method: string; path: string; csrf: string | null; body: Record<string, unknown> };
type PreferenceRequest = { method: string; body: UserPreferences };
type RegistryRequest = { method: string; path: string; body?: ContainerRegistryUpsertInput };
type EgressRequest = { method: string; body: EgressSettingsUpdate; csrf: string | null };
type WorkloadRequestBody = Record<string, unknown>;

async function installApiMocks(page: Page, options: { authenticated?: boolean; authMode?: "local" | "token"; admin?: boolean; overview?: Overview; overviewStatus?: number; nodeSchedulingRequests?: NodeSchedulingRequest[]; nodeMetadataRequests?: NodeMetadataRequest[]; preferenceRequests?: PreferenceRequest[]; registryRequests?: RegistryRequest[]; containerRegistries?: ContainerRegistry[]; registryFailures?: { repositories?: boolean; tags?: boolean }; expireSessionOnNodes?: boolean; noIngressController?: boolean; podName?: string; podExec?: boolean; podEphemeralDebug?: boolean; emptyDiscovery?: boolean; ephemeralRequests?: Array<{ image: string; targetContainerName?: string; shell?: string }>; diagnosis?: Diagnosis; workloadCreate?: boolean; workloadCreateRequests?: WorkloadRequestBody[]; workloadRolloutRequests?: WorkloadRequestBody[]; cronJobRunRequests?: WorkloadRequestBody[]; systemInfo?: SystemInfo; systemUpdate?: UpdateStatus; checkedSystemUpdate?: UpdateStatus; systemUpdateRequests?: Array<{ method: string; csrf: string | null }>; egressSettings?: EgressSettings; egressRequests?: EgressRequest[]; egressPreflight?: EgressPreflight; egressPreflightRequests?: EgressRequest[] } = {}) {
  const authenticated = options.authenticated ?? true;
  const authMode = options.authMode ?? "local";
  const resourceActions = session.capabilities.resourceActions!;
  const writableResourceActions = options.workloadCreate ? {
    ...resourceActions,
    deployments: { ...resourceActions.deployments, create: true },
    statefulsets: { ...resourceActions.statefulsets, create: true },
    daemonsets: { ...resourceActions.daemonsets, create: true },
    jobs: { ...resourceActions.jobs, create: true },
    cronjobs: { ...resourceActions.cronjobs, create: true },
  } : resourceActions;
  const sessionResponse: SessionResponse = {
    ...session,
    user: { ...session.user, admin: options.admin ?? session.user.admin },
    authMode,
    capabilities: { ...session.capabilities, podExec: options.podExec ?? session.capabilities.podExec, podEphemeralDebug: options.podEphemeralDebug ?? session.capabilities.podEphemeralDebug, resourceActions: writableResourceActions },
  };
  const listedPod = options.podName ? { ...podSummary, name: options.podName } : podSummary;
  let signedIn = authenticated;
  let nodeSchedulingDisabled = false;
  let nodeLabels = { ...nodeDetail.labels };
  let nodeTaints = [...nodeDetail.taints];
  let nodeResourceVersion = 1;
  let services: ServiceDetail[] = [{ ...serviceDetail }];
  let tunnelSession: PortForwardSession | null = null;
  let widgetRevision = 1;
  let preferences = { ...emptyPreferences };
  let egressSettings = structuredClone(options.egressSettings ?? systemEgressSettings);
  let containerRegistries = structuredClone(options.containerRegistries ?? mockContainerRegistries);
  let helmRepositories: HelmRepository[] = [{ ...helmRepository }];
  let autoscalers: AutoscalerSummary[] = [{
    name: "web-api", namespace: "default", resourceVersion: "31", targetKind: "Deployment", targetName: "web",
    minReplicas: 2, maxReplicas: 8, currentReplicas: 3, desiredReplicas: 3, status: "Ready",
    metrics: [{ type: "Resource", resource: "cpu", current: "45%", target: "80%", currentUtilization: 45, targetUtilization: 80 }],
    conditions: [{ type: "AbleToScale", status: "True", reason: "ReadyForNewScale" }], createdAt: "2026-11-02T00:00:00Z",
  }];
  let disruptionBudgets: DisruptionBudgetSummary[] = [{
    name: "web-api", namespace: "default", resourceVersion: "41", minAvailable: "2", selector: { app: "web" },
    currentHealthy: 3, desiredHealthy: 2, disruptionsAllowed: 1, expectedPods: 3, observedGeneration: 2, status: "Ready",
    conditions: [{ type: "DisruptionAllowed", status: "True", reason: "SufficientPods" }], createdAt: "2026-11-02T00:00:00Z",
  }];
  const currentNodeDetail = () => ({
    ...nodeDetail,
    unschedulable: nodeSchedulingDisabled,
    resourceVersion: String(nodeResourceVersion),
    labels: nodeLabels,
    taints: nodeTaints,
  });
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();

    if (path === "/api/v1/auth/config" && method === "GET") {
      return json(route, { mode: authMode, providerName: authMode === "token" ? "Kubernetes" : "" });
    }
    if (path === "/api/v1/system/info" && method === "GET") return json(route, options.systemInfo ?? systemInfo);
    if (path === "/api/v1/system/update" && method === "GET") return json(route, options.systemUpdate ?? systemUpdate);
    if (path === "/api/v1/system/egress" && method === "GET") return json(route, egressSettings);
    if (path === "/api/v1/system/egress/preflight" && method === "POST") {
      const body = request.postDataJSON() as EgressSettingsUpdate;
      options.egressPreflightRequests?.push({ method, body, csrf: request.headers()["x-csrf-token"] ?? null });
      return json(route, options.egressPreflight ?? systemEgressPreflight);
    }
    if (path === "/api/v1/system/egress" && method === "PUT") {
      const body = request.postDataJSON() as EgressSettingsUpdate;
      options.egressRequests?.push({ method, body, csrf: request.headers()["x-csrf-token"] ?? null });
      const explicit = body.mode === "explicit";
      egressSettings = {
        ...egressSettings,
        mode: body.mode,
        effectiveMode: body.mode === "bootstrap" ? "environment" : body.mode,
        enabled: explicit,
        httpProxy: explicit ? body.httpProxy : "",
        httpsProxy: explicit ? body.httpsProxy : "",
        noProxy: explicit ? body.noProxy : "",
        username: explicit && !body.clearCredentials ? body.username : "",
        credentialsConfigured: explicit && !body.clearCredentials && Boolean(body.username && (body.password || egressSettings.credentialsConfigured)),
        caConfigured: explicit && !body.clearCA && Boolean(body.caPEM || egressSettings.caConfigured),
        source: body.mode === "bootstrap" ? "bootstrap" : "runtime",
        revision: "egress-2",
        updatedAt: "2026-11-22T09:00:00Z",
      };
      return json(route, egressSettings);
    }
    if (path === "/api/v1/system/update/check" && method === "POST") {
      options.systemUpdateRequests?.push({ method, csrf: request.headers()["x-csrf-token"] ?? null });
      return json(route, options.checkedSystemUpdate ?? checkedSystemUpdate);
    }
    if (path === "/api/v1/session" && method === "GET") {
      return signedIn ? json(route, sessionResponse) : json(route, { code: "unauthorized", message: "authentication required" }, 401);
    }
    if (path === "/api/v1/session" && method === "POST") {
      if (authMode === "token" && request.postDataJSON()?.token !== "e2e-kubernetes-token") {
        return json(route, { code: "unauthorized", message: "authentication required" }, 401);
      }
      signedIn = true;
      return json(route, sessionResponse);
    }
    if (path === "/api/v1/session" && method === "DELETE") {
      signedIn = false;
      return route.fulfill({ status: 204, body: "" });
    }
    if (!signedIn) {
      return json(route, { code: "unauthorized", message: "authentication required" }, 401);
    }
    if (options.expireSessionOnNodes && path === "/api/v1/nodes") {
      signedIn = false;
      return json(route, { code: "unauthorized", message: "authentication required" }, 401);
    }
    if (path.startsWith("/api/v1/diagnostics/") && method === "GET") {
      const parts = path.split("/").filter(Boolean).slice(3);
      const kind = decodeURIComponent(parts[0] ?? "pod");
      const name = decodeURIComponent(parts.at(-1) ?? "unknown");
      const namespace = parts.length >= 3 ? decodeURIComponent(parts[1]) : undefined;
      return json(route, options.diagnosis ? structuredClone(options.diagnosis) : {
        ...diagnosisFixture,
        target: { ...diagnosisFixture.target, kind, namespace, name },
      });
    }
    if (path === "/api/v1/preferences" && method === "GET") return json(route, preferences);
    if (path === "/api/v1/preferences" && method === "PUT") {
      const body = request.postDataJSON() as UserPreferences;
      options.preferenceRequests?.push({ method, body });
      preferences = { ...body, updatedAt: "2026-11-16T00:00:00Z" };
      return json(route, preferences);
    }
    if (path === "/api/v1/container-registries" && method === "GET") return json(route, list(containerRegistries));
    if (path === "/api/v1/container-registries/resolve" && method === "GET") {
      const image = new URL(request.url()).searchParams.get("image") ?? "";
      return json(route, resolveMockRegistryImage(image, containerRegistries));
    }
    if (path === "/api/v1/container-registries" && method === "POST") {
      const body = request.postDataJSON() as ContainerRegistryUpsertInput;
      options.registryRequests?.push({ method, path, body });
      const saved: ContainerRegistry = {
        id: `registry-${containerRegistries.length + 1}`,
        name: body.name,
        endpoint: body.endpoint,
        repositoryPrefix: body.repositoryPrefix,
        authType: body.authType,
        hasCredentials: Boolean(body.credentials?.username || body.credentials?.password || body.credentials?.token),
        hasCustomCa: Boolean(body.credentials?.caPem),
        insecureSkipTlsVerify: Boolean(body.insecureSkipTlsVerify),
        pullSecretName: body.pullSecretName,
        default: Boolean(body.default),
        capabilities: { catalog: true, tags: true },
        createdAt: "2026-11-16T00:00:00Z",
        updatedAt: "2026-11-16T00:00:00Z",
        revision: `registry-revision-${containerRegistries.length + 1}`,
      };
      if (saved.default) containerRegistries = containerRegistries.map((item) => ({ ...item, default: false }));
      containerRegistries = [...containerRegistries, saved];
      return json(route, saved, 201);
    }
    const registryAction = path.match(/^\/api\/v1\/container-registries\/([^/]+)\/(test|repositories|tags)$/);
    if (registryAction) {
      const registryID = decodeURIComponent(registryAction[1]);
      const action = registryAction[2];
      const registry = containerRegistries.find((item) => item.id === registryID);
      if (!registry) return json(route, { code: "not_found", message: "container registry not found" }, 404);
      if (action === "test" && method === "POST") {
        const tested: ContainerRegistry = {
          ...registry,
          lastTest: { ok: true, message: "连接成功", testedAt: "2026-11-16T00:00:00Z", capabilities: { catalog: true, tags: true } },
        };
        containerRegistries = containerRegistries.map((item) => item.id === registryID ? tested : item);
        return json(route, tested);
      }
      if (action === "repositories" && method === "GET") {
        if (options.registryFailures?.repositories) return json(route, { code: "dependency_unavailable", message: "cluster API is unavailable" }, 503);
        const params = new URL(request.url()).searchParams;
        const query = params.get("q")?.trim().toLowerCase() ?? "";
        const host = new URL(registry.endpoint).host;
        const prefix = registry.repositoryPrefix?.replace(/^\/+|\/+$/g, "") ?? "";
        const items = (mockRegistryRepositories[registryID] ?? [])
          .filter((repository) => !prefix || repository === prefix || repository.startsWith(`${prefix}/`))
          .filter((repository) => !query || repository.toLowerCase().includes(query))
          .map((repository) => ({ name: repository, image: `${host}/${repository}` }));
        return json(route, list(items));
      }
      if (action === "tags" && method === "GET") {
        if (options.registryFailures?.tags) return json(route, { code: "dependency_unavailable", message: "cluster API is unavailable" }, 503);
        const params = new URL(request.url()).searchParams;
        const repository = params.get("repository") ?? "";
        const query = params.get("q")?.trim().toLowerCase() ?? "";
        const host = new URL(registry.endpoint).host;
        const items = (mockRegistryTags[`${registryID}/${repository}`] ?? [])
          .filter((tag) => !query || tag.toLowerCase().includes(query))
          .map((tag) => ({ name: tag, image: `${host}/${repository}:${tag}` }));
        return json(route, list(items));
      }
    }
    const registryItemPath = path.match(/^\/api\/v1\/container-registries\/([^/]+)$/);
    if (registryItemPath && (method === "PUT" || method === "DELETE")) {
      const registryID = decodeURIComponent(registryItemPath[1]);
      const registry = containerRegistries.find((item) => item.id === registryID);
      if (!registry) return json(route, { code: "not_found", message: "container registry not found" }, 404);
      if (method === "DELETE") {
        options.registryRequests?.push({ method, path });
        containerRegistries = containerRegistries.filter((item) => item.id !== registryID);
        return json(route, { status: "deleted" });
      }
      const body = request.postDataJSON() as ContainerRegistryUpsertInput;
      const updated: ContainerRegistry = {
        ...registry,
        name: body.name,
        endpoint: body.endpoint,
        repositoryPrefix: body.repositoryPrefix,
        authType: body.authType,
        hasCredentials: body.clearCredentials ? false : Boolean(body.credentials?.username || body.credentials?.password || body.credentials?.token || registry.hasCredentials),
        hasCustomCa: body.clearCredentials ? false : Boolean(body.credentials?.caPem || registry.hasCustomCa),
        insecureSkipTlsVerify: Boolean(body.insecureSkipTlsVerify),
        pullSecretName: body.pullSecretName,
        default: Boolean(body.default),
        updatedAt: "2026-11-16T00:00:00Z",
      };
      options.registryRequests?.push({ method, path, body });
      if (updated.default) containerRegistries = containerRegistries.map((item) => item.id === registryID ? updated : { ...item, default: false });
      else containerRegistries = containerRegistries.map((item) => item.id === registryID ? updated : item);
      return json(route, updated);
    }
    if (path === "/api/v1/overview") return json(route, options.overview ?? overview, options.overviewStatus ?? 200);
    if (path === "/api/v1/resources/discovery") {
      const resources: ResourceDescriptor[] = options.emptyDiscovery ? [] : [
        { group: "", version: "v1", resource: "pods", kind: "Pod", namespaced: true, preferred: true, verbs: ["get", "list", "watch", "create", "delete"], subresources: ["exec", "log", "status"] },
        { group: "", version: "v1", resource: "secrets", kind: "Secret", namespaced: true, preferred: true, verbs: ["get", "list"] },
        { group: "apps", version: "v1", resource: "deployments", kind: "Deployment", namespaced: true, preferred: true, verbs: ["get", "list", "update", "patch"], subresources: ["scale", "status"] },
        { group: "apps", version: "v1", resource: "statefulsets", kind: "StatefulSet", namespaced: true, preferred: true, verbs: ["get", "list", "create", "update", "patch", "delete"] },
        { group: "", version: "v1", resource: "nodes", kind: "Node", namespaced: false, preferred: true, verbs: ["get", "list", "update", "patch"], subresources: ["proxy", "status"] },
        { group: "", version: "v1", resource: "serviceaccounts", kind: "ServiceAccount", namespaced: true, verbs: ["get", "list"] },
        { group: "rbac.authorization.k8s.io", version: "v1", resource: "roles", kind: "Role", namespaced: true, verbs: ["get", "list"] },
        { group: "rbac.authorization.k8s.io", version: "v1", resource: "rolebindings", kind: "RoleBinding", namespaced: true, verbs: ["get", "list"] },
        { group: "rbac.authorization.k8s.io", version: "v1", resource: "clusterroles", kind: "ClusterRole", namespaced: false, verbs: ["get", "list"] },
        { group: "rbac.authorization.k8s.io", version: "v1", resource: "clusterrolebindings", kind: "ClusterRoleBinding", namespaced: false, verbs: ["get", "list"] },
        { group: "networking.k8s.io", version: "v1", resource: "networkpolicies", kind: "NetworkPolicy", namespaced: true, verbs: ["get", "list"] },
        { group: "gateway.networking.k8s.io", version: "v1", resource: "gatewayclasses", kind: "GatewayClass", namespaced: false, preferred: true, verbs: ["get", "list"] },
        { group: "gateway.networking.k8s.io", version: "v1", resource: "gateways", kind: "Gateway", namespaced: true, preferred: true, verbs: ["get", "list"] },
        { group: "gateway.networking.k8s.io", version: "v1", resource: "httproutes", kind: "HTTPRoute", namespaced: true, preferred: true, verbs: ["get", "list"] },
        { group: "networking.istio.io", version: "v1", resource: "virtualservices", kind: "VirtualService", namespaced: true, preferred: true, verbs: ["get", "list"] },
        { group: "policy", version: "v1", resource: "poddisruptionbudgets", kind: "PodDisruptionBudget", namespaced: true, verbs: ["get", "list"] },
        { group: "autoscaling", version: "v2", resource: "horizontalpodautoscalers", kind: "HorizontalPodAutoscaler", namespaced: true, verbs: ["get", "list"] },
        { group: "", version: "v1", resource: "resourcequotas", kind: "ResourceQuota", namespaced: true, verbs: ["get", "list"] },
        { group: "", version: "v1", resource: "limitranges", kind: "LimitRange", namespaced: true, verbs: ["get", "list"] },
        { group: "scheduling.k8s.io", version: "v1", resource: "priorityclasses", kind: "PriorityClass", namespaced: false, verbs: ["get", "list"] },
        { group: "example.io", version: "v1", resource: "widgets", kind: "Widget", namespaced: true, preferred: true, verbs: ["get", "list", "create", "update", "patch", "delete"] },
        { group: "example.io", version: "v1beta1", resource: "widgets", kind: "Widget", namespaced: true, verbs: ["get", "list"] },
        { group: "example.io", version: "v1", resource: "clusterwidgets", kind: "ClusterWidget", namespaced: false, preferred: true, verbs: ["get", "list", "create", "update", "patch", "delete"] },
      ];
      return json(route, { items: resources });
    }
    if (path === "/api/v1/resources/search" && method === "GET") {
      const q = new URL(request.url()).searchParams.get("q")?.trim().toLowerCase() ?? "";
      return json(route, {
        items: q.length >= 2 && "sample-widget".includes(q) ? [{
          apiVersion: "example.io/v1", kind: "Widget", resource: "widgets", name: "sample-widget", namespace: "default",
          resourceVersion: String(widgetRevision), createdAt: "2026-11-02T00:00:00Z",
        }] : [],
        warnings: [],
        truncated: false,
      });
    }
    if (path === "/api/v1/resources/_core/v1/pods" && method === "GET") {
      return json(route, list([{ apiVersion: "v1", kind: "Pod", resource: "pods", name: "web-abcdef-12345", namespace: "default", resourceVersion: "1", createdAt: "2026-11-02T00:00:00Z" }]));
    }
    if (path === "/api/v1/resources/_core/v1/secrets" && method === "GET") {
      return json(route, list([{ apiVersion: "v1", kind: "Secret", resource: "secrets", name: "app-secret", namespace: "default", resourceVersion: "1", createdAt: "2026-11-02T00:00:00Z" }]));
    }
    if (path === "/api/v1/resources/capabilities") {
      const resource = new URL(request.url()).searchParams.get("resource");
      if (resource === "clusterwidgets") {
        return json(route, {
          create: true, update: true, delete: true, scale: false,
          riskLevel: "critical", requireConfirmation: true,
          riskReasons: ["这是测试中的集群级高风险资源", "写入会影响全部命名空间"],
        });
      }
      return json(route, { create: true, update: true, delete: true, scale: false, riskLevel: "normal", requireConfirmation: false });
    }
    if (path === "/api/v1/resources/schema") {
      const params = new URL(request.url()).searchParams;
      const resource = params.get("resource") ?? "widgets";
      if (resource === "statefulsets") {
        return json(route, {
          group: "apps", version: "v1", resource, kind: "StatefulSet", source: "openapi-v2",
          schema: { type: "object", properties: { apiVersion: { type: "string" }, kind: { type: "string" }, metadata: { $ref: "#/definitions/meta" }, spec: { $ref: "#/definitions/spec" } } },
          definitions: {
            meta: { type: "object", required: ["name"], properties: { name: { type: "string" }, namespace: { type: "string" } } },
            spec: { type: "object", properties: { serviceName: { type: "string" }, replicas: { type: "integer" }, selector: { type: "object" }, template: { type: "object" } } },
          },
        });
      }
      const kind = resource === "clusterwidgets" ? "ClusterWidget" : "Widget";
      return json(route, {
        group: "example.io", version: params.get("version") ?? "v1", resource, kind, source: "openapi-v2",
        schema: {
          type: "object", required: ["metadata", "spec"],
          properties: {
            apiVersion: { type: "string" }, kind: { type: "string" },
            metadata: { $ref: "#/definitions/io.k8s.apimachinery.pkg.apis.meta.v1.ObjectMeta" },
            spec: { $ref: "#/definitions/example.io.v1.WidgetSpec" },
          },
        },
        definitions: {
          "io.k8s.apimachinery.pkg.apis.meta.v1.ObjectMeta": { type: "object", required: ["name"], properties: { name: { type: "string" }, namespace: { type: "string" } } },
          "example.io.v1.WidgetSpec": { type: "object", required: ["size"], properties: { size: { type: "string", enum: ["small", "large"], title: "尺寸" }, replicas: { type: "integer", title: "副本数" } } },
        },
      });
    }
    if (path === "/api/v1/resources/example.io/v1/widgets" && method === "GET") {
      return json(route, list([{
        apiVersion: "example.io/v1", kind: "Widget", resource: "widgets", name: "sample-widget", namespace: "default",
        resourceVersion: String(widgetRevision), createdAt: "2026-11-02T00:00:00Z", labels: { app: "demo" },
      }]));
    }
    if (path === "/api/v1/resources/example.io/v1beta1/widgets" && method === "GET") {
      return json(route, list([{
        apiVersion: "example.io/v1beta1", kind: "Widget", resource: "widgets", name: "sample-widget", namespace: "default",
        resourceVersion: String(widgetRevision), createdAt: "2026-11-02T00:00:00Z", labels: { app: "demo" },
      }]));
    }
    if (path === "/api/v1/resources/example.io/v1/clusterwidgets" && method === "GET") {
      return json(route, list([{
        apiVersion: "example.io/v1", kind: "ClusterWidget", resource: "clusterwidgets", name: "sample-cluster-widget",
        resourceVersion: String(widgetRevision), createdAt: "2026-11-02T00:00:00Z",
      }]));
    }
    if (path === "/api/v1/resources/apps/v1/statefulsets" && method === "GET") return json(route, list([]));
    if (/^\/api\/v1\/resources\/example\.io\/v1(?:beta1)?\/widgets\/sample-widget$/.test(path) && method === "GET") {
      const version = path.includes("v1beta1") ? "v1beta1" : "v1";
      return json(route, {
        apiVersion: `example.io/${version}`, kind: "Widget", name: "sample-widget", namespace: "default",
        resourceVersion: String(widgetRevision), createdAt: "2026-11-02T00:00:00Z", labels: { app: "demo" }, annotations: {},
        object: { apiVersion: `example.io/${version}`, kind: "Widget", metadata: { name: "sample-widget", namespace: "default" }, spec: { size: "small" } },
        yaml: `apiVersion: example.io/${version}\nkind: Widget\nmetadata:\n  name: sample-widget\n  namespace: default\nspec:\n  size: small\n`,
      });
    }
    if (path === "/api/v1/resources/example.io/v1/widgets" && method === "POST") {
      widgetRevision++;
      return json(route, { apiVersion: "example.io/v1", kind: "Widget", name: "created-widget", namespace: "default", object: {}, yaml: "" }, 201);
    }
    if (path === "/api/v1/resources/example.io/v1/widgets/sample-widget" && method === "PUT") {
      widgetRevision++;
      return json(route, { apiVersion: "example.io/v1", kind: "Widget", name: "sample-widget", namespace: "default", object: {}, yaml: "" });
    }
    if (path === "/api/v1/resources/example.io/v1/widgets/sample-widget" && method === "DELETE") {
      return json(route, { status: "deleting" }, 202);
    }
    if (path === "/api/v1/cluster/config") return json(route, clusterConfiguration);
    if (path === "/api/v1/capabilities") return json(route, sessionResponse.capabilities);
    if (path === "/api/v1/resilience/autoscalers" && method === "GET") return json(route, list(autoscalers));
    if (path === "/api/v1/resilience/autoscalers" && method === "POST") {
      const body = request.postDataJSON() as { name: string; namespace: string; targetKind: string; targetName: string; minReplicas: number; maxReplicas: number; cpuUtilization?: number; memoryUtilization?: number };
      const created: AutoscalerSummary = {
        ...autoscalers[0], name: body.name, namespace: body.namespace, targetKind: body.targetKind, targetName: body.targetName,
        minReplicas: body.minReplicas, maxReplicas: body.maxReplicas, resourceVersion: "32", currentReplicas: body.minReplicas,
        desiredReplicas: body.minReplicas, metrics: [
          ...(body.cpuUtilization ? [{ type: "Resource", resource: "cpu", current: "35%", target: `${body.cpuUtilization}%`, currentUtilization: 35, targetUtilization: body.cpuUtilization }] : []),
          ...(body.memoryUtilization ? [{ type: "Resource", resource: "memory", current: "40%", target: `${body.memoryUtilization}%`, currentUtilization: 40, targetUtilization: body.memoryUtilization }] : []),
        ],
      };
      autoscalers = [...autoscalers, created];
      return json(route, created, 201);
    }
    if (path === "/api/v1/resilience/autoscalers/default/web-api" && method === "PUT") {
      const body = request.postDataJSON() as { minReplicas: number; maxReplicas: number; cpuUtilization?: number; memoryUtilization?: number };
      const updated: AutoscalerSummary = { ...autoscalers[0], minReplicas: body.minReplicas, maxReplicas: body.maxReplicas, resourceVersion: "33" };
      autoscalers = [updated, ...autoscalers.slice(1)];
      return json(route, updated);
    }
    if (path === "/api/v1/resilience/autoscalers/default/web-api" && method === "DELETE") {
      autoscalers = autoscalers.filter((item) => item.name !== "web-api");
      return json(route, { status: "deleting" }, 202);
    }
    if (path === "/api/v1/resilience/disruption-budgets" && method === "GET") return json(route, list(disruptionBudgets));
    if (path === "/api/v1/resilience/disruption-budgets" && method === "POST") {
      const body = request.postDataJSON() as { name: string; namespace: string; minAvailable?: string; maxUnavailable?: string; selector: Record<string, string> };
      const created: DisruptionBudgetSummary = {
        ...disruptionBudgets[0], name: body.name, namespace: body.namespace, minAvailable: body.minAvailable,
        maxUnavailable: body.maxUnavailable, selector: body.selector, resourceVersion: "42",
      };
      disruptionBudgets = [...disruptionBudgets, created];
      return json(route, created, 201);
    }
    if (path === "/api/v1/resilience/disruption-budgets/default/web-api" && method === "PUT") {
      const body = request.postDataJSON() as { minAvailable?: string; maxUnavailable?: string; selector: Record<string, string> };
      const updated: DisruptionBudgetSummary = { ...disruptionBudgets[0], minAvailable: body.minAvailable, maxUnavailable: body.maxUnavailable, selector: body.selector, resourceVersion: "43" };
      disruptionBudgets = [updated, ...disruptionBudgets.slice(1)];
      return json(route, updated);
    }
    if (path === "/api/v1/resilience/disruption-budgets/default/web-api" && method === "DELETE") {
      disruptionBudgets = disruptionBudgets.filter((item) => item.name !== "web-api");
      return json(route, { status: "deleting" }, 202);
    }
    if (path === "/api/v1/resilience/verticalpodautoscalers" && method === "GET") return json(route, list([]));
    if (path === "/api/v1/capabilities/review" && method === "GET") {
      const params = new URL(request.url()).searchParams;
      const resource = params.get("resource") ?? "pods";
      const allowed = resource !== "secrets";
      const review: AccessReview = {
        verb: params.get("verb") ?? "get",
        apiGroup: params.get("apiGroup") ?? "",
        resource,
        subresource: params.get("subresource") ?? "",
        namespace: params.get("namespace") ?? "",
        name: params.get("name") ?? "",
        allowed,
        reason: allowed ? "allowed" : "rbac_denied",
        guidance: allowed ? "当前身份拥有该操作权限。" : "Kubernetes RBAC 未授权当前身份执行该操作，请检查 RoleBinding。",
        kubectlCommand: `kubectl auth can-i ${params.get("verb") ?? "get"} ${resource}${params.get("namespace") ? ` --namespace ${params.get("namespace")}` : ""}`,
      };
      return json(route, review);
    }
    if (path === "/api/v1/access/tokens/review" && method === "POST") {
      const body = request.postDataJSON() as { token: string; verb: string; apiGroup?: string; resource: string; subresource?: string; namespace?: string; name?: string; rulesNamespace?: string };
      if (body.token.trim() === "invalid-token") {
        return json(route, { code: "unauthorized", message: "authentication required" }, 401);
      }
      const allowed = body.resource !== "secrets";
      return json(route, {
        identity: { username: "operator@example.test", groups: ["dosh-operators"], admin: false },
        review: {
          verb: body.verb,
          apiGroup: body.apiGroup ?? "",
          resource: body.resource,
          subresource: body.subresource ?? "",
          namespace: body.namespace ?? "",
          name: body.name ?? "",
          allowed,
          reason: allowed ? "allowed" : "rbac_denied",
          guidance: allowed ? "Token 身份拥有该操作权限。" : "Token 身份未被 Kubernetes RBAC 授权。",
          kubectlCommand: `kubectl auth can-i ${body.verb} ${body.resource}${body.subresource ? `/${body.subresource}` : ""}${body.namespace ? ` --namespace ${body.namespace}` : ""}`,
        } satisfies AccessReview,
        rulesNamespace: body.rulesNamespace ?? body.namespace ?? "default",
        rules: [
          { verbs: ["get", "list", "watch"], apiGroups: [""], resources: ["pods", "services"] },
          { verbs: ["create"], apiGroups: [""], resources: ["pods/exec"] },
          { verbs: ["get", "patch"], apiGroups: ["example.io"], resources: ["widgets"], resourceNames: ["sample-widget"] },
        ],
      });
    }
    if (path === "/api/v1/access/tokens" && method === "POST") {
      const body = request.postDataJSON() as { name?: string; namespace: string; ttlSeconds: number; rules: Array<{ verbs: string[]; apiGroups?: string[]; resources: string[]; resourceNames?: string[] }> };
      return json(route, {
        token: "e2e-issued-access-token",
        namespace: body.namespace,
        serviceAccount: "dosh-access-e2e-1234abcd",
        createdAt: "2026-11-24T01:00:00Z",
        expiresAt: "2026-11-24T02:00:00Z",
        rules: body.rules,
      }, 201);
    }
    if (path === "/api/v1/access/tokens/cleanup" && method === "POST") {
      return json(route, { deleted: 2 });
    }
    if (path === "/api/v1/nodes") return json(route, list([{ ...nodeSummary, unschedulable: nodeSchedulingDisabled }]));
    if (path === "/api/v1/nodes/worker-0001") return json(route, currentNodeDetail());
    if (path === "/api/v1/nodes/worker-0001/drain-plan" && method === "GET") return json(route, nodeDrainPlan);
    if (path === "/api/v1/nodes/worker-0001/drain" && method === "POST") return json(route, nodeDrainResult);
    if (path === "/api/v1/nodes/worker-0001/labels" && method === "PUT") {
      const body = request.postDataJSON() as { labels: Record<string, string>; resourceVersion: string };
      options.nodeMetadataRequests?.push({ method, path, csrf: request.headers()["x-csrf-token"] ?? null, body });
      if (body.resourceVersion !== String(nodeResourceVersion)) return json(route, { code: "conflict", message: "resource changed since it was loaded" }, 409);
      nodeLabels = { ...body.labels };
      nodeResourceVersion++;
      return json(route, currentNodeDetail());
    }
    if (path === "/api/v1/nodes/worker-0001/taints" && method === "PUT") {
      const body = request.postDataJSON() as { taints: NodeDetail["taints"]; resourceVersion: string };
      options.nodeMetadataRequests?.push({ method, path, csrf: request.headers()["x-csrf-token"] ?? null, body });
      if (body.resourceVersion !== String(nodeResourceVersion)) return json(route, { code: "conflict", message: "resource changed since it was loaded" }, 409);
      nodeTaints = body.taints.map((taint) => ({ ...taint, timeAdded: taint.timeAdded ?? "2026-11-06T08:00:00Z" }));
      nodeResourceVersion++;
      return json(route, currentNodeDetail());
    }
    if (path === "/api/v1/nodes/worker-0001/cordon" && method === "POST") {
      options.nodeSchedulingRequests?.push({ method, path, csrf: request.headers()["x-csrf-token"] ?? null });
      nodeSchedulingDisabled = true;
      return json(route, { ...nodeSummary, unschedulable: true });
    }
    if (path === "/api/v1/nodes/worker-0001/uncordon" && method === "POST") {
      options.nodeSchedulingRequests?.push({ method, path, csrf: request.headers()["x-csrf-token"] ?? null });
      nodeSchedulingDisabled = false;
      return json(route, { ...nodeSummary, unschedulable: false });
    }
    if (path === "/api/v1/workloads") {
      const params = new URL(request.url()).searchParams;
      const q = params.get("q")?.trim() ?? "";
      const namespace = params.get("namespace")?.trim() ?? "";
      const kind = params.get("kind")?.trim().toLowerCase() ?? "";
      const status = params.get("status")?.trim().toLowerCase() ?? "";
      const items = [workloadSummary].filter((item) => (
        (!q || item.name.includes(q))
        && (!namespace || item.namespace === namespace)
        && (!kind || item.kind.toLowerCase() === kind)
        && (!status || item.status.toLowerCase() === status)
      ));
      return json(route, list(items));
    }
    if (path === "/api/v1/workloads/create/preview" && method === "POST") {
      const body = request.postDataJSON() as { kind: string; name: string };
      const kind = body.kind === "cronjob" ? "CronJob" : body.kind === "statefulset" ? "StatefulSet" : body.kind === "daemonset" ? "DaemonSet" : body.kind === "job" ? "Job" : "Deployment";
      return json(route, { yaml: `apiVersion: apps/v1\nkind: ${kind}\nmetadata:\n  name: ${body.name}\n` });
    }
    if (path === "/api/v1/workloads/create" && method === "POST") {
      const body = request.postDataJSON() as { kind: string; name: string; namespace: string };
      options.workloadCreateRequests?.push(body as WorkloadRequestBody);
      const kind = body.kind === "cronjob" ? "CronJob" : body.kind === "statefulset" ? "StatefulSet" : body.kind === "daemonset" ? "DaemonSet" : body.kind === "job" ? "Job" : "Deployment";
      return json(route, { ...workloadSummary, kind, name: body.name, namespace: body.namespace, images: ["nginx:alpine"] }, 201);
    }
    if (path === "/api/v1/workloads/deployment/default/multi" && method === "GET") {
      return json(route, { ...workloadDetail, name: "multi", images: ["nginx:alpine", "envoy:1"] });
    }
    if (path === "/api/v1/workloads/statefulset/default/db" && method === "GET") {
      return json(route, {
        ...workloadDetail, kind: "StatefulSet", name: "db", images: ["nginx:alpine"],
        rollout: { strategy: "RollingUpdate", partition: 1, observedGeneration: 4, updatedReplicas: 1, readyReplicas: 2, availableReplicas: 2, unavailableReplicas: 0 },
      });
    }
    if (path === "/api/v1/workloads/statefulset/default/db/rollout" && method === "POST") {
      return json(route, { status: "updated" });
    }
    if (path === "/api/v1/workloads/daemonset/default/agent" && method === "GET") {
      return json(route, {
        ...workloadDetail, kind: "DaemonSet", name: "agent", images: ["agent:2"],
        rollout: { strategy: "RollingUpdate", maxSurge: "0", maxUnavailable: "1", observedGeneration: 7, updatedReplicas: 3, readyReplicas: 3, availableReplicas: 3, unavailableReplicas: 0 },
      });
    }
    if (path === "/api/v1/workloads/daemonset/default/agent/rollout" && method === "POST") {
      return json(route, { status: "updated" });
    }
    if (path === "/api/v1/namespaces") {
      const query = new URL(request.url()).searchParams.get("q")?.trim() ?? "";
      return json(route, list([
        { name: "default", status: "Active", createdAt: "2026-11-02T00:00:00Z" },
        { name: "production", status: "Active", createdAt: "2026-11-02T00:00:00Z" },
      ].filter((item) => item.name.includes(query))));
    }
    if (path === "/api/v1/namespaces/default") return json(route, {
      name: "default",
      status: "Active",
      labels: { "kubernetes.io/metadata.name": "default" },
      annotations: { owner: "platform" },
      createdAt: "2026-11-02T00:00:00Z",
      resourceQuotas: [{
        name: "compute",
        hard: { "requests.cpu": "2", "requests.memory": "2Gi" },
        used: { "requests.cpu": "1", "requests.memory": "1Gi" },
        createdAt: "2026-11-02T00:00:00Z",
      }],
      limitRanges: [{
        name: "container-defaults",
        limits: [{
          type: "Container",
          min: { cpu: "50m" },
          max: { cpu: "1" },
          default: { cpu: "500m" },
          defaultRequest: { cpu: "100m" },
        }],
        createdAt: "2026-11-02T00:00:00Z",
      }],
    });
    if (path === "/api/v1/namespaces/production" && method === "GET") return json(route, {
      name: "production",
      status: "Active",
      resourceVersion: "17",
      labels: { "kubernetes.io/metadata.name": "production" },
      annotations: {},
      createdAt: "2026-11-02T00:00:00Z",
      resourceQuotas: [],
      limitRanges: [],
    });
    if (path === "/api/v1/namespaces/production" && method === "DELETE") {
      return json(route, { status: "deleting" }, 202);
    }
    if (path === "/api/v1/workloads/deployment/default/web") return json(route, workloadDetail);
    if (path === "/api/v1/workloads/deployment/default/web/containers" && method === "GET") return json(route, workloadContainerInventory);
    if (path === "/api/v1/workloads/deployment/default/web/pod-template" && method === "GET") return json(route, workloadPodTemplate);
    if (path === "/api/v1/workloads/deployment/default/web/pod-template" && method === "POST") {
      const body = request.postDataJSON() as WorkloadPodTemplateUpdateInput;
      const result: WorkloadPodTemplateResult = {
        ...workloadPodTemplate,
        template: body.template,
        resourceVersion: "43",
        changed: true,
        diff: [{ path: "spec.containers[0].image", before: "nginx:alpine", after: "registry.example.test/web:2" }],
        rollout: { effect: "rollingUpdate", message: "模板已保存，将创建新的 ReplicaSet 并触发滚动发布" },
        newWarnings: [],
      };
      return json(route, result);
    }
    if (path === "/api/v1/workloads/deployment/default/web/logs") {
      return route.fulfill({
        status: 200,
        contentType: "application/x-ndjson; charset=utf-8",
        body: workloadLogFrames(
          { pod: "web-abcdef-12345", container: "web", data: "aggregate log from web instance" },
          { pod: "web-abcdef-67890", container: "web", data: "aggregate log from second instance" },
        ),
      });
    }
    if (path === "/api/v1/workloads/deployment/default/web/scale" && method === "POST") {
      return json(route, { status: "ok" });
    }
    if (path === "/api/v1/workloads/deployment/default/web/restart" && method === "POST") {
      return json(route, { status: "ok" });
    }
    if (path === "/api/v1/workloads/deployment/default/web/image" && method === "POST") {
      return json(route, { status: "updated" });
    }
    if (path === "/api/v1/workloads/deployment/default/web/containers/web/config" && method === "PUT") {
      return json(route, { status: "updated" });
    }
    if (path === "/api/v1/workloads/deployment/default/web/revisions" && method === "GET") return json(route, { items: workloadRevisions });
    if (path === "/api/v1/workloads/deployment/default/web/rollback" && method === "POST") return json(route, { status: "updated" });
    if (path === "/api/v1/workloads/deployment/default/web/rollout" && method === "POST") {
      options.workloadRolloutRequests?.push(request.postDataJSON() as WorkloadRequestBody);
      return json(route, { status: "updated" });
    }
    if (path === "/api/v1/workloads/cronjob/default/backup" && method === "GET") return json(route, cronJobDetail);
    if (path === "/api/v1/workloads/cronjob/default/backup/suspend" && method === "POST") {
      return json(route, { status: "updated" });
    }
    if (path === "/api/v1/workloads/cronjob/default/backup/run" && method === "POST") {
      options.cronJobRunRequests?.push(request.postDataJSON() as WorkloadRequestBody);
      return json(route, { ...workloadSummary, kind: "Job", name: "backup-manual-demo", namespace: "default" }, 201);
    }
    if (path === "/api/v1/workloads/job/default/backup-manual-demo" && method === "GET") {
      return json(route, { ...workloadDetail, kind: "Job", name: "backup-manual-demo" });
    }
    if (path === "/api/v1/pods") return json(route, list([listedPod]));
    if (path === "/api/v1/pods/default/web-abcdef-12345/ephemeral-containers" && method === "POST") {
      options.ephemeralRequests?.push(request.postDataJSON() as { image: string; targetContainerName?: string; shell?: string });
      return json(route, { name: "debug-e2e01", status: "created" }, 201);
    }
    if (path === "/api/v1/pods/default/web-abcdef-12345") return json(route, podDetail);
    const podDetailMatch = path.match(/^\/api\/v1\/pods\/default\/([^/]+)$/);
    if (podDetailMatch && method === "GET") return json(route, { ...podDetail, name: decodeURIComponent(podDetailMatch[1]) });
    if (path === "/api/v1/pods/default/web-abcdef-12345/logs") {
      return route.fulfill({
        status: 200,
        contentType: "application/x-ndjson; charset=utf-8",
        body: logFrames(
          "hello from dosh log stream",
          "request served by web-abcdef-12345",
          '<img src=x onerror="window.__doshXss=true"> DOSH_E2E_HTML_MARKER',
          "\u001b[31mANSI_RED\u001b[0m",
          "\u001b]8;;javascript:alert(1)\u0007ANSI_LINK\u001b]8;;\u0007",
        ),
      });
    }
    if (path === "/api/v1/services/default/web" && method === "GET") return json(route, services.find((item) => item.name === "web") ?? serviceDetail);
    if (path === "/api/v1/services" && method === "POST") {
      const body = request.postDataJSON() as { name: string; namespace: string; type: string; headless?: boolean; selector: Record<string, string>; ports: Array<{ name?: string; protocol?: string; port: number; targetPort?: number }> };
      const created: ServiceDetail = {
        ...serviceDetail,
        name: body.name,
        namespace: body.namespace,
        resourceVersion: "50",
        type: body.type,
        headless: Boolean(body.headless),
        clusterIP: body.headless ? "None" : "10.96.0.50",
        selector: body.selector,
        ports: body.ports.map((port) => ({ name: port.name, protocol: port.protocol ?? "TCP", port: port.port, targetPort: String(port.targetPort ?? port.port) })),
        endpointCount: 0,
        endpoints: [],
      };
      services.push(created);
      return json(route, created, 201);
    }
    if (path === "/api/v1/services/default/web" && method === "PUT") {
      const body = request.postDataJSON() as { type: string; selector: Record<string, string>; ports: Array<{ name?: string; protocol?: string; port: number; targetPort?: number }>; resourceVersion?: string };
      const current = services.find((item) => item.name === "web") ?? serviceDetail;
      const updated: ServiceDetail = {
        ...current,
        resourceVersion: "43",
        type: body.type,
        selector: body.selector,
        ports: body.ports.map((port) => ({ name: port.name, protocol: port.protocol ?? "TCP", port: port.port, targetPort: String(port.targetPort ?? port.port) })),
      };
      services = services.map((item) => item.name === "web" ? updated : item);
      return json(route, updated);
    }
    if (path === "/api/v1/services/default/web" && method === "DELETE") {
      services = services.filter((item) => item.name !== "web");
      return json(route, { status: "deleting" }, 202);
    }
    if (path === "/api/v1/ingresses/default/web") return json(route, ingressDetail);
    if (path === "/api/v1/events") return json(route, list([]));
    if (path === "/api/v1/audit-events") {
      const params = new URL(request.url()).searchParams;
      const records = [{
        id: 42,
        timestamp: "2026-11-04T06:00:00Z",
        user: "alice@example.test",
        groups: ["dosh-admins"],
        action: "scale",
        resource: "deployment",
        namespace: "production",
        name: "web-api",
        result: "success",
        requestId: "req-audit-42",
      }].filter((record) => (
        (!params.get("namespace") || record.namespace === params.get("namespace"))
        && (!params.get("action") || record.action === params.get("action"))
        && (!params.get("result") || record.result === params.get("result"))
        && (!params.get("q") || JSON.stringify(record).includes(params.get("q") ?? ""))
      ));
      return json(route, list(records));
    }
    if (path === "/api/v1/audit-events/actions" && method === "GET") {
      return json(route, { items: ["diagnose", "run-cronjob", "scale"] });
    }
    if (path === "/api/v1/audit-events/export" && method === "GET") {
      const format = new URL(request.url()).searchParams.get("format") ?? "csv";
      if (format === "json") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: { "Content-Disposition": 'attachment; filename="dosh-audit-e2e.json"' },
          body: JSON.stringify({ exportedAt: "2026-11-04T06:00:00Z", count: 1, items: [] }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "text/csv; charset=utf-8",
        headers: { "Content-Disposition": 'attachment; filename="dosh-audit-e2e.csv"' },
        body: "id,timestamp,user,groups,action,resource,namespace,name,result,requestId,error,details\n42,2026-11-04T06:00:00Z,alice@example.test,dosh-admins,scale,deployment,production,web-api,success,req-audit-42,,{}\n",
      });
    }
    if (path === "/api/v1/yaml") {
      const params = new URL(request.url()).searchParams;
      if (params.get("type") === "secret") return json(route, {
        kind: "Secret",
        namespace: "default",
        name: "app-secret",
        yaml: "apiVersion: v1\nkind: Secret\nmetadata:\n  name: app-secret\n  namespace: default\ndata:\n  token: dG9rZW49YWJjCg==\n",
      });
      return json(route, {
        kind: "Pod",
        namespace: "default",
        name: "web-abcdef-12345",
        yaml: "apiVersion: v1\nkind: Pod\nmetadata:\n  name: web-abcdef-12345\n",
      });
    }
    if (path === "/api/v1/yaml/apply" && method === "POST") {
      const body = request.postDataJSON() as { yaml: string };
      const kind = body.yaml.match(/^kind:\s*(\S+)/m)?.[1] ?? "Deployment";
      const name = body.yaml.match(/^  name:\s*(\S+)/m)?.[1] ?? "web";
      return json(route, { kind, namespace: "default", name, yaml: body.yaml });
    }
    if (path === "/api/v1/storage/center" && method === "GET") return json(route, storageCenterFixture);
    if (path === "/api/v1/storage/center/preflight" && method === "POST") return json(route, storagePreflightFixture);
    if (path === "/api/v1/storage/center/verify" && method === "POST") return json(route, storageVerificationFixture);
    if (path === "/api/v1/storageclasses" && method === "GET") {
      const q = new URL(request.url()).searchParams.get("q") ?? "";
      return json(route, list([
        { name: "data-standard", provisioner: "csi.example.test", reclaimPolicy: "Delete", volumeBinding: "Immediate", default: true, createdAt: "2026-11-02T00:00:00Z" },
        { name: "logs-fast", provisioner: "csi.example.test", reclaimPolicy: "Retain", volumeBinding: "WaitForFirstConsumer", default: false, createdAt: "2026-11-02T00:00:00Z" },
      ].filter((item) => item.name.includes(q))));
    }
    if (path === "/api/v1/storageclasses" && method === "POST") {
      const body = request.postDataJSON() as { name: string };
      return json(route, { ...storageClassDetail, name: body.name, resourceVersion: "31" }, 201);
    }
    if (path === "/api/v1/storageclasses/data-standard") return json(route, storageClassDetail);
    if (path === "/api/v1/persistentvolumes" && method === "GET") return json(route, list([]));
    if (path === "/api/v1/persistentvolumes" && method === "POST") {
      const body = request.postDataJSON() as { name: string; capacityBytes: number; csi?: { driver?: string; volumeHandle?: string } };
      return json(route, { ...persistentVolumeDetail, name: body.name, capacityBytes: body.capacityBytes, status: "Available", claim: undefined, csiDriver: body.csi?.driver, source: { type: "CSI", csiDriver: body.csi?.driver, csiVolumeHandle: body.csi?.volumeHandle }, resourceVersion: "32" }, 201);
    }
    if (path === "/api/v1/persistentvolumes/pv-data") return json(route, persistentVolumeDetail);
    if (path === "/api/v1/persistentvolumeclaims" && method === "GET") return json(route, list([]));
    if (path === "/api/v1/persistentvolumeclaims" && method === "POST") {
      const body = request.postDataJSON() as { name: string; namespace: string; requestedCapacityBytes: number };
      return json(route, { ...persistentVolumeClaimDetail, name: body.name, namespace: body.namespace, requestedCapacityBytes: body.requestedCapacityBytes, status: "Pending", resourceVersion: "33" }, 201);
    }
    if (path === "/api/v1/persistentvolumeclaims/production/data-claim") return json(route, persistentVolumeClaimDetail);
    if (path === "/api/v1/volume-snapshots/feature") return json(route, { available: true, apiVersion: "snapshot.storage.k8s.io/v1", classes: ["csi-snap"], defaultClass: "csi-snap" });
    if (path === "/api/v1/volume-snapshots" && method === "GET") return json(route, list([volumeSnapshot]));
    if (path === "/api/v1/volume-snapshots" && method === "POST") {
      const body = request.postDataJSON() as { name: string; namespace: string; sourcePvc: string; volumeSnapshotClassName?: string };
      return json(route, { ...volumeSnapshot, ...body, status: "Pending", readyToUse: false, createdAt: new Date().toISOString(), resourceVersion: "34" }, 201);
    }
    if (path === "/api/v1/services" && method === "GET") return json(route, list(services));
    if (path === "/api/v1/ingresses") return json(route, list([{
      name: "web", namespace: "default", class: "nginx", createdAt: "2026-11-02T00:00:00Z",
      paths: [{ host: "web.example.test", path: "/", pathType: "Prefix", service: "web", port: "80", targetStatus: "Ready" }], tlsHosts: ["web.example.test"],
    }]));
    if (path === "/api/v1/ingressclasses") {
      const q = new URL(request.url()).searchParams.get("q") ?? "";
      const items = options.noIngressController ? [] : [{
        name: "nginx", controller: "k8s.io/ingress-nginx", default: true, createdAt: "2026-11-02T00:00:00Z",
      }].filter((item) => item.name.includes(q) || item.controller.includes(q));
      return json(route, list(items));
    }
    if (path === "/api/v1/network/gateway-api" && method === "GET") return json(route, {
      available: true,
      version: "v1",
      classes: [{ name: "public-gateway", controller: "example.net/gateway", status: "Ready", conditions: [{ type: "Accepted", status: "True", reason: "Accepted" }], createdAt: "2026-11-02T00:00:00Z", apiVersion: "gateway.networking.k8s.io/v1", resource: "gatewayclasses" }],
      gateways: [{ name: "edge", namespace: "default", className: "public-gateway", addresses: [{ type: "IPAddress", value: "192.0.2.10" }], listeners: [{ name: "http", protocol: "HTTP", port: 80, hostname: "web.example.test" }], status: "Ready", createdAt: "2026-11-02T00:00:00Z", apiVersion: "gateway.networking.k8s.io/v1", resource: "gateways" }],
      routes: [{ kind: "HTTPRoute", name: "web", namespace: "default", hostnames: ["web.example.test"], parentRefs: [{ name: "edge", namespace: "default", kind: "Gateway" }], rules: [{ matches: [{ path: "/", pathType: "PathPrefix" }], backends: [{ name: "web", port: "80" }] }], status: "Ready", createdAt: "2026-11-02T00:00:00Z", apiVersion: "gateway.networking.k8s.io/v1", resource: "httproutes" }],
      generatedAt: "2026-11-02T00:00:00Z",
    });
    if (path === "/api/v1/network/policies" && method === "GET") return json(route, {
      items: [{
        name: "web-policy", namespace: "default", podSelector: { app: "web" }, policyTypes: ["Ingress", "Egress"], matchedPods: 1,
        ingress: [{ peers: [{ namespaceSelector: { team: "platform" } }], ports: [{ protocol: "TCP", port: "80" }] }],
        egress: [{ peers: [{ podSelector: { tier: "db" } }], ports: [] }],
        warnings: ["出站策略未明确放行 DNS 53/TCP 或 UDP；源 Pod 的域名解析可能失败"],
        createdAt: "2026-11-02T00:00:00Z", apiVersion: "networking.k8s.io/v1", resource: "networkpolicies",
      }],
      generatedAt: "2026-11-02T00:00:00Z",
    });
    if (path === "/api/v1/network/connectivity" && method === "GET") return json(route, {
      verdict: "blocked", summary: "目标 Pod Ingress 策略拒绝该流量",
      source: { name: "web-abcdef-12345", namespace: "default", ip: "10.244.1.10", status: "Running" },
      destination: { name: "web", namespace: "default", type: "ClusterIP", clusterIP: "10.96.0.10", headless: false },
      dns: { name: "web.default.svc.cluster.local", clusterIP: "10.96.0.10", headless: false, explanation: "ClusterIP Service 通过 kube-proxy 转发" },
      port: { servicePort: 80, targetPort: "8080", protocol: "TCP" },
      endpoints: [{ pod: "web-abcdef-12345", podIP: "10.244.1.10", ready: true, egressAllowed: true, ingressAllowed: false, allowed: "blocked", reasons: ["ingress policy web-policy did not allow the peer"] }],
      checks: [{ id: "service-port", label: "Service 端口映射", status: "pass", message: "TCP/80 → 8080" }],
      egressPolicies: [], ingressPolicies: [{ name: "web-policy", namespace: "default", direction: "Ingress", selected: true, allowed: false, reason: "没有匹配的允许规则" }],
      findings: [], warnings: [], generatedAt: "2026-11-02T00:00:00Z",
    });
    if (path === "/api/v1/configmaps") return json(route, list([{
      name: "app-config", namespace: "default", keys: ["mode"], dataBytes: 12, createdAt: "2026-11-02T00:00:00Z",
    }]));
    if (path === "/api/v1/secrets") return json(route, list([{
      name: "app-secret", namespace: "default", type: "Opaque", keys: [{ key: "token", size: 16 }], createdAt: "2026-11-02T00:00:00Z",
    }]));
    if (path === "/api/v1/secrets/default/app-secret/reveal" && method === "POST") return json(route, {
      name: "app-secret", namespace: "default", type: "Opaque",
      keys: [{ key: "token", size: 10 }, { key: "blob", size: 3 }], createdAt: "2026-11-02T00:00:00Z",
      data: { token: "dG9rZW49YWJjCg==", blob: "AP8K" },
    });
    if (path === "/api/v1/helm/releases" && method === "GET") return json(route, { items: [helmReleaseSummary], warnings: [] });
    if (path === "/api/v1/helm/releases/default/web/diff" && method === "GET") return json(route, helmReleaseDiff);
    if (path === "/api/v1/helm/releases/default/web/upgrade/preview" && method === "POST") return json(route, helmUpgradePreview);
    if (path === "/api/v1/helm/releases/default/web/upgrade" && method === "POST") return json(route, helmUpgradeResult, 202);
    if (path === "/api/v1/helm/releases/default/web/rollback" && method === "POST") return json(route, helmRollbackResult, 202);
    if (path === "/api/v1/helm/releases/default/web/test" && method === "POST") return json(route, helmReleaseTestResult);
    if (path === "/api/v1/helm/releases/default/web" && method === "GET") return json(route, helmReleaseDetail);
    if (path === "/api/v1/helm/cache" && method === "GET") return json(route, {
      root: "/var/lib/dosh", limitBytes: 2147483648, totalBytes: 15728640, indexBytes: 5242880,
      packageBytes: 10485760, indexCount: 2, packageCount: 4,
      oldestAt: "2026-11-18T08:00:00Z", newestAt: "2026-11-20T08:00:00Z",
    });
    if (path === "/api/v1/helm/cache/cleanup" && method === "POST") return json(route, {
      deletedFiles: 1, freedBytes: 1048576,
      stats: { root: "/var/lib/dosh", limitBytes: 2147483648, totalBytes: 14680064, indexBytes: 5242880, packageBytes: 9437184, indexCount: 2, packageCount: 3 },
    });
    if (path === "/api/v1/helm/repositories" && method === "GET") return json(route, { items: helmRepositories });
    if (path === "/api/v1/helm/repositories" && method === "POST") {
      const body = request.postDataJSON() as HelmRepositoryUpsertInput;
      const created: HelmRepository = {
        id: `repo-${helmRepositories.length + 1}`,
        name: body.name,
        url: body.url,
        description: body.description,
        default: Boolean(body.default),
        enabled: body.enabled ?? true,
        syncEnabled: Boolean(body.syncEnabled),
        syncIntervalSeconds: body.syncIntervalSeconds ?? 10800,
        insecureSkipTLSVerify: Boolean(body.insecureSkipTLSVerify),
        authType: body.authType ?? "anonymous",
        hasCredentials: Boolean(body.username || body.password || body.token),
        hasCustomCA: Boolean(body.caPEM),
        chartCount: 0,
        revision: `repo-revision-${helmRepositories.length + 1}`,
        createdAt: "2026-11-20T08:00:00Z",
        updatedAt: "2026-11-20T08:00:00Z",
      };
      if (created.default) helmRepositories = helmRepositories.map((item) => ({ ...item, default: false }));
      helmRepositories = [...helmRepositories, created];
      return json(route, created, 201);
    }
    const helmRepositoryAction = path.match(/^\/api\/v1\/helm\/repositories\/([^/]+)(?:\/(sync))?$/);
    if (helmRepositoryAction) {
      const repositoryID = decodeURIComponent(helmRepositoryAction[1]);
      const action = helmRepositoryAction[2];
      const repository = helmRepositories.find((item) => item.id === repositoryID);
      if (!repository) return json(route, { code: "not_found", message: "helm repository not found" }, 404);
      if (action === "sync" && method === "POST") {
        const synced: HelmRepository = {
          ...repository,
          lastSync: { ok: true, message: "同步成功", chartCount: 2, syncedAt: "2026-11-20T08:10:00Z" },
          chartCount: 2,
          revision: `${repository.revision ?? "repo-revision"}-sync`,
        };
        helmRepositories = helmRepositories.map((item) => item.id === repositoryID ? synced : item);
        return json(route, synced);
      }
      if (method === "PUT") {
        const body = request.postDataJSON() as HelmRepositoryUpsertInput;
        const updated: HelmRepository = {
          ...repository,
          name: body.name,
          url: body.url,
          description: body.description,
          default: Boolean(body.default),
          enabled: body.enabled ?? repository.enabled,
          insecureSkipTLSVerify: Boolean(body.insecureSkipTLSVerify),
          authType: body.authType ?? repository.authType,
          hasCredentials: body.clearCredentials ? false : Boolean(body.username || body.password || body.token || repository.hasCredentials),
          hasCustomCA: body.clearCredentials ? false : Boolean(body.caPEM || repository.hasCustomCA),
          revision: `${repository.revision ?? "repo-revision"}-updated`,
          updatedAt: "2026-11-20T08:20:00Z",
        };
        if (updated.default) helmRepositories = helmRepositories.map((item) => ({ ...item, default: false }));
        helmRepositories = helmRepositories.map((item) => item.id === repositoryID ? updated : item);
        return json(route, updated);
      }
      if (method === "DELETE") {
        helmRepositories = helmRepositories.filter((item) => item.id !== repositoryID);
        return json(route, { status: "deleted" });
      }
    }
    if (path === "/api/v1/helm/charts" && method === "GET") {
      const params = new URL(request.url()).searchParams;
      const repositoryID = params.get("repositoryId") ?? "";
      const query = params.get("q")?.trim().toLowerCase() ?? "";
      const items = [helmChartSummary]
        .filter((chart) => !repositoryID || chart.repositoryId === repositoryID)
        .filter((chart) => !query || chart.name.includes(query) || chart.description?.toLowerCase().includes(query));
      return json(route, { items, warnings: [] });
    }
    if (path === "/api/v1/helm/charts/plan" && method === "POST") {
      const body = request.postDataJSON() as HelmChartPlanInput;
      return json(route, { ...helmChartPlan, ...body, chartVersion: body.version, planDigest: helmChartPlan.planDigest });
    }
    if (path === "/api/v1/helm/charts/install" && method === "POST") {
      const body = request.postDataJSON() as { namespace: string; releaseName: string };
      return json(route, { ...helmChartOperation, namespace: body.namespace, releaseName: body.releaseName }, 201);
    }
    if (path === "/api/v1/helm/charts/upgrade" && method === "POST") {
      const body = request.postDataJSON() as { namespace: string; releaseName: string };
      return json(route, { ...helmChartOperation, type: "upgrade", namespace: body.namespace, releaseName: body.releaseName, revision: 2 });
    }
    if (path === "/api/v1/helm/charts/uninstall" && method === "POST") {
      const body = request.postDataJSON() as { namespace: string; releaseName: string };
      return json(route, { ...helmChartOperation, type: "uninstall", namespace: body.namespace, releaseName: body.releaseName, revision: 2 });
    }
    if (path === "/api/v1/helm/charts/rollback" && method === "POST") {
      const body = request.postDataJSON() as { namespace: string; releaseName: string };
      return json(route, { ...helmChartOperation, type: "rollback", namespace: body.namespace, releaseName: body.releaseName, revision: 3 });
    }
    if (path === "/api/v1/helm/operations" && method === "GET") return json(route, { items: [helmChartOperation, helmUpgradeResult] });
    if (path === "/api/v1/helm/operations/helm-operation-e2e" && method === "GET") return json(route, helmChartOperation);
    if (path === "/api/v1/helm/operations/helm-upgrade-e2e" && method === "GET") return json(route, helmUpgradeResult);
    const helmChartMatch = path.match(/^\/api\/v1\/helm\/charts\/([^/]+)\/([^/]+)$/);
    if (helmChartMatch && method === "GET") return json(route, { ...helmChartDetail, repositoryId: decodeURIComponent(helmChartMatch[1]), name: decodeURIComponent(helmChartMatch[2]) });
    const helmChartSyncMatch = path.match(/^\/api\/v1\/helm\/charts\/([^/]+)\/([^/]+)\/sync$/);
    if (helmChartSyncMatch && method === "POST") {
      return json(route, {
        ...helmChartDetail,
        repositoryId: decodeURIComponent(helmChartSyncMatch[1]),
        name: decodeURIComponent(helmChartSyncMatch[2]),
        readme: "# NGINX\n\nSynced Chart package.",
      });
    }
    if (path === "/api/v1/tunnels" && method === "GET") return json(route, list(tunnelSession ? [tunnelSession] : []));
    if (path === "/api/v1/tunnels" && method === "DELETE") {
      const closed = tunnelSession ? 1 : 0;
      tunnelSession = null;
      return json(route, { closed });
    }
    if (/^\/api\/v1\/services\/[^/]+\/[^/]+\/tunnel-targets$/.test(path) && method === "GET") return json(route, list([podSummary]));
    if (/^\/api\/v1\/(?:pods|services)\/[^/]+\/[^/]+\/tunnels$/.test(path) && method === "POST") {
      const body = request.postDataJSON() as { port?: number; ports?: number[]; pod?: string };
      const isService = path.startsWith("/api/v1/services/");
      const pod = body.pod ?? (path.startsWith("/api/v1/pods/") ? decodeURIComponent(path.split("/")[5]) : "web-abcdef-12345");
      const requestedPorts = body.ports?.length ? body.ports : [body.port ?? 80];
      const expiresAt = "2099-01-01T00:00:00Z";
      tunnelSession = {
        id: "e2e-tunnel", namespace: "default", pod, port: requestedPorts[0],
        path: "/api/v1/tunnels/e2e-tunnel/", createdAt: "2026-01-01T00:00:00Z", expiresAt,
        ports: requestedPorts.map((requestedPort) => ({
          id: `e2e-port-${requestedPort}`, namespace: "default", pod, requestedPort, port: requestedPort,
          protocol: "TCP", path: `/api/v1/tunnels/e2e-tunnel/${requestedPort}/`, expiresAt,
          ...(isService ? { service: "web" } : {}),
        })),
        ...(isService ? { service: "web" } : {}),
      };
      return json(route, tunnelSession, 201);
    }
    if (path === "/api/v1/tunnels/e2e-tunnel" && method === "DELETE") {
      tunnelSession = null;
      return route.fulfill({ status: 204, body: "" });
    }
    if (path.endsWith("/relations") && method === "GET") return json(route, resourceRelations);
    if (path === "/api/v1/certificate") return json(route, serverCertificate);
    if (path === "/api/v1/certificate/reload" && method === "POST") return json(route, serverCertificate);
    return json(route, { code: "not_found", message: `unmocked API route: ${method} ${path}` }, 404);
  });
}

async function evaluateWithNavigationRetry<T>(page: Page, evaluate: () => T | Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await page.evaluate(evaluate);
    } catch (error) {
      const navigationDestroyedContext = error instanceof Error && error.message.includes("Execution context was destroyed");
      if (!navigationDestroyedContext || attempt === 2) throw error;
      await page.waitForLoadState("domcontentloaded", { timeout: 5000 }).catch(() => undefined);
    }
  }
  throw new Error("unreachable");
}

async function waitForVisualStability(page: Page) {
  await evaluateWithNavigationRetry(page, async () => {
    await document.fonts?.ready;
    const finiteAnimations = document.getAnimations().filter((animation) => {
      const endTime = animation.effect?.getComputedTiming().endTime;
      return typeof endTime === "number" && Number.isFinite(endTime);
    });
    await Promise.all(finiteAnimations.map((animation) => animation.finished.catch(() => undefined)));
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

async function expectNoPageOverflow(page: Page, context: string) {
  const overflow = await evaluateWithNavigationRetry(page, () => {
    const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
    return {
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      viewportWidth,
      innerWidth: window.innerWidth,
      visualViewportWidth: window.visualViewport?.width,
      screenWidth: window.screen.width,
      offenders: Array.from(document.querySelectorAll<HTMLElement>("body *"))
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return { tag: element.tagName, className: String(element.className), text: element.textContent?.trim().slice(0, 80), left: rect.left, right: rect.right, width: rect.width };
        })
        .filter((item) => item.width > 0 && item.right > viewportWidth + 1)
        .sort((left, right) => right.right - left.right)
        .slice(0, 12),
    };
  });
  expect(
    Math.max(overflow.documentWidth, overflow.bodyWidth),
    `${context} overflows horizontally: ${JSON.stringify(overflow)}`,
  ).toBeLessThanOrEqual(overflow.viewportWidth + 1);
}

async function expectElementInsideViewport(page: Page, locator: ReturnType<Page["locator"]>, context: string) {
  await waitForVisualStability(page);
  const box = await locator.boundingBox();
  expect(box, `${context} must have a layout box`).not.toBeNull();
  const viewport = page.viewportSize();
  expect(viewport, `${context} requires a configured viewport`).not.toBeNull();
  expect(box!.x, `${context} must not start left of the viewport`).toBeGreaterThanOrEqual(-1);
  expect(box!.y, `${context} must not start above the viewport`).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width, `${context} must not extend right of the viewport`).toBeLessThanOrEqual(viewport!.width + 1);
  expect(box!.y + box!.height, `${context} must not extend below the viewport`).toBeLessThanOrEqual(viewport!.height + 1);
}

async function expectNoHorizontalOverflowInside(locator: ReturnType<Page["locator"]>, context: string) {
  const sizes = await locator.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(sizes.scrollWidth, `${context} must not overflow horizontally`).toBeLessThanOrEqual(sizes.clientWidth + 1);
}

async function expectNoSeriousAccessibilityViolations(page: Page, context: string) {
  await waitForVisualStability(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  const blocking = results.violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.map((node) => node.target),
    }));
  expect(blocking, `${context} has accessibility violations:\n${JSON.stringify(blocking, null, 2)}`).toEqual([]);
}

async function reloadThemePage(page: Page) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.reload({ waitUntil: "domcontentloaded" });
      return;
    } catch (error) {
      const transientFirefoxFailure = error instanceof Error && /NS_(?:ERROR_FAILURE|BINDING_ABORTED)/.test(error.message);
      if (!transientFirefoxFailure || attempt === 2) throw error;
      await page.waitForTimeout(250);
    }
  }
}

async function expectThemeApplied(page: Page, theme: "light" | "dark") {
  const expectedBackground = theme === "dark" ? "222 28% 9%" : "216 33% 97%";
  await expect
    .poll(async () =>
      evaluateWithNavigationRetry(page, () => ({
        dark: document.documentElement.classList.contains("dark"),
        background: getComputedStyle(document.documentElement).getPropertyValue("--background").trim(),
        colorScheme: document.documentElement.style.colorScheme,
      })),
    )
    .toEqual({ dark: theme === "dark", background: expectedBackground, colorScheme: theme });
}

type FocusDescriptor = {
  tag: string;
  role: string;
  text: string;
  id: string;
  placeholder: string;
};

async function describeActiveElement(page: Page): Promise<FocusDescriptor> {
  return page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    return {
      tag: active?.tagName ?? "",
      role: active?.getAttribute("role") ?? "",
      text: (active?.innerText ?? "").replace(/\s+/g, " ").trim(),
      id: active?.id ?? "",
      placeholder: active?.getAttribute("placeholder") ?? "",
    };
  });
}

async function pressTabUntil(
  page: Page,
  description: string,
  predicate: (focus: FocusDescriptor) => boolean,
  maxTabs = 200,
) {
  for (let index = 0; index <= maxTabs; index += 1) {
    if (predicate(await describeActiveElement(page))) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Unable to focus ${description} with the keyboard after ${maxTabs} tab presses`);
}

async function expectVisibleFocusRing(page: Page) {
  const styles = await page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    if (!active) return null;
    const style = getComputedStyle(active);
    return { boxShadow: style.boxShadow, outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
  expect(styles, "keyboard focus must land on an interactive element").not.toBeNull();
  expect(
    styles!.boxShadow !== "none" || (styles!.outlineStyle !== "none" && parseFloat(styles!.outlineWidth) > 0),
    "keyboard focus must have a visible focus ring",
  ).toBe(true);
}

test("登录后进入集群总览", async ({ page }) => {
  await installApiMocks(page, { authenticated: false });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
  await page.getByLabel("用户名").fill("admin");
  await page.getByLabel("密码").fill("e2e-password");
  await page.getByRole("button", { name: "登录" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "集群总览" })).toBeVisible();
  await expect(page.getByText("8/8", { exact: true })).toBeVisible();
  await expect(page.getByText("40/42", { exact: true })).toBeVisible();
  await expect(page.getByText("可用", { exact: true })).toBeVisible();
  await expect(page.getByText("2.8 cores 实际", { exact: false })).toBeVisible();
});

test("Kubernetes Token 登录后进入总览且不持久化 Token", async ({ page }) => {
  await installApiMocks(page, { authenticated: false, authMode: "token" });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Kubernetes Token 登录" })).toBeVisible();
  await page.getByLabel("Bearer Token").fill("e2e-kubernetes-token");
  await page.getByRole("button", { name: "登录" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "集群总览" })).toBeVisible();
  expect(await page.evaluate(() => ({
    local: Object.values(localStorage).join(""),
    session: Object.values(sessionStorage).join(""),
  }))).toEqual({ local: "", session: "" });
});

test("审计日志保留过滤条件并展示请求详情", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/audit?namespace=production&action=scale&result=success&q=web");

  await expect(page.getByRole("heading", { name: "审计日志" })).toBeVisible();
  await expect(page.getByRole("button", { name: "其他功能", exact: true })).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: "审计日志", exact: true })).toBeVisible();
  await expect(page.getByText("仅展示当前实例最近 1000 条记录", { exact: false })).toBeVisible();
  await expect(page.getByRole("cell", { name: "alice@example.test" })).toBeVisible();
  await expect(page.getByRole("cell", { name: /web-api/ })).toBeVisible();

  await page.getByRole("cell", { name: "alice@example.test" }).click();
  const dialog = page.getByRole("dialog", { name: "审计记录 #42" });
  await expect(dialog).toContainText("req-audit-42");
  await expect(dialog).toContainText("dosh-admins");
});

test("节点列表可进入节点详情", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/nodes");
  await page.getByRole("link", { name: "worker-0001" }).click();

  await expect(page).toHaveURL(/\/nodes\/worker-0001$/);
  await expect(page.getByRole("heading", { name: "worker-0001" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "概览", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: /实例/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: "事件", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "日志", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "YAML", exact: true })).toBeVisible();
  await expect(page.getByText("192.168.122.200").first()).toBeVisible();
  await expect(page.getByText("资源使用", { exact: true })).toBeVisible();
  await expect(page.getByText("CPU 实际使用", { exact: true })).toBeVisible();
  await expect(page.getByText(/350m \/ 2 cores/)).toBeVisible();

  await page.getByRole("tab", { name: /实例/ }).click();
  await expect(page.getByRole("link", { name: "web-abcdef-12345" })).toBeVisible();

  await page.getByRole("tab", { name: "日志", exact: true }).click();
  await expect(page.getByLabel("选择实例查看日志")).toBeVisible();
  await expect(page.getByText("hello from dosh log stream", { exact: false })).toBeVisible();

  await page.getByRole("tab", { name: "事件", exact: true }).click();
  await expect(page).toHaveURL(/\?tab=events$/);
  await expect(page.getByText("该资源暂无事件")).toBeVisible();

  const yamlRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/yaml");
  await page.getByRole("tab", { name: "YAML", exact: true }).click();
  await yamlRequest;
  await expect(page).toHaveURL(/\?tab=yaml$/);
  await expect(page.getByText("apiVersion: v1", { exact: false })).toBeVisible();
});

test("资源搜索具有可访问名称且可一键清空", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/nodes?q=worker");

  const search = page.getByRole("textbox", { name: "搜索节点名称或 IP" });
  await expect(search).toHaveValue("worker");
  await page.getByRole("button", { name: "清空搜索" }).click();

  await expect(search).toHaveValue("");
  await expect(page).not.toHaveURL(/[?&]q=/);
});

test("集群配置展示网络规划与节点 Pod 网段", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/cluster/config");

  await expect(page.getByRole("heading", { name: "集群配置" })).toBeVisible();
  await expect(page.getByText("10.244.0.0/16", { exact: true })).toBeVisible();
  await expect(page.getByText("10.96.0.0/12", { exact: true })).toBeVisible();
  await expect(page.getByText("192.168.122.50:16443", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "worker-0001" })).toHaveAttribute("href", "/nodes/worker-0001");
  await expectNoPageOverflow(page, "cluster-config");
});

test("YAML 创建支持 Dry Run 并应用资源", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/yaml/create");

  await expect(page.getByRole("heading", { name: "YAML 创建" })).toBeVisible();
  const dryRunRequest = page.waitForRequest((request) => {
    if (new URL(request.url()).pathname !== "/api/v1/yaml/apply") return false;
    return (request.postDataJSON() as { dryRun?: boolean }).dryRun === true;
  });
  await page.getByRole("button", { name: "试运行" }).click();
  const dryRunPayload = (await dryRunRequest).postDataJSON() as { yaml: string; dryRun: boolean };
  expect(dryRunPayload.dryRun).toBe(true);
  expect(dryRunPayload.yaml).toContain("kind: Deployment");
  await expect(page.getByRole("status", { name: "Dry Run 校验结果" })).toBeVisible();

  const applyRequest = page.waitForRequest((request) => {
    if (new URL(request.url()).pathname !== "/api/v1/yaml/apply") return false;
    return (request.postDataJSON() as { dryRun?: boolean }).dryRun === false;
  });
  await page.getByRole("button", { name: "创建 / 应用" }).click();
  await applyRequest;
  await expect(page.getByRole("status", { name: "YAML 应用结果" })).toBeVisible();
  await expect(page.getByRole("link", { name: "查看工作负载" })).toHaveAttribute("href", "/workloads/deployment/default/web");
});

test("YAML 创建支持多个文档顺序 Dry Run 与应用", async ({ page }) => {
  await installApiMocks(page);
  const requests: Array<{ yaml: string; dryRun: boolean }> = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname !== "/api/v1/yaml/apply") return;
    requests.push(request.postDataJSON() as { yaml: string; dryRun: boolean });
  });
  await page.goto("/yaml/create");

  await expect(page.getByRole("heading", { name: "YAML 创建" })).toBeVisible();
  await page.getByRole("button", { name: "组合示例" }).click();
  await expect(page.getByText("3 个有效文档", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "试运行" }).click();
  await expect.poll(() => requests.filter((request) => request.dryRun).length).toBe(3);
  await expect(page.getByRole("status", { name: "Dry Run 校验结果" })).toContainText("3/3 成功");

  await page.getByRole("button", { name: "创建 / 应用 3 个资源" }).click();
  await expect.poll(() => requests.filter((request) => !request.dryRun).length).toBe(3);
  await expect(page.getByRole("status", { name: "YAML 应用结果" })).toContainText("3/3 成功");
  await page.getByRole("button", { name: "返回 YAML" }).first().click();
  await expect(page.getByRole("dialog", { name: /ConfigMap default\/web-config/ })).toBeVisible();
});

test("节点详情确认后停止并恢复调度", async ({ page }) => {
  const schedulingRequests: NodeSchedulingRequest[] = [];
  await installApiMocks(page, { nodeSchedulingRequests: schedulingRequests });
  await page.goto("/nodes/worker-0001");

  await page.getByRole("button", { name: "停止调度" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("停止节点调度？");
  await expect(page.getByRole("alertdialog")).toContainText("已有 Pod 不会被驱逐");
  expect(schedulingRequests).toHaveLength(0);

  await page.getByRole("button", { name: "确认停止调度" }).click();
  await expect(page.getByRole("button", { name: "恢复调度" })).toBeVisible();
  await expect(page.getByText("已停止调度", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "恢复调度" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("恢复节点调度？");
  await page.getByRole("button", { name: "确认恢复" }).click();
  await expect(page.getByRole("button", { name: "停止调度" })).toBeVisible();

  expect(schedulingRequests.map((request) => request.path)).toEqual([
    "/api/v1/nodes/worker-0001/cordon",
    "/api/v1/nodes/worker-0001/uncordon",
  ]);
  for (const request of schedulingRequests) {
    expect(request.method).toBe("POST");
    expect(request.csrf).toBe(csrfToken);
  }
});

test("节点排空先展示 PDB 计划并在确认后展示阻塞结果", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/nodes/worker-0001");
  await page.getByRole("button", { name: "排空节点" }).click();
  const dialog = page.getByRole("dialog", { name: "排空节点 worker-0001" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("将驱逐 1")).toBeVisible();
  await expect(dialog.getByText("关联 PDB：web-pdb")).toBeVisible();
  await expect(dialog.getByText("存在 DaemonSet Pod，需要显式忽略 DaemonSet")).toBeVisible();
  await expectElementInsideViewport(page, dialog, "node drain dialog");
  await expectNoPageOverflow(page, "node drain dialog");

  await dialog.getByLabel("输入节点名称确认风险操作").fill("worker-0001");
  const drainRequest = page.waitForRequest((request) => request.url().endsWith("/api/v1/nodes/worker-0001/drain") && request.method() === "POST");
  await dialog.getByRole("button", { name: "确认排空" }).click();
  const request = await drainRequest;
  expect(request.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(request.postDataJSON()).toMatchObject({ ignoreDaemonSets: false, force: false, timeoutSeconds: 90, confirmation: "worker-0001" });
  await expect(dialog.getByText("排空未完全完成")).toBeVisible();
  await expect(dialog.getByText(/Pod 已被 PodDisruptionBudget 阻止/)).toBeVisible();
  await expectElementInsideViewport(page, dialog, "node drain result dialog");
});

test("Helm Release 列表、详情和历史版本可读且敏感值已遮蔽", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/helm/releases?namespace=default");
  await expect(page.getByRole("heading", { name: "已安装 Release" })).toBeVisible();
  await expect(page.getByRole("link", { name: "web", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "web", exact: true }).click();
  await expect(page).toHaveURL(/\/helm\/releases\/default\/web/);
  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByText("修订 #2")).toBeVisible();
  await expect(page.getByText("部署说明")).toBeVisible();
  await page.getByRole("tab", { name: /Values/ }).click();
  await expect(page.getByText("password: <redacted>")).toBeVisible();
  await page.getByRole("tab", { name: /清单/ }).click();
  await expect(page.getByText("token: <redacted>")).toBeVisible();
  await page.getByRole("tab", { name: /差异/ }).click();
  await expect(page.getByRole("heading", { name: "版本对比" })).toBeVisible();
  await page.getByRole("button", { name: "生成 Diff" }).click();
  await expect(page.getByText("Values 差异")).toBeVisible();
  await expect(page.getByText("清单差异")).toBeVisible();
  await expect(page.getByText("+  replicas: 2", { exact: false })).toBeVisible();
  await page.getByRole("tab", { name: /历史/ }).click();
  await expect(page.getByRole("row").filter({ hasText: "#1" })).toBeVisible();
  await page.getByRole("button", { name: "回滚到此版本" }).click();
  const rollbackDialog = page.getByRole("dialog", { name: "受控回滚 Helm Release" });
  await expect(rollbackDialog).toBeVisible();
  await rollbackDialog.getByLabel(/输入 Release 名称/).fill("web");
  const rollbackRequest = page.waitForRequest((request) => request.url().endsWith("/api/v1/helm/charts/rollback") && request.method() === "POST");
  await rollbackDialog.getByRole("button", { name: "确认回滚" }).click();
  expect((await rollbackRequest).postDataJSON()).toMatchObject({
    namespace: "default",
    releaseName: "web",
    targetRevision: 1,
    confirmation: "web",
    options: expect.objectContaining({ timeoutSeconds: 600, wait: true, atomic: true }),
  });
  await expect(page.getByText("已提交 web 的回滚操作")).toBeVisible();
  await expect(page).toHaveURL(/\/helm\/operations/);
  await expectNoPageOverflow(page, "helm rollback operation center");
});

test("Helm Release 可运行 test、查看 Hook 日志并受控卸载", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/releases/default/web?namespace=default");

    const testRequest = page.waitForRequest((request) => request.url().endsWith("/api/v1/helm/releases/default/web/test") && request.method() === "POST");
    await page.getByRole("button", { name: "运行 test" }).click();
    await testRequest;

    const testDialog = page.getByRole("dialog", { name: "Helm test 结果" });
    await expect(testDialog).toBeVisible();
    await expect(testDialog.getByText("web-test-connection", { exact: true })).toBeVisible();
    await expect(testDialog.getByText("Connection to web succeeded")).toBeVisible();
    await expectElementInsideViewport(page, testDialog, `${viewport.width}px Helm test result`);
    await expectNoHorizontalOverflowInside(testDialog, `${viewport.width}px Helm test result`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm test result`);
    await page.screenshot({ path: `test-results/mobile-interactions/helm-test-result-${viewport.width}.png`, fullPage: true });
    await testDialog.getByRole("button", { name: "关闭" }).last().click();

    await page.getByRole("button", { name: "卸载" }).click();
    const uninstallDialog = page.getByRole("dialog", { name: "卸载 Helm Release" });
    await expect(uninstallDialog).toBeVisible();
    await expectElementInsideViewport(page, uninstallDialog, `${viewport.width}px Helm uninstall dialog`);
    await expectNoHorizontalOverflowInside(uninstallDialog, `${viewport.width}px Helm uninstall dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm uninstall dialog`);
    await uninstallDialog.getByLabel(/输入 Release 名称/).fill("web");
    const uninstallRequest = page.waitForRequest((request) => request.url().endsWith("/api/v1/helm/charts/uninstall") && request.method() === "POST");
    await uninstallDialog.getByRole("button", { name: "确认卸载" }).click();
    expect((await uninstallRequest).postDataJSON()).toMatchObject({
      namespace: "default",
      releaseName: "web",
      confirmation: "web",
      options: expect.objectContaining({ timeoutSeconds: 600, wait: true, keepHistory: false }),
    });
    await expect(page).toHaveURL(/\/helm\/operations/);
    await expect(page.getByRole("heading", { name: "Helm 操作中心" })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px Helm operations after uninstall`);
  }
});

test("Helm 操作中心列表、详情和资源进度在桌面与移动端可用", async ({ page }) => {
  await installApiMocks(page);
  const runningOperation = {
    ...helmChartOperation,
    status: "running" as const,
    finishedAt: undefined,
    resources: [{ apiVersion: "apps/v1", kind: "Deployment", namespace: "default", name: "nginx", hook: false, crd: false, action: "create", apiGroup: "apps", resource: "deployments", status: "waiting", message: "等待 Deployment 就绪" }],
  };
  await page.route("**/api/v1/helm/operations", (route) => json(route, { items: [runningOperation] }));
  await page.route("**/api/v1/helm/operations/helm-operation-e2e", (route) => json(route, runningOperation));
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/operations");
    await expect(page.getByRole("heading", { name: "Helm 操作中心" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "nginx" }).first()).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px Helm operations`);
    await page.getByRole("cell", { name: "nginx" }).first().click();
    const detailDialog = page.getByRole("dialog", { name: "操作详情" });
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog.getByText("等待 Deployment 就绪")).toBeVisible();
    await expectElementInsideViewport(page, detailDialog, `${viewport.width}px Helm operation detail`);
    await expectNoHorizontalOverflowInside(detailDialog, `${viewport.width}px Helm operation detail`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm operation detail`);
    await page.screenshot({ path: `test-results/mobile-interactions/helm-operation-detail-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");
  }
});

test("Helm 操作中心展示跨副本取消请求并禁用重复取消", async ({ page }) => {
  await installApiMocks(page);
  const cancellingOperation = {
    ...helmChartOperation,
    status: "running" as const,
    finishedAt: undefined,
    cancelRequested: true,
    message: "已请求取消，等待 Helm 操作安全退出",
    heartbeatAt: "2026-11-20T08:01:02Z",
  };
  await page.route("**/api/v1/helm/operations", (route) => json(route, { items: [cancellingOperation] }));
  await page.route("**/api/v1/helm/operations/helm-operation-e2e", (route) => json(route, cancellingOperation));
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/operations");
    await page.getByRole("cell", { name: "nginx" }).first().click();
    const detailDialog = page.getByRole("dialog", { name: "操作详情" });
    await expect(detailDialog.getByText("已请求取消，等待 Helm 操作安全退出")).toBeVisible();
    await expect(detailDialog.getByRole("button", { name: "取消中…" })).toBeDisabled();
    await expectNoHorizontalOverflowInside(detailDialog, `${viewport.width}px cancel-requested operation`);
    await expectNoPageOverflow(page, `${viewport.width}px cancel-requested operation`);
    await page.keyboard.press("Escape");
  }
});

test("仅有 Release 权限时仍可进入 Helm 操作中心", async ({ page }) => {
  await installApiMocks(page);
  await page.route("**/api/v1/capabilities", (route) => json(route, {
    ...session.capabilities,
    helmChartRepositories: false,
    helmReleases: true,
  }));
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/operations");
    await expect(page.getByRole("heading", { name: "Helm 操作中心" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "nginx" }).first()).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px release-scoped Helm operations`);
  }
});

test("Chart 仓库展示同步失败退避状态并适配移动端", async ({ page }) => {
  await installApiMocks(page);
  const failedRepository = {
    ...helmRepository,
    syncFailureCount: 3,
    lastSync: { ok: false, message: "upstream unavailable", chartCount: 2, trigger: "scheduled" as const, attempt: 4, durationMs: 30001, syncedAt: "2026-11-20T08:00:00Z" },
    syncHistory: [
      { ok: false, message: "upstream unavailable", chartCount: 2, trigger: "scheduled" as const, attempt: 4, durationMs: 30001, syncedAt: "2026-11-20T08:00:00Z" },
    ],
    nextSyncAt: "2026-11-20T08:40:00Z",
  };
  await page.route("**/api/v1/helm/repositories", (route) => json(route, { items: [failedRepository] }));
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/repositories");
    await expect(page.getByRole("alert").filter({ hasText: "1 个仓库最近同步失败" })).toBeVisible();
    await expect(page.getByText("连续失败 3 次")).toBeVisible();
    await expect(page.getByText(/下次重试/)).toBeVisible();
    await expect(page.getByText(/第 4 次尝试/)).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px Helm repository sync backoff`);
  }
});

test("Helm Chart 目录、详情和受控安装计划可完成", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/helm/charts");

  await expect(page.getByRole("heading", { name: "Chart 目录" })).toBeVisible();
  await expect(page.getByText("Bitnami", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "nginx", exact: true })).toBeVisible();
  await page.getByRole("link", { name: /查看详情与安装计划/ }).click();

  await expect(page).toHaveURL(/\/helm\/charts\/repo-bitnami\/nginx/);
  await expect(page.getByRole("heading", { name: "nginx", exact: true })).toBeVisible();
  await expect(page.getByText("Chart 摘要")).toBeVisible();
  await expect(page.getByRole("tab", { name: "README" })).toBeVisible();
  const syncChartRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/helm/charts/repo-bitnami/nginx/sync" && request.method() === "POST");
  await page.getByRole("button", { name: "同步 Chart 包" }).click();
  expect((await syncChartRequest).method()).toBe("POST");
  await expect(page.getByText("Chart 包已重新同步，README、Values 与 Schema 已刷新")).toBeVisible();
  await page.getByRole("tab", { name: "README" }).click();
  await expect(page.getByText("Synced Chart package.")).toBeVisible();
  await page.getByRole("button", { name: "安装 / 升级" }).click();

  const dialog = page.getByRole("dialog", { name: "安装 nginx" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("combobox", { name: "Chart 安装命名空间" }).click();
  await page.getByRole("option", { name: "default", exact: true }).click();
  await dialog.getByLabel("Release 名称").fill("nginx");
  await dialog.getByRole("button", { name: "生成安装计划" }).click();

  await expect(dialog.getByText("渲染资源预检")).toBeVisible();
  await expect(dialog.getByText("sha256:reviewed-plan-e2e")).toBeVisible();
  await expect(dialog.getByText("Deployment", { exact: true })).toBeVisible();
  await dialog.getByLabel("输入 Release 名称确认").fill("nginx");
  const installRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/helm/charts/install" && request.method() === "POST");
  await dialog.getByRole("button", { name: "确认安装" }).click();
  const payload = (await installRequest).postDataJSON() as { planDigest: string; confirmation: string; namespace: string; releaseName: string };
  expect(payload).toMatchObject({ planDigest: "sha256:reviewed-plan-e2e", confirmation: "nginx", namespace: "default", releaseName: "nginx" });
  await expect(page).toHaveURL(/\/helm\/releases\/default\/nginx/);
  await expectNoPageOverflow(page, "helm chart install result");
});

test("Helm 安装计划在移动端保持可用且不横向溢出", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installApiMocks(page);
  await page.goto("/helm/charts/repo-bitnami/nginx");
  await expect(page.getByRole("button", { name: "同步 Chart 包" })).toBeVisible();
  await expectNoPageOverflow(page, "helm chart detail mobile sync action");
  await page.getByRole("button", { name: "安装 / 升级" }).click();

  const dialog = page.getByRole("dialog", { name: "安装 nginx" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("combobox", { name: "Chart 安装命名空间" }).click();
  await page.getByRole("option", { name: "default", exact: true }).click();
  await dialog.getByLabel("Release 名称").fill("nginx");
  await dialog.getByRole("button", { name: "生成安装计划" }).click();

  await expect(dialog.getByText("渲染资源预检")).toBeVisible();
  await expect(dialog.getByText("sha256:reviewed-plan-e2e")).toBeVisible();
  await expectElementInsideViewport(page, dialog, "helm chart install dialog mobile");
  await expectNoPageOverflow(page, "helm chart install dialog mobile");

  await dialog.getByLabel("输入 Release 名称确认").fill("nginx");
  await dialog.getByRole("button", { name: "确认安装" }).click();
  await expect(page).toHaveURL(/\/helm\/releases\/default\/nginx/);
  await expectNoPageOverflow(page, "helm chart install result mobile");
});

test("Helm 安装逐资源展示真实进度、等待原因并适配移动端", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installApiMocks(page);

  const runningOperation: HelmChartOperation = {
    ...helmChartOperation,
    status: "running",
    message: undefined,
    revision: undefined,
    finishedAt: undefined,
    resources: [
      {
        apiVersion: "v1", kind: "PersistentVolumeClaim", namespace: "default", name: "data-consul-0",
        hook: false, crd: false, action: "create", resource: "persistentvolumeclaims",
        status: "waiting", message: "ProvisioningFailed: no persistent volumes available for this claim and no storage class is set（重复 3 次）",
      },
      {
        apiVersion: "apps/v1", kind: "StatefulSet", namespace: "default", name: "consul",
        hook: false, crd: false, action: "create", apiGroup: "apps", resource: "statefulsets",
        status: "waiting", message: "就绪 0/3",
      },
    ],
  };
  await page.route("**/api/v1/helm/charts/install", (route) => json(route, runningOperation, 201));
  let operationReady = false;
  await page.route("**/api/v1/helm/operations/helm-operation-e2e", (route) => json(route, {
    ...helmChartOperation,
    ...(operationReady ? { resources: runningOperation.resources?.map((resource) => ({ ...resource, status: "ready", message: "资源已就绪" })) } : runningOperation),
  }));

  await page.goto("/helm/charts/repo-bitnami/nginx");
  await page.getByRole("button", { name: "安装 / 升级" }).click();
  const dialog = page.getByRole("dialog", { name: "安装 nginx" });
  await dialog.getByRole("combobox", { name: "Chart 安装命名空间" }).click();
  await page.getByRole("option", { name: "default", exact: true }).click();
  await dialog.getByLabel("Release 名称").fill("nginx");
  await dialog.getByRole("button", { name: "生成安装计划" }).click();
  await dialog.getByLabel("输入 Release 名称确认").fill("nginx");
  await dialog.getByRole("button", { name: "确认安装" }).click();

  const progress = dialog.getByRole("status");
  await expect(progress).toContainText("Helm 操作执行中 · 已就绪 0/2");
  await expect(progress).toContainText("PersistentVolumeClaim");
  await expect(progress).toContainText("data-consul-0");
  await expect(progress).toContainText("no persistent volumes available for this claim and no storage class is set");
  await expect(progress).toContainText("StatefulSet");
  await expect(progress).toContainText("就绪 0/3");
  await expectElementInsideViewport(page, dialog, "helm resource progress mobile");
  await expectNoPageOverflow(page, "helm resource progress mobile");

  operationReady = true;
  await expect(page).toHaveURL(/\/helm\/releases\/default\/nginx/);
});

test("Helm 使用统一导航入口并通过标签切换目录、Release 和仓库", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/helm/charts");

  await expect(page.getByRole("link", { name: "Helm", exact: true })).toHaveCount(1);
  const helmNav = page.getByRole("navigation", { name: "Helm 功能" });
  await expect(helmNav.getByRole("link", { name: "Chart 目录", exact: true })).toHaveAttribute("aria-current", "page");

  await helmNav.getByRole("link", { name: "发布", exact: true }).click();
  await expect(page).toHaveURL(/\/helm\/releases$/);
  await expect(page.getByRole("heading", { name: "已安装 Release" })).toBeVisible();
  await expect(helmNav.getByRole("link", { name: "发布", exact: true })).toHaveAttribute("aria-current", "page");

  await helmNav.getByRole("link", { name: "仓库管理", exact: true }).click();
  await expect(page).toHaveURL(/\/helm\/repositories$/);
  await expect(page.getByRole("heading", { name: "Chart 仓库" })).toBeVisible();
  await expect(helmNav.getByRole("link", { name: "仓库管理", exact: true })).toHaveAttribute("aria-current", "page");

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expectElementInsideViewport(page, helmNav, `${width}px Helm section navigation`);
    await expectNoPageOverflow(page, `${width}px Helm section navigation`);
  }
});

test("Chart 仓库编辑保留凭据语义并支持显式替换", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/helm/repositories");

  await expect(page.getByRole("heading", { name: "Chart 仓库" })).toBeVisible();
  await expect(page.getByText("Bitnami", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "编辑" }).click();
  const dialog = page.getByRole("dialog", { name: "编辑 Chart 仓库" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("已保存用户名 / 密码")).toBeVisible();
  await expect(dialog.getByText("已保存自定义 CA")).toBeVisible();
  await expect(dialog.getByRole("combobox", { name: "认证方式" })).toHaveCount(0);

  await dialog.getByLabel("替换已保存认证或 CA").check();
  await expect(dialog.getByRole("combobox", { name: "认证方式" })).toBeVisible();
  await expect(dialog.getByLabel("自定义 CA（PEM，可选）")).toBeVisible();
  await dialog.getByRole("button", { name: "取消" }).click();

  await page.getByRole("button", { name: "添加仓库" }).click();
  const createDialog = page.getByRole("dialog", { name: "添加 Chart 仓库" });
  await createDialog.getByLabel("名称").fill("Internal");
  await createDialog.getByLabel("仓库地址").fill("https://charts.internal.example.com");
  await createDialog.getByRole("combobox", { name: "认证方式" }).click();
  await page.getByRole("option", { name: "用户名 / 密码", exact: true }).click();
  await createDialog.getByLabel("用户名").fill("robot");
  await createDialog.getByLabel("密码").fill("secret");
  const createRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/helm/repositories" && request.method() === "POST");
  await createDialog.getByRole("button", { name: "添加仓库" }).click();
  expect((await createRequest).postDataJSON()).toMatchObject({ name: "Internal", authType: "basic", username: "robot", password: "secret" });
  await expect(page.getByText("Chart 仓库 Internal 已创建")).toBeVisible();
});

test("Chart 仓库编辑匿名仓库时可直接补充认证", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/helm/repositories");

  await page.getByRole("button", { name: "添加仓库" }).click();
  const createDialog = page.getByRole("dialog", { name: "添加 Chart 仓库" });
  await createDialog.getByLabel("名称").fill("Anonymous OCI");
  await createDialog.getByRole("combobox", { name: "仓库类型" }).click();
  await page.getByRole("option", { name: "OCI Chart", exact: true }).click();
  await createDialog.getByLabel("OCI Chart 地址").fill("oci://dp.apps.rancher.io/charts/local-path-provisioner");
  await createDialog.getByRole("button", { name: "添加仓库" }).click();
  await expect(page.getByText("Chart 仓库 Anonymous OCI 已创建")).toBeVisible();

  await page.getByRole("button", { name: "编辑" }).last().click();
  const dialog = page.getByRole("dialog", { name: "编辑 Chart 仓库" });
  await expect(dialog.getByRole("combobox", { name: "认证方式" })).toBeVisible();
  await expect(dialog.getByLabel("替换已保存认证或 CA")).toHaveCount(0);

  await dialog.getByRole("combobox", { name: "认证方式" }).click();
  await page.getByRole("option", { name: "用户名 / 密码", exact: true }).click();
  await dialog.getByLabel("用户名").fill("rancher-user");
  await dialog.getByLabel("密码").fill("access-token");
  const updateRequest = page.waitForRequest((request) => request.method() === "PUT" && new URL(request.url()).pathname === "/api/v1/helm/repositories/repo-2");
  await dialog.getByRole("button", { name: "保存修改" }).click();
  expect((await updateRequest).postDataJSON()).toMatchObject({
    name: "Anonymous OCI",
    url: "oci://dp.apps.rancher.io/charts/local-path-provisioner",
    authType: "basic",
    username: "rancher-user",
    password: "access-token",
  });
});

test("Helm 仓库定时同步默认关闭且可配置间隔", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/helm/repositories");
  await page.getByRole("button", { name: "添加仓库" }).first().click();
  const dialog = page.getByRole("dialog", { name: "添加 Chart 仓库" });
  const syncToggle = dialog.getByLabel("启用定时同步");
  const interval = dialog.getByLabel("同步间隔（小时）");
  await expect(syncToggle).not.toBeChecked();
  await expect(interval).toBeDisabled();
  await expect(interval).toHaveValue("3");

  await syncToggle.check();
  await expect(interval).toBeEnabled();
  await interval.fill("6");
  await dialog.getByLabel("名称").fill("Scheduled");
  await dialog.getByLabel("仓库地址").fill("https://charts.example.com/scheduled");
  const createRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/helm/repositories" && request.method() === "POST");
  await dialog.getByRole("button", { name: "添加仓库" }).click();
  expect((await createRequest).postDataJSON()).toMatchObject({ name: "Scheduled", syncEnabled: true, syncIntervalSeconds: 21600 });
});

test("Chart 仓库支持 OCI 地址并在提交前拒绝带 Tag 的引用", async ({ page }) => {
  await installApiMocks(page);
  const repositoryPosts: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/v1/helm/repositories" && request.method() === "POST") repositoryPosts.push(request.postData() ?? "");
  });
  await page.goto("/helm/repositories");

  await page.getByRole("button", { name: "添加仓库" }).click();
  const dialog = page.getByRole("dialog", { name: "添加 Chart 仓库" });
  await dialog.getByLabel("名称").fill("OCI Demo");
  await dialog.getByRole("combobox", { name: "仓库类型" }).click();
  await page.getByRole("option", { name: "OCI Chart", exact: true }).click();
  await expect(dialog.getByLabel("OCI Chart 地址")).toHaveValue("oci://");

  await dialog.getByLabel("OCI Chart 地址").fill("oci://registry.example.com/charts/nginx:1.2.3");
  await dialog.getByRole("button", { name: "添加仓库" }).click();
  await expect(dialog.getByText(/^OCI 地址必须指向单个 Chart 且不能包含 :tag/)).toBeVisible();
  expect(repositoryPosts).toHaveLength(0);

  await dialog.getByLabel("OCI Chart 地址").fill("oci://registry.example.com/charts/nginx");
  const createRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/helm/repositories" && request.method() === "POST");
  await dialog.getByRole("button", { name: "添加仓库" }).click();
  expect((await createRequest).postDataJSON()).toMatchObject({
    name: "OCI Demo",
    url: "oci://registry.example.com/charts/nginx",
    authType: "anonymous",
  });
  await expect(page.getByText("Chart 仓库 OCI Demo 已创建")).toBeVisible();
  await expect(page.getByText("OCI", { exact: true })).toBeVisible();
});

test("Chart 目录可为已有 Release 选择新 Chart 版本升级并展示 Schema 预检", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/helm/charts/repo-bitnami/nginx");
  await page.getByRole("button", { name: "安装 / 升级" }).click();
  const dialog = page.getByRole("dialog", { name: "安装 nginx" });

  await dialog.getByRole("combobox", { name: "操作类型" }).click();
  await page.getByRole("option", { name: "升级已有 Release", exact: true }).click();
  const upgradeDialog = page.getByRole("dialog", { name: "升级 nginx" });
  await upgradeDialog.getByRole("combobox", { name: "Chart 安装命名空间" }).click();
  await page.getByRole("option", { name: "default", exact: true }).click();

  await upgradeDialog.getByRole("combobox", { name: "发布", exact: true }).click();
  const releaseSearch = page.getByRole("searchbox", { name: "搜索 发布", exact: true });
  await releaseSearch.fill("web");
  await expect(page.getByRole("option", { name: /web · rev 2 · deployed/ })).toBeVisible();
  await page.getByRole("option", { name: /web · rev 2 · deployed/ }).click();
  await upgradeDialog.getByRole("combobox", { name: "Chart 版本" }).click();
  const versionSearch = page.getByRole("searchbox", { name: "搜索 Chart 版本", exact: true });
  await versionSearch.fill("18.1.0");
  await expect(page.getByRole("option", { name: /^v18\.1\.0/ })).toBeVisible();
  await page.getByRole("option", { name: /^v18\.1\.0/ }).click();

  const planRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/helm/charts/plan" && request.method() === "POST");
  await upgradeDialog.getByRole("button", { name: "生成安装计划" }).click();
  expect((await planRequest).postDataJSON()).toMatchObject({
    mode: "upgrade",
    namespace: "default",
    releaseName: "web",
    version: "18.1.0",
    values: "",
  });
  await expect(upgradeDialog.getByText("Values Schema：")).toBeVisible();
  await expect(upgradeDialog.getByText("已通过校验")).toBeVisible();
});

test("权限与检查联动选择资源、子资源和对象，并保留手动输入回退", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/access");
  const resource = page.getByRole("combobox", { name: "资源", exact: true });
  const group = page.getByRole("combobox", { name: "API 组", exact: true });
  const subresource = page.getByRole("combobox", { name: "子资源", exact: true });
  const namespace = page.getByRole("combobox", { name: "命名空间", exact: true });
  const name = page.getByRole("combobox", { name: "资源名称", exact: true });

  await page.getByRole("button", { name: "查看 Pod", exact: true }).click();
  await expect(resource).toContainText("Pod · pods · core/v1");
  await expect(group).toContainText("core（留空）");
  await expect(namespace).toContainText("default");

  await resource.click();
  const resourceSearch = page.getByRole("searchbox", { name: "搜索 资源", exact: true });
  await expect(resourceSearch).toBeVisible();
  await expect(page.getByRole("option", { name: "Pod · pods · core/v1", exact: true })).toBeVisible();
  await expect(page.getByRole("option").last()).toHaveText("手动输入");
  await resourceSearch.fill("deploy");
  await expect(page.getByRole("option", { name: "Deployment · deployments · apps/v1", exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "Pod · pods · core/v1", exact: true })).toHaveCount(0);
  await resourceSearch.fill("does-not-exist");
  await expect(page.getByText("没有匹配项", { exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "手动输入", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  await subresource.click();
  await expect(page.getByRole("option", { name: "log（日志）", exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "exec（终端）", exact: true })).toBeVisible();
  await expect(page.getByRole("option").last()).toHaveText("手动输入");
  await page.getByRole("option", { name: "log（日志）", exact: true }).click();
  await expect(subresource).toContainText("log（日志）");

  await expect(name).toBeEnabled();
  await name.click();
  const nameSearch = page.getByRole("searchbox", { name: "搜索 资源名称", exact: true });
  await nameSearch.fill("web");
  await expect(page.getByRole("option", { name: "web-abcdef-12345", exact: true })).toBeVisible();
  await expect(page.getByRole("option").last()).toHaveText("手动输入");
  await page.getByRole("option", { name: "web-abcdef-12345", exact: true }).click();

  await namespace.click();
  await expect(page.getByRole("option", { name: "集群级资源（留空）", exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "production", exact: true })).toBeVisible();
  await expect(page.getByRole("option").last()).toHaveText("手动输入");
  await page.getByRole("option", { name: "default", exact: true }).click();

  await page.getByRole("button", { name: "检查权限", exact: true }).click();
  await expect(page.getByText("允许执行")).toBeVisible();
  await expect(page.getByText(/kubectl auth can-i list pods --namespace default/)).toBeVisible();
  await expect(page.getByText("list pods/log · default · web-abcdef-12345")).toBeVisible();

  await resource.click();
  await page.getByRole("searchbox", { name: "搜索 资源", exact: true }).fill("secret");
  await expect(page.getByRole("option", { name: "Pod · pods · core/v1", exact: true })).toHaveCount(0);
  await page.getByRole("option", { name: "Secret · secrets · core/v1", exact: true }).click();
  await expect(resource).toContainText("Secret · secrets · core/v1");
  await expect(group).toContainText("core（留空）");
  await expect(subresource).toContainText("无子资源（留空）");
  await page.getByRole("button", { name: "检查权限", exact: true }).click();
  await expect(page.getByText("不允许执行")).toBeVisible();
  await expect(page.getByText("RBAC 拒绝", { exact: true })).toBeVisible();
  await expect(page.getByText("Kubernetes RBAC 未授权当前身份执行该操作，请检查 RoleBinding。")).toBeVisible();

  await subresource.click();
  await page.getByRole("option", { name: "手动输入", exact: true }).click();
  const subresourceInput = page.getByRole("textbox", { name: "子资源", exact: true });
  await expect(subresourceInput).toBeVisible();
  await subresourceInput.fill("logs");
  await page.getByRole("button", { name: "返回 子资源 列表", exact: true }).click();
  await expect(subresource).toBeVisible();

  await resource.click();
  await page.getByRole("option", { name: "手动输入", exact: true }).click();
  const resourceInput = page.getByRole("textbox", { name: "资源", exact: true });
  await expect(resourceInput).toBeVisible();
  await resourceInput.fill("customresources.example.io");
  await page.getByRole("button", { name: "返回 资源 列表", exact: true }).click();
  await expect(resource).toBeVisible();
  await expectNoPageOverflow(page, "access review");
});

test("权限与检查支持 Token 检查、管理员签发 Token 与过期授权清理", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/access");
  await expect(page.getByRole("heading", { name: "权限与检查", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "当前身份", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Token 检查", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "签发 Token", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Token 检查", exact: true }).click();
  const tokenInput = page.getByRole("textbox", { name: "Kubernetes Token", exact: true });
  await tokenInput.fill("e2e-user-token");
  await page.getByRole("button", { name: "打开终端", exact: true }).click();
  await page.getByRole("button", { name: "验证 Token 并检查权限", exact: true }).click();

  await expect(page.getByText("operator@example.test", { exact: true })).toBeVisible();
  await expect(page.getByText("dosh-operators", { exact: true })).toBeVisible();
  await expect(page.getByText("Token 权限", { exact: true })).toBeVisible();
  await expect(page.getByText("pods, services", { exact: true })).toBeVisible();
  await expect(page.getByText("资源名称限制：sample-widget", { exact: true })).toBeVisible();
  await expect(page.getByText("允许执行", { exact: true })).toBeVisible();
  await expect(page.getByText(/kubectl auth can-i create pods\/exec --namespace default/)).toBeVisible();
  const browserStorage = await page.evaluate(() => `${JSON.stringify(localStorage)}${JSON.stringify(sessionStorage)}`);
  expect(browserStorage).not.toContain("e2e-user-token");

  await page.getByRole("tab", { name: "签发 Token", exact: true }).click();
  await expect(page.getByText("签发临时 Token", { exact: true })).toBeVisible();
  await page.getByLabel("用途名称").fill("oncall");
  await page.getByRole("button", { name: "命名空间只读", exact: true }).click();
  await page.getByRole("button", { name: "签发 Token", exact: true }).click();

  await expect(page.getByText("Token 已签发", { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "签发结果 Token", exact: true })).toHaveValue("e2e-issued-access-token");
  await expect(page.getByText("dosh-access-e2e-1234abcd", { exact: false })).toBeVisible();
  const issuedStorage = await page.evaluate(() => `${JSON.stringify(localStorage)}${JSON.stringify(sessionStorage)}`);
  expect(issuedStorage).not.toContain("e2e-issued-access-token");

  await page.getByRole("button", { name: "清理 default 的过期授权", exact: true }).click();
  await expect(page.getByText("已清理 2 个过期授权", { exact: true })).toBeVisible();
  await expectNoPageOverflow(page, "access token issuance");
});

test("签发 Token 支持资源多选、搜索与全选，并提交完整资源列表", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/access");
  await page.getByRole("tab", { name: "签发 Token", exact: true }).click();

  const resource = page.getByRole("combobox", { name: "资源 1", exact: true });
  await expect(resource).toContainText("Pod · pods");
  await resource.click();
  const search = page.getByRole("searchbox", { name: "搜索 资源 1", exact: true });
  await expect(search).toBeVisible();
  await search.fill("secret");
  await page.getByRole("option", { name: "Secret · secrets", exact: true }).click();
  await expect(resource).toContainText("Secret · secrets");
  await expect(search).toBeVisible();

  await search.fill("");
  await page.getByRole("button", { name: "全选当前结果", exact: true }).click();
  await expect(resource).toContainText("已选择");
  await expect(page.getByRole("option", { name: "ServiceAccount · serviceaccounts", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expectNoPageOverflow(page, "access token multi-resource selector");

  const group = page.getByRole("combobox", { name: "API 组 1", exact: true });
  await group.click();
  await page.getByRole("option", { name: "apps", exact: true }).click();
  await expect(resource).toContainText("选择命名空间级资源");
  await resource.click();
  await page.getByRole("button", { name: "全选当前结果", exact: true }).click();
  await expect(resource).toContainText("Deployment · deployments");
  await expect(page.getByRole("option", { name: "StatefulSet · statefulsets", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");

  const issueRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/access/tokens" && request.method() === "POST");
  await page.getByRole("button", { name: "签发 Token", exact: true }).click();
  const body = (await issueRequest).postDataJSON() as { rules: Array<{ apiGroups: string[]; resources: string[] }> };
  expect(body.rules[0].apiGroups).toEqual(["apps"]);
  expect(body.rules[0].resources).toEqual(expect.arrayContaining(["deployments", "statefulsets"]));
});

test("非管理员可以检查当前身份与 Token，但不能签发 Token", async ({ page }) => {
  await installApiMocks(page, { admin: false });
  await page.goto("/access");

  await expect(page.getByRole("heading", { name: "权限与检查", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "当前身份", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Token 检查", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "签发 Token", exact: true })).toHaveCount(0);
  await expectNoPageOverflow(page, "non-admin access review");
});

test("权限与检查联动选择器在 320px 与 390px 视口内完整可用", async ({ page }) => {
  test.setTimeout(90_000);
  await installApiMocks(page);

  for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/access");
    await expect(page.getByRole("heading", { name: "权限与检查" })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px access review`);

    for (const label of ["资源", "API 组", "子资源", "命名空间", "资源名称"]) {
      const trigger = page.getByRole("combobox", { name: label, exact: true });
      await expect(trigger).toBeEnabled();
      await trigger.click();
      const listbox = page.getByRole("listbox");
      await expect(listbox).toBeVisible();
      await expectElementInsideViewport(page, listbox, `${viewport.width}px ${label} selector`);
      await expectNoPageOverflow(page, `${viewport.width}px ${label} selector`);
      await page.keyboard.press("Escape");
    }

    await page.getByRole("combobox", { name: "资源", exact: true }).click();
    await page.getByRole("searchbox", { name: "搜索 资源", exact: true }).fill("pod");
    await expect(page.getByRole("option", { name: "Pod · pods · core/v1", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "Deployment · deployments · apps/v1", exact: true })).toHaveCount(0);
    await expect(page.getByRole("option").last()).toHaveText("手动输入");
    await expectNoPageOverflow(page, `${viewport.width}px access resource menu`);
    await page.screenshot({ path: `test-results/mobile-interactions/access-review-${viewport.width}.png`, fullPage: true });

    await page.keyboard.press("Escape");
    await page.getByRole("tab", { name: "Token 检查", exact: true }).click();
    const tokenInput = page.getByRole("textbox", { name: "Kubernetes Token", exact: true });
    await expect(tokenInput).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px token access review`);
    await tokenInput.fill("e2e-user-token");
    await page.getByRole("button", { name: "打开终端", exact: true }).click();
    await page.getByRole("button", { name: "验证 Token 并检查权限", exact: true }).click();
    await expect(page.getByText("Token 权限", { exact: true })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px token permissions`);
    await page.getByRole("tab", { name: "签发 Token", exact: true }).click();
    await expect(page.getByText("签发临时 Token", { exact: true })).toBeVisible();
    const grantResource = page.getByRole("combobox", { name: "资源 1", exact: true });
    await expect(grantResource).toBeEnabled();
    await grantResource.click();
    const grantListbox = page.getByRole("listbox", { name: "资源 1选项列表", exact: true });
    await expect(grantListbox).toBeVisible();
    await expectElementInsideViewport(page, grantListbox, `${viewport.width}px access grant resource selector`);
    await page.getByRole("button", { name: "全选当前结果", exact: true }).click();
    await expect(grantResource).toContainText("已选择");
    await expectNoPageOverflow(page, `${viewport.width}px access grant resource menu`);
    await page.keyboard.press("Escape");
    await expectNoPageOverflow(page, `${viewport.width}px access token issuance`);
  }
});

test("Discovery 无可用资源时权限与检查自动退回手动输入", async ({ page }) => {
  await installApiMocks(page, { emptyDiscovery: true });
  await page.goto("/access");
  await expect(page.getByRole("textbox", { name: "资源", exact: true })).toHaveValue("pods");
  await expect(page.getByRole("textbox", { name: "API 组", exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "子资源", exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "资源名称", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "命名空间", exact: true })).toContainText("default");
  await expectNoPageOverflow(page, "empty discovery access review");
});

test("通用资源收藏、视图、列偏好和本地模板可持久化", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/resources/example.io/v1/widgets?namespace=default");
  await page.getByRole("button", { name: "收藏类型" }).click();
  await expect(page.getByRole("button", { name: "已收藏" })).toBeVisible();
  await page.getByRole("button", { name: "视图" }).click();
  await page.getByRole("menuitem", { name: "保存当前视图" }).click();
  await expect(page.getByText("已保存视图“default · 默认视图”")).toBeVisible();
  await page.getByRole("button", { name: "视图" }).click();
  await expect(page.getByRole("menuitem", { name: "default · 默认视图", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "列", exact: true }).click();
  await page.getByRole("menuitem", { name: "标签" }).click();
  await expect(page.getByRole("columnheader", { name: "标签" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "创建 YAML" }).click();
  const dialog = page.getByRole("dialog", { name: "创建 Widget" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("tab", { name: "表单" }).click();
  await dialog.getByLabel("搜索 Schema 字段").fill("尺寸");
  await expect(dialog.getByText("匹配 1 个顶层字段；嵌套字段会按名称和说明过滤。")).toBeVisible();
  await dialog.getByLabel("搜索 Schema 字段").fill("");
  await dialog.getByRole("button", { name: "本地模板" }).click();
  await page.getByRole("menuitem", { name: "从当前 YAML 另存模板" }).click();
  await expect(page.getByText(/已保存本地模板/)).toBeVisible();
  await dialog.getByRole("button", { name: "全屏编辑" }).click();
  await expect(dialog.getByRole("button", { name: "退出全屏" })).toBeVisible();
  await expectElementInsideViewport(page, dialog, "fullscreen generic editor");
  await expectNoPageOverflow(page, "fullscreen generic editor");
  await dialog.getByRole("button", { name: "本地模板" }).click();
  await expect(page.getByRole("menuitem", { name: /example · Widget/ })).toBeVisible();
});

test("Pod 日志支持时间范围和 Init Container，终端可通过同源 WebSocket 交互", async ({ page }) => {
  await installApiMocks(page);
  let terminalInput = "";
  await page.routeWebSocket("**/api/v1/pods/**/terminal?**", (ws) => {
    ws.onMessage((message) => {
      const frame = JSON.parse(String(message)) as { type: string; data?: string };
      if (frame.type === "input") {
        terminalInput += atob(frame.data ?? "");
        ws.send(JSON.stringify({ type: "output", data: btoa("hello from terminal\r\n") }));
      }
    });
    setTimeout(() => ws.send(JSON.stringify({ type: "ready" })), 20);
  });

  await page.goto("/pods/default/web-abcdef-12345?tab=logs");
  const timeRange = page.getByLabel("日志时间范围");
  await expect(timeRange).toBeVisible();
  const sinceRequest = page.waitForRequest((request) => request.url().includes("/logs") && request.url().includes("sinceSeconds=900"));
  await timeRange.click();
  await page.getByRole("option", { name: "最近 15 分钟" }).click();
  await sinceRequest;
  await expect(page.getByText(/时间范围 15 分钟/)).toBeVisible();

  await page.goto("/pods");
  const podRow = page.getByRole("row").filter({ hasText: "web-abcdef-12345" });
  await podRow.getByRole("button", { name: /操作 Pod/ }).click();
  await page.getByRole("menuitem", { name: "进入终端" }).click();
  await expect(page).toHaveURL(/tab=terminal/);
  await expect(page.getByRole("tab", { name: /终端/ })).toHaveAttribute("aria-selected", "true");

  const containerSelect = page.getByLabel("终端容器");
  await expect(containerSelect).toContainText("web · Running");
  await containerSelect.click();
  await expect(page.getByRole("option", { name: /migrate · 初始化容器\/边车容器 · Terminated/ })).toBeVisible();
  await page.getByRole("option", { name: /migrate · 初始化容器\/边车容器 · Terminated/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "容器当前状态为 Terminated" })).toBeVisible();
  await expect(page.getByRole("button", { name: "连接终端" })).toBeDisabled();
  await containerSelect.click();
  await page.getByRole("option", { name: /web · Running/ }).click();
  await expect(page.getByRole("button", { name: "连接终端" })).toBeEnabled();

  await page.getByRole("button", { name: "连接终端" }).click();
  await expect(page.getByRole("status").filter({ hasText: "已连接" })).toBeVisible();
  await expect(page.getByRole("application", { name: "Pod 容器终端" })).toBeVisible();
  await page.getByRole("application", { name: "Pod 容器终端" }).click();
  await page.keyboard.type("echo hello");
  await page.keyboard.press("Enter");
  await expect.poll(() => terminalInput).toContain("echo hello\r");
  await expect(page.locator(".xterm-accessibility")).toContainText("hello from terminal");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoPageOverflow(page, "pod terminal");
});

test("一键诊断入口覆盖 Pod、工作负载、Service、Ingress、PVC 与 Node", async ({ page }) => {
  await installApiMocks(page);
  const targets = [
    "/pods/default/web-abcdef-12345",
    "/workloads/deployment/default/web",
    "/network/services/default/web",
    "/network/ingresses/default/web",
    "/storage/claims/production/data-claim",
    "/nodes/worker-0001",
  ];
  for (const target of targets) {
    await page.goto(target);
    await page.getByRole("button", { name: "一键诊断" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("容器处于 CrashLoopBackOff")).toBeVisible();
    await expectNoPageOverflow(page, `diagnosis entry ${target}`);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
});

test("一键诊断展示检查、证据与建议，并适配桌面及移动端", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/pods/default/web-abcdef-12345");
    await page.getByRole("button", { name: "一键诊断" }).click();
    const dialog = page.getByRole("dialog", { name: "诊断 pod web-abcdef-12345" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("发现 1 个需要立即处理的问题")).toBeVisible();
    await expect(dialog.getByText("容器处于 CrashLoopBackOff")).toBeVisible();
    await expect(dialog.getByText("上次终止")).toBeVisible();
    await expect(dialog.getByText("OOMKilled（退出码 137）")).toBeVisible();
    await expect(dialog.getByText("kubectl describe pod web-abcdef-12345 -n default")).toBeVisible();
    await expect(dialog.getByRole("button", { name: /复制排查命令/ })).toBeVisible();
    await expect(dialog.getByRole("link", { name: /worker-0001/ })).toBeVisible();
    await expect(dialog.getByText("当前身份缺少部分日志权限，日志检查已跳过")).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px diagnosis dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px diagnosis dialog`);
    await page.screenshot({ path: `test-results/mobile-interactions/diagnosis-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");
  }
});

test("Pod 终端在无 pods/exec 权限时保留入口并解释原因", async ({ page }) => {
  await installApiMocks(page, { podExec: false });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/pods/default/web-abcdef-12345?tab=terminal");
  await expect(page.getByRole("tab", { name: /终端/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "当前身份不能进入容器终端" })).toBeVisible();
  await expect(page.getByText(/create pods\/exec/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "前往权限与检查" })).toBeVisible();
  await expect(page.getByRole("application", { name: "Pod 容器终端" })).toHaveCount(0);
  await expectNoPageOverflow(page, "pod terminal permission state");
});

test("Pod 终端可创建受审计的 Ephemeral Container 调试容器", async ({ page }) => {
  const ephemeralRequests: Array<{ image: string; targetContainerName?: string; shell?: string }> = [];
  await installApiMocks(page, { ephemeralRequests });
  await page.goto("/pods/default/web-abcdef-12345?tab=terminal");
  await page.getByRole("button", { name: "调试容器", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "创建 Ephemeral Container" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("调试目标容器")).toContainText("web");
  await expect(dialog.getByText(/update pods\/ephemeralcontainers/)).toBeVisible();
  await dialog.getByRole("button", { name: "创建调试容器" }).click();

  await expect.poll(() => ephemeralRequests).toEqual([{ image: "busybox:1.36", targetContainerName: "web", shell: "sh" }]);
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/调试容器 debug-e2e01 已创建/)).toBeVisible();
  await expectNoPageOverflow(page, "ephemeral container desktop");
});

test("Ephemeral Container 弹窗在 320px 与 390px 视口内完整可用", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/pods/default/web-abcdef-12345?tab=terminal");

  for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.getByRole("button", { name: "调试容器", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "创建 Ephemeral Container" });
    await expect(dialog).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px ephemeral dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px ephemeral dialog`);

    await dialog.getByLabel("调试目标容器").click();
    await expect(page.getByRole("option", { name: /web · Running/ })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px ephemeral target menu`);
    await page.keyboard.press("Escape");
    await expectNoSeriousAccessibilityViolations(page, `${viewport.width}px ephemeral dialog`);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
});

test("发布历史回滚确认展示 Pod 模板 Diff", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web?tab=history");
  await expect(page.getByText("Pod 模板变更 Preview")).toHaveCount(0);
  const historyRow = page.getByRole("row").filter({ hasText: "#1" });
  await historyRow.getByRole("button", { name: "回滚" }).click();
  const dialog = page.getByRole("alertdialog", { name: "回滚到 revision 1？" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Pod 模板变更 Preview")).toBeVisible();
  await expect(dialog.getByLabel("回滚变更预览")).toContainText("nginx:1.25");
  await expectElementInsideViewport(page, dialog, "rollback preview dialog");
  await expectNoPageOverflow(page, "rollback preview dialog");
});

test("节点标签和污点支持新增、编辑与删除", async ({ page }) => {
  const metadataRequests: NodeMetadataRequest[] = [];
  await installApiMocks(page, { nodeMetadataRequests: metadataRequests });
  await page.goto("/nodes/worker-0001?tab=labels");

  await expect(page.getByRole("heading", { name: /节点标签/ })).toBeVisible();
  await page.getByRole("button", { name: "添加标签" }).click();
  let dialog = page.getByRole("dialog", { name: "添加节点标签" });
  await dialog.getByLabel("标签键").fill("topology.kubernetes.io/zone");
  await dialog.getByLabel("标签值").fill("az-1");
  await dialog.getByRole("button", { name: "添加标签" }).click();
  await expect(page.getByText("topology.kubernetes.io/zone", { exact: true })).toBeVisible();
  await expect(page.getByText("az-1", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "编辑标签 topology.kubernetes.io/zone" }).click();
  dialog = page.getByRole("dialog", { name: "编辑节点标签" });
  await dialog.getByLabel("标签值").fill("az-2");
  await dialog.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText("az-2", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "删除标签 topology.kubernetes.io/zone" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("删除节点标签？");
  await page.getByRole("button", { name: "确认删除" }).click();
  await expect(page.getByText("topology.kubernetes.io/zone", { exact: true })).not.toBeVisible();

  await page.getByRole("tab", { name: /污点/ }).click();
  await expect(page.getByRole("heading", { name: /节点污点/ })).toBeVisible();
  await page.getByRole("button", { name: "添加污点" }).click();
  dialog = page.getByRole("dialog", { name: "添加节点污点" });
  await dialog.getByLabel("污点键").fill("dedicated");
  await dialog.getByLabel("污点值").fill("gpu");
  await dialog.getByLabel("污点效果").click();
  await page.getByRole("option", { name: "NoExecute" }).click();
  await dialog.getByRole("button", { name: "添加污点" }).click();
  await expect(page.getByText("dedicated=gpu", { exact: true })).toBeVisible();
  await expect(page.getByText("NoExecute", { exact: true })).toBeVisible();
  await expect(page.getByText(/驱逐不 toleration 该污点的已有 Pod/)).toBeVisible();

  await page.getByRole("button", { name: "编辑污点 dedicated NoExecute" }).click();
  dialog = page.getByRole("dialog", { name: "编辑节点污点" });
  await dialog.getByLabel("污点值").fill("gpu-a");
  await dialog.getByRole("button", { name: "保存修改" }).click();
  await expect(page.getByText("dedicated=gpu-a", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "删除污点 dedicated NoExecute" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("删除节点污点？");
  await page.getByRole("button", { name: "确认删除" }).click();
  await expect(page.getByText("dedicated=gpu-a", { exact: true })).not.toBeVisible();

  expect(metadataRequests.map((request) => request.path)).toEqual([
    "/api/v1/nodes/worker-0001/labels",
    "/api/v1/nodes/worker-0001/labels",
    "/api/v1/nodes/worker-0001/labels",
    "/api/v1/nodes/worker-0001/taints",
    "/api/v1/nodes/worker-0001/taints",
    "/api/v1/nodes/worker-0001/taints",
  ]);
  expect(metadataRequests.every((request) => request.method === "PUT" && request.csrf === csrfToken)).toBe(true);
  expect(metadataRequests.map((request) => request.body.resourceVersion)).toEqual(["1", "2", "3", "4", "5", "6"]);
});

test("顶部栏与侧栏读取真实集群上下文", async ({ page }) => {
  await installApiMocks(page, {
    overview: {
      ...overview,
      cluster: { name: "commercial-e2e", version: "v9.9.9", cni: "TelemetryCNI", status: "Degraded", metricsAvailable: true },
    },
  });
  await page.goto("/nodes");

  const currentCluster = page.getByLabel("当前集群");
  await expect(currentCluster).toContainText("commercial-e2e");
  await expect(currentCluster).toContainText("部分异常");
  const connection = page.getByRole("status", { name: "集群连接状态" });
  await expect(connection).toContainText("集群部分异常");
  await expect(connection).toContainText("Kubernetes v9.9.9 · TelemetryCNI");
  await expect(page.getByText("kubedo-lab")).toHaveCount(0);
});

test("桌面端仅内容区滚动且侧栏保持固定", async ({ page }) => {
  await installApiMocks(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/access");
  await expect(page.getByRole("heading", { name: "权限与检查", exact: true })).toBeVisible();

  const sidebar = page.locator("aside");
  const main = page.locator("main");
  await expect(sidebar).toBeVisible();
  const before = await sidebar.boundingBox();
  const mainBox = await main.boundingBox();
  expect(before).not.toBeNull();
  expect(mainBox).not.toBeNull();
  expect(mainBox!.x).toBeGreaterThanOrEqual(before!.x + before!.width - 1);

  await main.evaluate((element) => {
    const spacer = document.createElement("div");
    spacer.dataset.testid = "sidebar-scroll-spacer";
    spacer.style.height = "2400px";
    element.appendChild(spacer);
  });
  await main.evaluate((element) => element.scrollTo(0, 900));
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)).toBe(true);
  await waitForVisualStability(page);

  const after = await sidebar.boundingBox();
  expect(after).not.toBeNull();
  expect(Math.abs(after!.x - before!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
  expect(after!.y).toBeGreaterThanOrEqual(0);
  await expectNoPageOverflow(page, "desktop fixed sidebar while scrolling");
});

test("移动端仅内容区滚动且顶栏保持固定", async ({ page }) => {
  await installApiMocks(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/nodes");
  await expect(page.getByRole("heading", { name: "节点管理", exact: true })).toBeVisible();

  const header = page.locator("header");
  const main = page.locator("main");
  const before = await header.boundingBox();
  expect(before).not.toBeNull();

  await main.evaluate((element) => {
    const spacer = document.createElement("div");
    spacer.style.height = "2000px";
    element.appendChild(spacer);
  });
  await main.evaluate((element) => element.scrollTo(0, 700));
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await waitForVisualStability(page);

  const after = await header.boundingBox();
  expect(after).not.toBeNull();
  expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
  await expectNoPageOverflow(page, "mobile content-only scrolling");
});

test("其他功能默认折叠并可展开访问低频导航", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/");

  const other = page.getByRole("button", { name: "其他功能", exact: true });
  await expect(other).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("nav a")).toHaveText(["总览", "工作负载", "节点管理", "服务与路由", "配置与密钥", "存储", "命名空间", "事件", "Helm", "资源浏览器", "弹性与可用性", "Pod 实例", "YAML 创建"]);
  await expect(page.getByRole("link", { name: "应用工作台", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "集群配置", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "治理与策略", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "权限与检查", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "镜像仓库", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "系统信息", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "审计日志", exact: true })).toHaveCount(0);

  await other.click();
  await expect(other).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#other-navigation a")).toHaveText(["应用工作台", "集群配置", "镜像仓库", "权限与检查", "审计日志", "治理与策略", "系统信息"]);
  await expect(page.getByRole("link", { name: "应用工作台", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "集群配置", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "镜像仓库", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "系统信息", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "审计日志", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "治理与策略", exact: true }).click();
  await expect(page).toHaveURL(/\/governance$/);
  await expect(page.getByRole("heading", { name: "治理与策略", exact: true })).toBeVisible();
  await expect(other).toHaveAttribute("aria-expanded", "true");

  await page.goto("/access");
  await expect(page.getByRole("heading", { name: "权限与检查", exact: true })).toBeVisible();
  await expect(other).toHaveAttribute("aria-expanded", "true");
  await other.click();
  await expect(other).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: "权限与检查", exact: true })).toHaveCount(0);
  await expectNoPageOverflow(page, "other navigation");
});

test("系统信息页展示统一出站网络并允许管理员手动检查更新", async ({ page }) => {
  const updateRequests: Array<{ method: string; csrf: string | null }> = [];
  await installApiMocks(page, { systemUpdateRequests: updateRequests });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/system");

  await expect(page.getByRole("heading", { name: "系统信息", exact: true })).toBeVisible();
  await expect(page.getByText("统一出站网络", { exact: true })).toBeVisible();
  await expect(page.getByText("0.1.9", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("https://egress-proxy.operations.internal.example.test:8443", { exact: true })).toBeVisible();
  await expect(page.getByText("发现新版本", { exact: true })).toBeVisible();
  await expect(page.getByText("Improves unified egress diagnostics", { exact: false })).toBeVisible();
  await expectNoPageOverflow(page, "desktop system page");
  await expectNoSeriousAccessibilityViolations(page, "desktop system page");

  await page.getByRole("button", { name: "立即检查", exact: true }).click();
  await expect(page.getByText("已是最新", { exact: true })).toBeVisible();
  expect(updateRequests).toHaveLength(1);
  expect(updateRequests[0].method).toBe("POST");
  expect(updateRequests[0].csrf).toBe(csrfToken);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 10_000 });

  await page.getByRole("button", { name: "帮助", exact: true }).click();
  const about = page.getByRole("dialog", { name: "关于 Dosh Console" });
  await expect(about).toBeVisible();
  await expect(about.getByText("v0.1.9", { exact: true })).toBeVisible();
  await expect(about.getByRole("link", { name: "查看系统信息" })).toBeVisible();
  await expectElementInsideViewport(page, about, "desktop about dialog");
  await expectNoPageOverflow(page, "desktop about dialog");
});

test("管理员可在系统页动态启用统一出站网络", async ({ page }) => {
  const egressRequests: EgressRequest[] = [];
  const egressPreflightRequests: EgressRequest[] = [];
  const disabledSystemInfo: SystemInfo = {
    ...systemInfo,
    egress: { mode: "direct", enabled: false, credentialsConfigured: false, caConfigured: false, source: "runtime" },
  };
  const disabledEgressSettings: EgressSettings = {
    mode: "direct", effectiveMode: "direct", enabled: false, credentialsConfigured: false, caConfigured: false,
    source: "runtime", revision: "egress-direct",
    networkPolicy: { enabled: true, mode: "runtime", autoManage: true, canAutoManage: true, policyName: "dosh-egress-runtime" },
  };
  await installApiMocks(page, { systemInfo: disabledSystemInfo, egressSettings: disabledEgressSettings, egressRequests, egressPreflightRequests });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/system");

  await expect(page.getByText("未启用", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "配置代理", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "统一出站网络配置" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("combobox", { name: "代理模式" }).click();
  await page.getByRole("option", { name: "启用显式代理", exact: true }).click();
  await dialog.getByLabel("HTTP 代理").fill("http://proxy.example.internal:3128");
  await dialog.getByLabel("HTTPS 代理").fill("http://proxy.example.internal:3128");
  await dialog.getByLabel("NO_PROXY").fill(".svc,.cluster.local");
  await dialog.getByLabel("代理用户名").fill("dosh");
  await dialog.getByLabel("代理密码").fill("proxy-secret");
  await dialog.getByRole("button", { name: "预检目标与策略", exact: true }).click();
  await expect(dialog.getByText("预检通过", { exact: true })).toBeVisible();
  await expect(dialog.getByText(/192\.0\.2\.10\/32/).first()).toBeVisible();
  expect(egressPreflightRequests).toHaveLength(1);
  expect(egressPreflightRequests[0].csrf).toBe(csrfToken);
  expect(egressPreflightRequests[0].body.httpProxy).toBe("http://proxy.example.internal:3128");
  await expectNoPageOverflow(page, "desktop egress configuration dialog");
  await expectNoHorizontalOverflowInside(dialog, "desktop egress configuration dialog content");

  await dialog.getByRole("button", { name: "保存并应用", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("已启用", { exact: true })).toBeVisible();
  await expect(page.getByText("统一代理", { exact: true })).toBeVisible();
  expect(egressRequests).toHaveLength(1);
  expect(egressRequests[0]).toEqual({
    method: "PUT",
    csrf: csrfToken,
    body: {
      mode: "explicit",
      httpProxy: "http://proxy.example.internal:3128",
      httpsProxy: "http://proxy.example.internal:3128",
      noProxy: ".svc,.cluster.local",
      username: "dosh",
      password: "proxy-secret",
      clearCredentials: false,
      clearCA: false,
      revision: "egress-direct",
    },
  });
  await expectNoPageOverflow(page, "desktop system page after egress update");
});

test("系统信息页和关于弹窗在移动端不溢出", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  for (const viewport of [{ width: 320, height: 720 }, { width: 360, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/system");
    await expect(page.getByRole("heading", { name: "系统信息", exact: true })).toBeVisible();
    await expect(page.getByText("统一出站网络", { exact: true })).toBeVisible();
    await expect(page.getByText(systemInfo.egress.noProxy!, { exact: true })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px system page`);
    await expectNoHorizontalOverflowInside(page.locator("main"), `${viewport.width}px system page content`);
    await page.screenshot({ path: `test-results/mobile-system/system-${viewport.width}.png`, fullPage: true });

    await page.getByRole("button", { name: "配置代理", exact: true }).click();
    const egressDialog = page.getByRole("dialog", { name: "统一出站网络配置" });
    await expect(egressDialog).toBeVisible();
    await expectElementInsideViewport(page, egressDialog, `${viewport.width}px egress configuration dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px egress configuration dialog`);
    await expectNoHorizontalOverflowInside(egressDialog, `${viewport.width}px egress configuration dialog content`);
    await page.screenshot({ path: `test-results/mobile-system/egress-${viewport.width}.png`, fullPage: false });
    await page.keyboard.press("Escape");
    await expect(egressDialog).toHaveCount(0);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("button", { name: /用户菜单/ }).click();
    await page.getByRole("menuitem", { name: "帮助", exact: true }).click();
    const about = page.getByRole("dialog", { name: "关于 Dosh Console" });
    await expect(about).toBeVisible();
    await expect(about.getByText("v0.1.9", { exact: true })).toBeVisible();
    await expectElementInsideViewport(page, about, `${viewport.width}px about dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px about dialog`);
    await expectNoHorizontalOverflowInside(about, `${viewport.width}px about dialog content`);
    await page.screenshot({ path: `test-results/mobile-system/about-${viewport.width}.png`, fullPage: false });
    await page.keyboard.press("Escape");
    await expect(about).toHaveCount(0);
  }
});

test("总览页面包屑读取真实集群上下文", async ({ page }) => {
  await installApiMocks(page, {
    overview: {
      ...overview,
      cluster: { name: "commercial-overview", version: "v9.9.9", cni: "TelemetryCNI", status: "Healthy", metricsAvailable: true },
    },
  });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "集群总览" })).toBeVisible();
  await expect(page.getByText("总览 / commercial-overview")).toBeVisible();
  await expect(page.getByText("总览 / kubedo-lab")).toHaveCount(0);
});

test("总览不可用时显示真实集群降级状态", async ({ page }) => {
  await installApiMocks(page, { overviewStatus: 503 });
  await page.goto("/nodes");

  const connection = page.getByRole("status", { name: "集群连接状态" });
  await expect(connection).toContainText("集群状态不可用");
  await expect(connection.getByRole("button", { name: "重试" })).toBeVisible();
  await expect(page.getByText("集群连接正常")).toHaveCount(0);
  await expect(page.getByText("kubedo-lab")).toHaveCount(0);
});

test("工作负载筛选条件可刷新、分享并随前进后退恢复", async ({ page, context }) => {
  test.setTimeout(150_000);
  await installApiMocks(page);
  await page.goto("/workloads");
  const search = page.getByPlaceholder("搜索工作负载名称");
  const namespace = page.getByRole("combobox", { name: "命名空间筛选" });
  const kind = page.getByRole("combobox", { name: "工作负载类型筛选" });
  const status = page.getByRole("combobox", { name: "工作负载状态筛选" });

  await search.fill("web");
  await expect(search).toHaveValue("web");
  await expect(page).toHaveURL(/q=web/);
  await namespace.click();
  await page.getByRole("option", { name: "default" }).click();
  await expect(page).toHaveURL(/namespace=default/);
  await kind.click();
  await page.getByRole("option", { name: "deployment" }).click();
  await expect(page).toHaveURL(/kind=deployment/);
  await status.click();
  await page.getByRole("option", { name: "Running" }).click();
  await expect(page).toHaveURL(/status=Running/);
  await expect(page.getByRole("link", { name: "web", exact: true })).toBeVisible();

  await page.reload();
  await expect(search).toHaveValue("web");
  await expect(namespace).toContainText("default");
  await expect(kind).toContainText("deployment");
  await expect(status).toContainText("Running");
  await expect(page.getByRole("link", { name: "web", exact: true })).toBeVisible();

  const sharedURL = page.url();
  const sharedPage = await context.newPage();
  await installApiMocks(sharedPage);
  await sharedPage.goto(sharedURL);
  await expect(sharedPage.getByPlaceholder("搜索工作负载名称")).toHaveValue("web");
  await expect(sharedPage.getByRole("combobox", { name: "命名空间筛选" })).toContainText("default");
  await expect(sharedPage.getByRole("combobox", { name: "工作负载类型筛选" })).toContainText("deployment");
  await expect(sharedPage.getByRole("combobox", { name: "工作负载状态筛选" })).toContainText("Running");
  await expect(sharedPage.getByRole("link", { name: "web", exact: true })).toBeVisible();

  await search.fill("api");
  await expect(page).toHaveURL(/q=api/);
  await expect(page.getByText("没有匹配的工作负载")).toBeVisible();
  await search.fill("");
  await expect(page).not.toHaveURL(/[?&]q=/);
  await status.click();
  await page.getByRole("option", { name: "Failed" }).click();
  await expect(page).toHaveURL(/status=Failed/);
  await expect(page.getByText("没有匹配的工作负载")).toBeVisible();
  await status.click();
  await page.getByRole("option", { name: "Running" }).click();
  await expect(page.getByRole("link", { name: "web", exact: true })).toBeVisible();

  await page.goto("/nodes");
  await expect(page.getByRole("heading", { name: "节点管理" })).toBeVisible();
  await page.goBack({ waitUntil: "commit" });
  await expect(page).toHaveURL(/kind=deployment/);
  await expect(page).toHaveURL(/status=Running/);
  await expect(search).toHaveValue("");
  await expect(namespace).toContainText("default");
  await page.goForward();
  await expect(page).toHaveURL(/\/nodes$/);
  await page.goBack();
  await expect(page).toHaveURL(/namespace=default/);
});

test("工作负载扩容发送带 CSRF 的受控写请求", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads");
  await page.getByRole("link", { name: "web", exact: true }).click();
  await expect(page.getByRole("heading", { name: "web" })).toBeVisible();

  await page.getByRole("button", { name: "扩缩容" }).click();
  await expect(page.getByRole("dialog", { name: "调整副本数" })).toBeVisible();
  await page.getByLabel("期望副本数").fill("3");

  const scaleRequest = page.waitForRequest((request) =>
    request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/workloads/deployment/default/web/scale",
  );
  await page.getByRole("button", { name: "确认调整" }).click();
  const request = await scaleRequest;

  expect(request.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(request.postDataJSON()).toEqual({ replicas: 3 });
  await expect(page.getByText("副本数已调整为 3")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "调整副本数" })).toBeHidden();
});

test("工作负载镜像更新携带容器和资源版本并发送 CSRF", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web");
  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "更新镜像" }).click();
  await expect(page.getByRole("dialog", { name: "更新容器镜像" })).toBeVisible();
  await page.locator("#workload-image-row-web").getByLabel("镜像地址").fill("registry.example.test/web:2");

  const imageRequest = page.waitForRequest((request) =>
    request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/workloads/deployment/default/web/pod-template",
  );
  await page.getByRole("button", { name: "确认更新" }).click();
  const request = await imageRequest;

  expect(request.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(request.postDataJSON()).toMatchObject({
    resourceVersion: "42",
    source: "form",
    template: {
      spec: {
        initContainers: [{ name: "init-config", image: "busybox:1.37" }],
        containers: [{ name: "web", image: "registry.example.test/web:2" }],
      },
    },
  });
  await expect(page.getByText("已更新 1 个容器镜像，滚动发布已触发")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "更新容器镜像" })).toBeHidden();
});

test("镜像仓支持多源配置、连接测试、默认切换和删除", async ({ page }) => {
  const registryRequests: RegistryRequest[] = [];
  await installApiMocks(page, { registryRequests });
  await page.goto("/registries");

  await expect(page.getByRole("heading", { name: "镜像仓库", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Primary Registry/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Harbor", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "测试连接", exact: true }).first().click();
  await expect(page.getByText("连接正常", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "设为默认", exact: true }).click();
  await expect(page.getByText("Harbor 已设为默认镜像仓")).toBeVisible();
  expect(registryRequests.some((request) => request.method === "PUT" && request.path === "/api/v1/container-registries/harbor" && request.body?.default === true)).toBe(true);

  await page.getByRole("button", { name: "添加镜像仓", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "添加镜像仓" });
  await editor.getByLabel("名称").fill("Staging Registry");
  await editor.getByLabel("镜像仓地址").fill("https://staging.example.com");
  await editor.getByLabel("仓库范围（可选）").fill("staging");
  await editor.getByLabel("拉取 Secret（可选）").fill("staging-pull");
  await editor.getByRole("button", { name: "添加镜像仓", exact: true }).click();
  await expect(page.getByText("镜像仓 Staging Registry 已创建")).toBeVisible();

  const created = registryRequests.find((request) => request.method === "POST");
  expect(created?.body).toMatchObject({
    name: "Staging Registry",
    endpoint: "https://staging.example.com",
    repositoryPrefix: "staging",
    pullSecretName: "staging-pull",
    authType: "anonymous",
  });

  const card = page.locator("div.rounded-lg.border.bg-card").filter({ hasText: "Staging Registry" });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "删除", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "确认删除", exact: true }).click();
  await expect(page.getByText("镜像仓 Staging Registry 已删除")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Staging Registry", exact: true })).toHaveCount(0);
});

test("镜像选择器可搜索仓库与 Tag 并默认锁定镜像所属仓库", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web");
  await page.getByRole("button", { name: "更新镜像", exact: true }).click();
  const updateDialog = page.getByRole("dialog", { name: "更新容器镜像" });
  let webImageRow = updateDialog.locator("#workload-image-row-web");
  await webImageRow.getByLabel("镜像地址").fill("registry.example.com/platform/api:1.0.0");
  await webImageRow.getByRole("button", { name: "浏览镜像仓" }).click();

  const picker = page.getByRole("dialog", { name: "选择容器镜像" });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole("button", { name: "切换镜像仓" })).toBeVisible();
  await expect(picker.getByRole("combobox", { name: "镜像仓" })).toContainText("Primary Registry");
  await picker.getByRole("combobox", { name: "镜像仓" }).click();
  await expect(page.getByRole("option", { name: /Primary Registry/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /Harbor/ })).toHaveCount(0);
  await picker.getByRole("combobox", { name: "镜像仓" }).click();

  await picker.getByRole("button", { name: "切换镜像仓" }).click();
  await picker.getByRole("combobox", { name: "镜像仓" }).click();
  await expect(page.getByRole("option", { name: /Harbor/ })).toBeVisible();
  await picker.getByRole("combobox", { name: "镜像仓" }).click();

  const repositoryList = picker.getByRole("listbox", { name: "仓库列表" });
  const tagList = picker.getByRole("listbox", { name: "Tag 列表" });
  await expect(repositoryList).toBeHidden();
  await expect(tagList).toBeHidden();
  await picker.getByRole("button", { name: "展开仓库列表" }).click();
  await expect(repositoryList).toBeVisible();
  await picker.getByLabel("搜索仓库").fill("api");
  await picker.getByRole("option", { name: "platform/api", exact: true }).click();
  await expect(repositoryList).toBeHidden();
  await expect(tagList).toBeVisible();
  await picker.getByLabel("搜索 Tag").fill("2.0");
  await picker.getByRole("option", { name: "2.0.0", exact: true }).click();
  await expect(tagList).toBeHidden();
  await expect(picker.getByText("registry.example.com/platform/api:2.0.0", { exact: true })).toBeVisible();
  await picker.getByRole("button", { name: "使用此镜像", exact: true }).click();
  await expect(picker).toBeHidden();
  webImageRow = updateDialog.locator("#workload-image-row-web");
  await expect(webImageRow.getByLabel("镜像地址")).toHaveValue("registry.example.com/platform/api:2.0.0");

  const imageRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/workloads/deployment/default/web/pod-template");
  await updateDialog.getByRole("button", { name: "确认更新", exact: true }).click();
  expect((await imageRequest).postDataJSON()).toMatchObject({
    resourceVersion: "42",
    source: "form",
    template: { spec: { containers: [{ name: "web", image: "registry.example.com/platform/api:2.0.0" }] } },
  });
});

test("镜像仓页面与镜像选择器在 320px 和 390px 视口内无横向溢出", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);

  for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/registries");
    await expect(page.getByRole("heading", { name: "镜像仓库", exact: true })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px container registries`);
    await page.screenshot({ path: `test-results/mobile-registries/page-${viewport.width}.png`, fullPage: true });

    await page.goto("/workloads/deployment/default/web");
    await page.getByRole("button", { name: "更新镜像", exact: true }).click();
    const webImageRow = page.locator("#workload-image-row-web");
    await webImageRow.getByRole("button", { name: "浏览镜像仓" }).click();
    const picker = page.getByRole("dialog", { name: "选择容器镜像" });
    await expect(picker).toBeVisible();
    await expectElementInsideViewport(page, picker, `${viewport.width}px image picker`);
    await expectNoPageOverflow(page, `${viewport.width}px image picker`);

    await picker.getByRole("combobox", { name: "镜像仓" }).click();
    const registryOptions = page.getByRole("listbox", { name: "镜像仓选项列表" });
    await expect(registryOptions).toBeVisible();
    await expectElementInsideViewport(page, registryOptions, `${viewport.width}px registry options`);
    await expectNoPageOverflow(page, `${viewport.width}px registry options`);
    await page.screenshot({ path: `test-results/mobile-registries/picker-${viewport.width}.png`, fullPage: false });
  }
});

test("镜像选择器显示仓库与 Tag 接口失败的诊断信息", async ({ page }) => {
  const unavailableRegistry: ContainerRegistry = {
    ...mockContainerRegistries[0],
    lastTest: {
      ok: false,
      message: "registry request failed: context deadline exceeded",
      testedAt: "2026-11-17T06:44:54Z",
      capabilities: { catalog: false, tags: false },
    },
  };
  await installApiMocks(page, {
    containerRegistries: [unavailableRegistry],
    registryFailures: { repositories: true, tags: true },
  });
  await page.goto("/workloads/deployment/default/web");
  await page.getByRole("button", { name: "更新镜像", exact: true }).click();
  await page.locator("#workload-image-row-web").getByRole("button", { name: "浏览镜像仓" }).click();

  const picker = page.getByRole("dialog", { name: "选择容器镜像" });
  await picker.getByRole("button", { name: "展开仓库列表" }).click();
  await expect(picker.getByRole("alert").filter({ hasText: "仓库列表不可用" })).toContainText("networkPolicy.containerRegistries");
  await expect(picker.getByRole("alert").filter({ hasText: "仓库列表不可用" })).toContainText("registry request failed: context deadline exceeded");

  await picker.getByLabel("仓库路径").fill("platform/api");
  await picker.getByRole("button", { name: "展开 Tag 列表" }).click();
  await expect(picker.getByRole("alert").filter({ hasText: "Tag 列表不可用" })).toContainText("networkPolicy.containerRegistries");
  await expect(picker.getByRole("alert").filter({ hasText: "Tag 列表不可用" })).toContainText("registry request failed: context deadline exceeded");
});

test("工作负载容器中心展示全部容器、实例和配置入口", async ({ page }) => {
  test.setTimeout(90_000);
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web?tab=config");
  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
  const center = page.getByTestId("workload-container-center");
  await expect(center).toBeVisible();
  await expect(center.getByTestId("container-init-config")).toContainText("初始化容器");
  const web = center.getByTestId("container-web");
  await expect(web).toContainText("业务容器");
  await expect(web).toContainText("2 个实例");

  await web.getByRole("button", { name: "详情与实例" }).click();
  await expect(web.getByText("MODE=production")).toBeVisible();
  await expect(web.getByText("config → /etc/web")).toBeVisible();
  await expect(web.getByText("就绪探针 · httpGet")).toBeVisible();
  await expect(web.getByTestId("container-instance").first()).toContainText("web-abcdef-12345");
  await expect(web.getByTestId("container-instance").nth(1)).toContainText("web-abcdef-67890");

  await web.getByRole("button", { name: "终端" }).click();
  const terminalDialog = page.getByRole("dialog", { name: "容器终端 · web" });
  await expect(terminalDialog).toBeVisible();
  await expect(terminalDialog.getByRole("button", { name: "web-abcdef-12345" })).toBeVisible();
  await terminalDialog.getByRole("button", { name: "web-abcdef-67890" }).click();
  await expect(terminalDialog.getByText("default/web-abcdef-67890", { exact: false })).toBeVisible();
  await terminalDialog.getByRole("button", { name: "关闭" }).press("Enter");

  await web.getByRole("button", { name: "编辑配置" }).click();
  const editor = page.getByRole("dialog", { name: "Pod 模板 · web" });
  await expect(editor).toBeVisible();
  await expect(editor.getByText("完整 YAML", { exact: true })).toBeVisible();
  await editor.getByRole("button", { name: "取消" }).press("Enter");
  await expect(editor).toBeHidden();
});

test("容器中心与镜像/模板编辑器在桌面和移动端无横向溢出", async ({ page }) => {
  await installApiMocks(page);
  for (const viewport of [{ width: 1440, height: 960 }, { width: 768, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/workloads/deployment/default/web?tab=config");
    await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
    const center = page.getByTestId("workload-container-center");
    await expect(center).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px container center`);
    const overflow = await center.evaluate((element) => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
    expect(overflow.scrollWidth, `${viewport.width}px container center must not overflow horizontally`).toBeLessThanOrEqual(overflow.clientWidth + 1);
    await page.screenshot({ path: `test-results/container-center/center-${viewport.width}.png`, fullPage: true });

    const web = center.getByTestId("container-web");
    await web.getByRole("button", { name: "更新镜像" }).click();
    const imageDialog = page.getByRole("dialog", { name: "更新容器镜像" });
    await expect(imageDialog).toBeVisible();
    await expectElementInsideViewport(page, imageDialog, `${viewport.width}px image update dialog`);
    await expectNoHorizontalOverflowInside(imageDialog, `${viewport.width}px image update dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px image update dialog`);
    await imageDialog.getByRole("button", { name: "取消" }).click();

    await web.getByRole("button", { name: "编辑配置" }).click();
    const templateDialog = page.getByRole("dialog", { name: "Pod 模板 · web" });
    await expect(templateDialog).toBeVisible();
    await expectElementInsideViewport(page, templateDialog, `${viewport.width}px pod template editor`);
    await expectNoHorizontalOverflowInside(templateDialog, `${viewport.width}px pod template editor`);
    await expectNoPageOverflow(page, `${viewport.width}px pod template editor`);
    await page.screenshot({ path: `test-results/container-center/template-${viewport.width}.png`, fullPage: false });
    await templateDialog.getByRole("button", { name: "取消" }).click();
  }
});

test("工作负载实例中的节点名称可跳转到节点详情", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web?tab=pods");
  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();

  await page.getByRole("link", { name: "worker-0001", exact: true }).click();
  await expect(page).toHaveURL(/\/nodes\/worker-0001$/);
  await expect(page.getByRole("heading", { name: "worker-0001", exact: true })).toBeVisible();
});

test("工作负载访问方式可创建、编辑和删除关联 Service", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web?tab=services");
  await expect(page.getByRole("heading", { name: "关联 Service" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "类型" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "访问地址" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "端点" })).toBeVisible();

  await page.getByRole("button", { name: "配置访问方式" }).click();
  const createDialog = page.getByRole("dialog", { name: "配置访问方式" });
  await expect(createDialog).toBeVisible();
  await createDialog.getByLabel("Service 名称").fill("web-public");
  await createDialog.getByRole("combobox", { name: "访问类型" }).click();
  await page.getByRole("option", { name: "Headless（无 ClusterIP）" }).click();
  await createDialog.getByLabel("Service 端口").fill("8080");
  await createDialog.getByLabel("目标端口").fill("8080");
  const createRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/services");
  await createDialog.getByRole("button", { name: "创建 Service" }).click();
  const created = await createRequest;
  expect(created.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(created.postDataJSON()).toMatchObject({ name: "web-public", namespace: "default", type: "ClusterIP", headless: true, selector: { app: "web" } });
  await expect(page.getByText("Headless", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "web-public", exact: true })).toBeVisible();

  const webRow = page.getByRole("row").filter({ has: page.getByRole("link", { name: "web", exact: true }) });
  await webRow.getByRole("button", { name: "操作 Service default/web" }).click();
  await page.getByRole("menuitem", { name: "编辑" }).click();
  const editDialog = page.getByRole("dialog", { name: "编辑 Service" });
  await expect(editDialog).toBeVisible();
  const updateRequest = page.waitForRequest((request) => request.method() === "PUT" && new URL(request.url()).pathname === "/api/v1/services/default/web");
  await editDialog.getByRole("button", { name: "保存修改" }).click();
  const updated = await updateRequest;
  expect(updated.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(updated.postDataJSON()).toMatchObject({ resourceVersion: "42", selector: { app: "web" } });

  await webRow.getByRole("button", { name: "操作 Service default/web" }).click();
  await page.getByRole("menuitem", { name: "删除" }).click();
  const deleteDialog = page.getByRole("alertdialog", { name: /删除 Service web/ });
  await deleteDialog.getByLabel("Service 名称").fill("web");
  const deleteRequest = page.waitForRequest((request) => request.method() === "DELETE" && new URL(request.url()).pathname === "/api/v1/services/default/web");
  await deleteDialog.getByRole("button", { name: "确认删除" }).click();
  const deleted = await deleteRequest;
  expect(deleted.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(new URL(deleted.url()).searchParams.get("resourceVersion")).toBe("43");
  await expect(page.getByRole("link", { name: "web", exact: true })).toHaveCount(0);
});

test("未选择命名空间时创建 Service 按钮提示原因", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/network");

  const button = page.getByRole("button", { name: "创建 Service" });
  await expect(button).toBeDisabled();
  await button.locator("..").hover();
  await expect(page.getByRole("tooltip")).toContainText("请先选择命名空间，再创建 Service");
});

test("CronJob 暂停携带资源版本并发送 CSRF", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/cronjob/default/backup");
  await expect(page.getByRole("heading", { name: "backup", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "暂停调度" }).click();
  await expect(page.getByRole("alertdialog", { name: "暂停 CronJob 调度？" })).toBeVisible();

  const suspendRequest = page.waitForRequest((request) =>
    request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/workloads/cronjob/default/backup/suspend",
  );
  await page.getByRole("button", { name: "确认暂停" }).click();
  const request = await suspendRequest;

  expect(request.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(request.postDataJSON()).toEqual({ suspend: true, resourceVersion: "77" });
  await expect(page.getByText("CronJob 已暂停调度")).toBeVisible();
});

test("创建工作负载支持 StatefulSet 与 Headless Service", async ({ page }) => {
  await installApiMocks(page, { workloadCreate: true });
  await page.goto("/workloads?namespace=default&kind=statefulset");
  await page.getByRole("button", { name: "创建工作负载" }).click();
  const dialog = page.getByRole("dialog", { name: "创建工作负载" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("工作负载类型")).toContainText("StatefulSet");
  await dialog.getByLabel("StatefulSet 名称").fill("db");
  await dialog.getByLabel("Headless Service").fill("db-headless");
  await dialog.getByRole("button", { name: "下一步" }).click();
  await expect(dialog.getByLabel("容器镜像")).toBeVisible();
  await dialog.getByRole("button", { name: "下一步" }).click();
  await expect(dialog.getByText(/kind: StatefulSet/)).toBeVisible();

  const createRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/workloads/create");
  await dialog.getByRole("button", { name: "创建 StatefulSet" }).click();
  const request = await createRequest;
  expect(request.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(request.postDataJSON()).toMatchObject({ kind: "statefulset", name: "db", namespace: "default", serviceName: "db-headless", replicas: 1 });
  await expect(page.getByRole("heading", { name: "db", exact: true })).toBeVisible();
});

test("创建工作负载支持多容器、Init Container 与高级调度", async ({ page }) => {
  test.setTimeout(120_000);
  const createRequests: WorkloadRequestBody[] = [];
  await installApiMocks(page, { workloadCreate: true, workloadCreateRequests: createRequests });
  await page.goto("/workloads?namespace=default&kind=deployment");
  await page.getByRole("button", { name: "创建工作负载" }).click();
  const dialog = page.getByRole("dialog", { name: "创建工作负载" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Deployment 名称").fill("multi");
  await dialog.getByRole("button", { name: "下一步" }).click();
  await expect(dialog.getByLabel("容器镜像")).toBeVisible();

  await dialog.getByRole("button", { name: "添加应用容器" }).click();
  await dialog.locator("#workload-1-container-name").fill("sidecar");
  await dialog.getByLabel("容器镜像 2").fill("envoy:1");

  await dialog.getByRole("button", { name: "添加 Init Container" }).click();
  await dialog.locator("#workload-init-0-container-name").fill("init-config");
  await dialog.getByLabel("初始化容器 容器镜像").fill("busybox:1.37");
  await dialog.locator("#workload-init-0-command").fill("sh\n-c\nwait-for-db");

  await dialog.getByText("容器安全上下文（可选）").first().click();
  await dialog.locator("#workload-run-as-user").fill("1000");
  await dialog.locator("#workload-capabilities-drop").fill("ALL");
  await dialog.getByLabel("只读根文件系统").first().check();

  await dialog.getByText("高级调度与 Pod 安全上下文").click();
  await dialog.getByLabel("优先级类").fill("high-priority");
  await dialog.getByLabel("服务账号").fill("multi-sa");
  await dialog.getByLabel("节点选择器").fill("node-pool=gpu");

  await dialog.getByRole("button", { name: "添加容忍" }).click();
  await dialog.locator('input[placeholder="dedicated"]').fill("dedicated");
  await dialog.locator('input[placeholder="gpu"]').fill("gpu");
  await dialog.getByLabel("效果").click();
  await page.getByRole("option", { name: "NoSchedule", exact: true }).click();

  await dialog.getByRole("button", { name: "添加规则" }).click();
  await dialog.locator('input[placeholder="topology.kubernetes.io/zone"]').fill("topology.kubernetes.io/zone");
  await dialog.locator('input[placeholder="az-a,az-b"]').fill("az-a,az-b");

  await dialog.getByRole("button", { name: "添加约束" }).click();
  await dialog.getByLabel("无法满足时").click();
  await page.getByRole("option", { name: "DoNotSchedule" }).click();

  await dialog.locator("#workload-pod-run-as-user").fill("1001");
  await dialog.locator("#workload-pod-run-as-group").fill("1001");
  await dialog.locator("#workload-pod-fs-group").fill("2000");
  await dialog.getByLabel("runAsNonRoot").last().click();
  await page.getByRole("option", { name: "是", exact: true }).click();
  await dialog.getByLabel("seccompProfile").click();
  await page.getByRole("option", { name: "RuntimeDefault" }).click();

  await dialog.getByRole("button", { name: "下一步" }).click();
  await expect(dialog.getByText(/kind: Deployment/)).toBeVisible();
  await dialog.getByRole("button", { name: "创建 Deployment" }).click();
  await expect.poll(() => createRequests.length).toBe(1);
  await expect(page.getByRole("heading", { name: "multi", exact: true })).toBeVisible();

  const body = createRequests[0];
  expect(body).toMatchObject({
    kind: "deployment",
    name: "multi",
    namespace: "default",
    nodeSelector: { "node-pool": "gpu" },
    priorityClassName: "high-priority",
    serviceAccountName: "multi-sa",
    tolerations: [{ key: "dedicated", operator: "Equal", value: "gpu", effect: "NoSchedule" }],
    nodeAffinity: [{ key: "topology.kubernetes.io/zone", operator: "In", values: ["az-a", "az-b"] }],
    topologySpreadConstraints: [{ maxSkew: 1, topologyKey: "topology.kubernetes.io/zone", whenUnsatisfiable: "DoNotSchedule" }],
    podSecurityContext: { runAsUser: 1001, runAsGroup: 1001, fsGroup: 2000, runAsNonRoot: true, seccompProfile: "RuntimeDefault" },
  });
  const containers = body.containers as Array<Record<string, unknown>>;
  const initContainers = body.initContainers as Array<Record<string, unknown>>;
  expect(containers).toHaveLength(2);
  expect(containers[0]).toMatchObject({ image: "nginx:alpine", securityContext: { runAsUser: 1000, readOnlyRootFilesystem: true, capabilitiesDrop: ["ALL"] } });
  expect(containers[1]).toMatchObject({ name: "sidecar", image: "envoy:1" });
  expect(initContainers[0]).toMatchObject({ name: "init-config", image: "busybox:1.37", command: ["sh", "-c", "wait-for-db"] });
});

test("Deployment 发布进度与发布控制提交资源版本和滚动策略", async ({ page }) => {
  const rolloutRequests: WorkloadRequestBody[] = [];
  await installApiMocks(page, { workloadRolloutRequests: rolloutRequests });
  await page.goto("/workloads/deployment/default/web");
  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByText("发布进度")).toBeVisible();
  await expect(page.getByText("web-7d8f9c6b5")).toBeVisible();
  await expect(page.getByText("当前版本")).toBeVisible();

  await page.getByRole("button", { name: "发布控制" }).click();
  const dialog = page.getByRole("dialog", { name: "发布控制" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("发布状态").click();
  await page.getByRole("option", { name: "暂停发布" }).click();
  await dialog.getByLabel("maxSurge").fill("50%");
  await dialog.getByLabel("maxUnavailable").fill("0");
  await dialog.getByRole("button", { name: "保存发布设置" }).click();
  await expect.poll(() => rolloutRequests.length).toBe(1);

  expect(rolloutRequests[0]).toEqual({ paused: true, maxSurge: "50%", maxUnavailable: "0", resourceVersion: "42" });
  await expect(page.getByText("Deployment 发布已暂停")).toBeVisible();
});

test("CronJob 批处理详情可选择容器并覆盖 Command 与 Args 立即执行", async ({ page }) => {
  const runRequests: WorkloadRequestBody[] = [];
  await installApiMocks(page, { workloadCreate: true, cronJobRunRequests: runRequests });
  await page.goto("/workloads/cronjob/default/backup");
  await expect(page.getByRole("heading", { name: "backup", exact: true })).toBeVisible();
  await expect(page.getByText("批处理状态")).toBeVisible();
  await expect(page.getByText("BackoffLimitExceeded")).toBeVisible();
  await expect(page.getByText("backup-2: job has reached the specified backoff limit")).toBeVisible();
  await expect(page.getByRole("link", { name: "backup-1" })).toBeVisible();

  await page.getByRole("button", { name: "立即执行" }).click();
  const dialog = page.getByRole("alertdialog", { name: "立即执行 backup？" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("combobox", { name: "目标容器" }).click();
  await page.getByRole("option", { name: /worker/ }).click();
  await dialog.getByLabel("Command 覆盖（可选）").fill("/bin/sh\n-c");
  await dialog.getByLabel("Args 覆盖（可选）").fill("worker --once");
  await dialog.getByRole("button", { name: "确认执行" }).click();
  await expect.poll(() => runRequests.length).toBe(1);

  expect(runRequests[0]).toEqual({ containerName: "worker", command: ["/bin/sh", "-c"], args: ["worker --once"] });
  await expect(page.getByRole("heading", { name: "backup-manual-demo", exact: true })).toBeVisible();
});

test("CronJob 立即执行后打开一次性 Job", async ({ page }) => {
  await installApiMocks(page, { workloadCreate: true });
  await page.goto("/workloads/cronjob/default/backup");
  await expect(page.getByRole("heading", { name: "backup", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "立即执行" }).click();
  const dialog = page.getByRole("alertdialog", { name: "立即执行 backup？" });
  const runRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/workloads/cronjob/default/backup/run");
  await dialog.getByRole("button", { name: "确认执行" }).click();
  const request = await runRequest;
  expect(request.headers()["x-csrf-token"]).toBe(csrfToken);
  await expect(page.getByRole("heading", { name: "backup-manual-demo", exact: true })).toBeVisible();
});

test("审计页使用服务端动作目录并导出当前筛选快照", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/audit?namespace=production&result=success&action=scale&q=web");
  await expect(page.getByRole("cell", { name: "alice@example.test" })).toBeVisible();

  await page.getByRole("combobox", { name: "审计动作筛选" }).click();
  await expect(page.getByRole("option", { name: "run-cronjob" })).toBeVisible();
  await expect(page.getByRole("option", { name: "diagnose" })).toBeVisible();
  await page.keyboard.press("Escape");

  const exportRequest = page.waitForRequest((request) => request.method() === "GET" && new URL(request.url()).pathname === "/api/v1/audit-events/export");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出" }).click();
  await page.getByRole("menuitem", { name: "导出 CSV" }).click();
  const request = await exportRequest;
  const url = new URL(request.url());
  expect(url.searchParams.get("format")).toBe("csv");
  expect(url.searchParams.get("namespace")).toBe("production");
  expect(url.searchParams.get("result")).toBe("success");
  expect(url.searchParams.get("action")).toBe("scale");
  expect(url.searchParams.get("q")).toBe("web");
  expect((await download).suggestedFilename()).toBe("dosh-audit-e2e.csv");
});

test("Pod 日志通过流式接口加载", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/pods/default/web-abcdef-12345");
  await expect(page.getByRole("heading", { name: "web-abcdef-12345" })).toBeVisible();
  await expect(page.getByText("25m", { exact: true })).toBeVisible();
  await expect(page.getByText("32 MiB", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "日志" }).click();
  await expect(page.getByText("hello from dosh log stream", { exact: false })).toBeVisible();
  await expect(page.getByText("request served by web-abcdef-12345", { exact: false })).toBeVisible();
});

test("工作负载日志聚合多个 Pod 并标注来源", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web?tab=logs");
  await expect(page.getByText("多实例聚合", { exact: true })).toBeVisible();
  await expect(page.getByText("[web-abcdef-12345/web] aggregate log from web instance", { exact: false })).toBeVisible();
  await expect(page.getByText("[web-abcdef-67890/web] aggregate log from second instance", { exact: false })).toBeVisible();
  await expectNoPageOverflow(page, "workload aggregate logs");
});

test("资源详情展示直接关系与故障拓扑", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/resources/example.io/v1/widgets/sample-widget?namespace=default");
  await expect(page.getByRole("heading", { name: "故障拓扑与直接关系" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "上游依赖" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "下游对象" })).toBeVisible();
  await expect(page.getByText("worker-0001", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "web", exact: true }).click();
  await expect(page).toHaveURL(/\/network\/services\/default\/web/);
  await page.goto("/network/ingresses/default/web");
  await expect(page.getByRole("heading", { name: "流量拓扑与直接关系" })).toBeVisible();
  await expectNoPageOverflow(page, "resource relations");
});

test("资源关系支持摘要、方向和类型筛选", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/resources/example.io/v1/widgets/sample-widget?namespace=default");
  const summary = page.getByLabel("关系摘要");
  await expect(summary.getByText("异常关联")).toBeVisible();
  await expect(summary.getByText("1", { exact: true })).toBeVisible();
  await expect(page.getByText("显示 4 / 4 条直接关系")).toBeVisible();

  await page.getByRole("combobox", { name: "关系方向" }).click();
  await page.getByRole("option", { name: "下游对象" }).click();
  await expect(page.getByText("显示 2 / 4 条直接关系")).toBeVisible();
  await expect(page.getByText("web-broken", { exact: true })).toBeVisible();

  await page.getByRole("combobox", { name: "资源类型" }).click();
  await page.getByRole("option", { name: "Pod" }).click();
  await expect(page.getByText("显示 1 / 4 条直接关系")).toBeVisible();
  await expect(page.getByText("web", { exact: true })).toHaveCount(0);
  await expectNoPageOverflow(page, "resource relation filters");
});

test("Pod 与 Service 端口转发在桌面和移动端可用且无横向溢出", async ({ page }) => {
  await installApiMocks(page);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    const session = page.getByTestId("port-forward-session");
    await page.setViewportSize(viewport);
    await page.goto("/pods/default/web-abcdef-12345?tab=port-forward");
    await expect(page.getByRole("heading", { name: "新建临时隧道" })).toBeVisible();
    await expect(page.getByText("80", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "建立隧道" }).click();
    await expect(session).toContainText("请求端口 80");
    await expect(session).toContainText("web-abcdef-12345");
    await expectNoPageOverflow(page, `${viewport.width}px pod port-forward`);
    await page.screenshot({ path: `test-results/mobile-interactions/pod-port-forward-${viewport.width}.png`, fullPage: true });
    await session.getByRole("button", { name: "关闭", exact: true }).click();
    await expect(page.getByText("尚未创建端口转发。创建后会显示每个端口的临时访问地址、后端 Pod 和到期时间。")).toBeVisible();

    await page.goto("/network/services/default/web?tab=port-forward");
    await expect(page.getByRole("heading", { name: "新建临时隧道" })).toBeVisible();
    await page.getByRole("button", { name: "建立隧道" }).click();
    await expect(session).toContainText("Service web");
    await expect(session).toContainText("请求端口 80");
    await expectNoPageOverflow(page, `${viewport.width}px service port-forward`);
    await session.getByRole("button", { name: "关闭", exact: true }).click();
    await expect(page.getByText("尚未创建端口转发。创建后会显示每个端口的临时访问地址、后端 Pod 和到期时间。")).toBeVisible();
  }
});

test("Helm 升级预览与执行在桌面和移动端无横向溢出", async ({ page }) => {
  await installApiMocks(page);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/releases/default/web?namespace=default&tab=upgrade");
    await page.getByLabel("升级 Values（YAML）").fill("replicaCount: 3\n");
    await page.getByText("高级执行选项").click();
    await page.getByLabel("超时时间（秒）").fill("900");
    await expectNoPageOverflow(page, `${viewport.width}px helm upgrade options`);
    await page.getByRole("button", { name: "生成升级预览" }).click();
    await expect(page.getByRole("heading", { name: "升级后 Values Diff" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "升级后 Manifest Diff" })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px helm upgrade preview`);

    await page.getByRole("button", { name: "执行升级" }).click();
    const dialog = page.getByRole("dialog", { name: "执行 Helm 升级" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/输入 Release 名称/).fill("web");
    const upgradeRequest = page.waitForRequest((request) => request.url().endsWith("/api/v1/helm/releases/default/web/upgrade") && request.method() === "POST");
    await dialog.getByRole("button", { name: "确认升级" }).click();
    expect((await upgradeRequest).postDataJSON()).toMatchObject({
      values: "replicaCount: 3\n",
      confirmation: "web",
      currentRevision: 2,
      options: expect.objectContaining({ timeoutSeconds: 900, wait: true, atomic: true }),
    });
    await expect(page).toHaveURL(/\/helm\/operations\?q=web/);
    await expect(page.getByRole("heading", { name: "Helm 操作中心" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "web" }).first()).toBeVisible();
    await expect(page.getByRole("cell", { name: "升级" }).first()).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px helm upgrade result`);
  }
});

test("Helm Release 可直接更换 Chart 版本并在桌面和移动端无横向溢出", async ({ page }) => {
  await installApiMocks(page);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/releases/default/web?namespace=default");
    await page.getByRole("button", { name: "更换 Chart" }).first().click();

    const dialog = page.getByRole("dialog", { name: "更换 Helm Chart 版本" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("nginx · Bitnami · v18.2.0")).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px Helm chart switch dialog`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px Helm chart switch dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm chart switch dialog`);

    await dialog.getByRole("button", { name: "生成升级计划" }).click();
    await expect(dialog.getByText("目标 Chart：", { exact: true })).toBeVisible();
    await expect(dialog.getByText("nginx v18.2.0", { exact: true })).toBeVisible();
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px Helm chart switch plan`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm chart switch plan`);

    await dialog.getByLabel(/输入 Release 名称/).fill("web");
    const upgradeRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/helm/charts/upgrade" && request.method() === "POST");
    await dialog.getByRole("button", { name: "确认升级" }).click();
    expect((await upgradeRequest).postDataJSON()).toMatchObject({
      repositoryId: "repo-bitnami",
      chartName: "nginx",
      version: "18.2.0",
      mode: "upgrade",
      namespace: "default",
      releaseName: "web",
      planDigest: "sha256:reviewed-plan-e2e",
      confirmation: "web",
      options: expect.objectContaining({ timeoutSeconds: 600, wait: true, atomic: true }),
    });
    await expect(page).toHaveURL(/\/helm\/operations\?q=web/);
    await expect(page.getByRole("heading", { name: "Helm 操作中心" })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px Helm chart switch result`);
  }
});

test("StatefulSet 推荐模板可直接进入结构化表单", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/resources/apps/v1/statefulsets?namespace=default");
  await page.getByRole("button", { name: "创建 YAML" }).click();
  const dialog = page.getByRole("dialog", { name: "创建 StatefulSet" });
  await expect(dialog.locator(".cm-content")).toContainText("statefulset-example");
  await dialog.getByRole("tab", { name: "表单" }).click();
  await expect(dialog.getByLabel("名称")).toHaveValue("statefulset-example");
  await expect(dialog.getByText("资源字段")).toBeVisible();
  await expectNoPageOverflow(page, "statefulset starter template form");
});

test("全局搜索默认跨命名空间检索并记录最近资源偏好", async ({ page }) => {
  const preferenceRequests: PreferenceRequest[] = [];
  await installApiMocks(page, { preferenceRequests });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "集群总览" })).toBeVisible();
  await page.keyboard.press("Control+K");
  const dialog = page.getByRole("dialog", { name: "搜索集群资源" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox", { name: "搜索集群资源" }).fill("sample");
  await expect(dialog.getByText("sample-widget", { exact: true })).toBeVisible();
  await dialog.getByText("sample-widget", { exact: true }).click();
  await expect(page).toHaveURL(/\/resources\/example\.io\/v1\/widgets\/sample-widget/);
  await expect.poll(() => preferenceRequests.some((request) => request.body.recent?.some((item) => item.path.includes("/resources/example.io/v1/widgets/sample-widget"))), { timeout: 5_000 }).toBe(true);
  await expectNoPageOverflow(page, "global search and recent preferences");
});

test("Pod 日志中的 HTML 与 ANSI 控制字符仅作为纯文本渲染", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/pods/default/web-abcdef-12345?tab=logs");

  const output = page.locator("pre");
  await expect(output).toContainText('<img src=x onerror="window.__doshXss=true"> DOSH_E2E_HTML_MARKER');
  await expect(output).toContainText("ANSI_RED");
  await expect(output).toContainText("ANSI_LINK");
  await expect(output.locator("img")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "ANSI_LINK" })).toHaveCount(0);
  expect(await page.evaluate(() => (window as Window & { __doshXss?: boolean }).__doshXss)).toBeUndefined();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await expect(output).not.toContainText("\u001b");
});

test("事件消息中的 HTML 不会创建可执行 DOM 节点", async ({ page }) => {
  await installApiMocks(page);
  await page.route("**/api/v1/events**", (route) => json(route, list([{
    uid: "event-xss",
    namespace: "default",
    type: "Warning",
    reason: "InjectedMessage",
    message: '<img src=x onerror="window.__doshEventXss=true"> DOSH_EVENT_MARKER',
    objectKind: "Pod",
    objectName: "web-abcdef-12345",
    count: 1,
    firstSeen: "2026-11-02T00:00:00Z",
    lastSeen: "2026-11-02T00:00:00Z",
  }])));

  await page.goto("/events");
  await expect(page.getByText("DOSH_EVENT_MARKER", { exact: false })).toBeVisible();
  await expect(page.locator("img")).toHaveCount(0);
  expect(await page.evaluate(() => (window as Window & { __doshEventXss?: boolean }).__doshEventXss)).toBeUndefined();
});

test("集群事件长消息限制为两行并可查看全文", async ({ page }) => {
  const message = `Long event message ${"with detailed context ".repeat(40)}`;
  await installApiMocks(page);
  await page.route("**/api/v1/events**", (route) => json(route, list([{
    uid: "event-long-message",
    namespace: "default",
    type: "Warning",
    reason: "LongMessage",
    message,
    objectKind: "Pod",
    objectName: "web-abcdef-12345",
    count: 1,
    firstSeen: "2026-11-02T00:00:00Z",
    lastSeen: "2026-11-02T00:00:00Z",
  }])));

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/events");
    const trigger = page.getByRole("button", { name: message });
    await expect(trigger).toBeVisible();
    expect(await trigger.locator("span").evaluate((element) => getComputedStyle(element).webkitLineClamp)).toBe("2");
    expect(await trigger.locator("xpath=ancestor::td").evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThanOrEqual(420);
    expect(await trigger.locator("xpath=ancestor::tr").evaluate((element) => element.getBoundingClientRect().height)).toBeLessThan(72);
  }

  const trigger = page.getByRole("button", { name: message });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "事件消息" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(message, { exact: true })).toBeVisible();
});

test("集群事件对象可跳转到资源详情并显示完整总数", async ({ page }) => {
  await installApiMocks(page);
  const events = [
    {
      uid: "event-deployment-link",
      namespace: "default",
      type: "Normal",
      reason: "ScalingReplicaSet",
      message: "Scaled deployment",
      objectKind: "Deployment",
      objectName: "web",
      count: 1,
      firstSeen: "2026-11-02T00:00:00Z",
      lastSeen: "2026-11-02T00:01:00Z",
    },
    ...Array.from({ length: 11 }, (_, index) => ({
      uid: `event-pod-link-${index}`,
      namespace: "default",
      type: "Normal",
      reason: "Started",
      message: `Started pod ${index}`,
      objectKind: "Pod",
      objectName: `web-event-${index}`,
      count: 1,
      firstSeen: "2026-11-02T00:00:00Z",
      lastSeen: `2026-11-02T00:${10 + index}:00Z`,
    })),
  ];
  await page.route("**/api/v1/events**", (route) => json(route, list(events)));
  await page.goto("/events");

  await expect(page.getByText("共 12 条事件")).toBeVisible();
  const deployment = page.getByRole("link", { name: "Deployment/web", exact: true });
  await expect(deployment).toHaveAttribute("href", "/workloads/deployment/default/web");
  await expect(page.getByRole("link", { name: "Pod/web-event-10", exact: true })).toBeVisible();
  await deployment.click();
  await expect(page).toHaveURL(/\/workloads\/deployment\/default\/web$/);
  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
});

test("Pod 日志可切换时间戳参数", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/pods/default/web-abcdef-12345?tab=logs");
  await expect(page.getByText("hello from dosh log stream", { exact: false })).toBeVisible();

  const request = page.waitForRequest((candidate) => {
    const url = new URL(candidate.url());
    return url.pathname === "/api/v1/pods/default/web-abcdef-12345/logs" && url.searchParams.get("timestamps") === "true";
  });
  await page.getByRole("button", { name: "显示时间戳" }).click();
  await request;
  await expect(page.getByRole("button", { name: "隐藏时间戳" })).toHaveAttribute("aria-pressed", "true");
});

test("Pod 详情标签可深链并在刷新后保持", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/pods/default/web-abcdef-12345?tab=logs");

  await expect(page.getByRole("tab", { name: "日志" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("hello from dosh log stream", { exact: false })).toBeVisible();

  await page.getByRole("tab", { name: /容器/ }).click();
  await expect(page).toHaveURL(/\?tab=containers$/);
  await page.reload();
  await expect(page.getByRole("tab", { name: /容器/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("nginx:alpine", { exact: true })).toBeVisible();
});

test("详情页多标签可深链并加载事件与 YAML", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/workloads/deployment/default/web");

  await expect(page.getByRole("tab", { name: "概览", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "容器", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: /实例/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: "事件", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "日志", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "YAML", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "事件", exact: true }).click();
  await expect(page).toHaveURL(/\?tab=events$/);
  await expect(page.getByText("该资源暂无事件")).toBeVisible();

  const yamlRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/v1/yaml");
  await page.getByRole("tab", { name: "YAML", exact: true }).click();
  await yamlRequest;
  await expect(page).toHaveURL(/\?tab=yaml$/);
  await expect(page.getByText("apiVersion: v1", { exact: false })).toBeVisible();
});

test("未认证访问受保护页面跳转登录", async ({ page }) => {
  await installApiMocks(page, { authenticated: false });
  await page.goto("/nodes");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
});

test("受保护 API 会话过期后跳转登录", async ({ page }) => {
  await installApiMocks(page, { expireSessionOnNodes: true });
  await page.goto("/nodes");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
});

test("资源浏览器支持多版本、Schema 表单、Diff 与高风险确认", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  await page.goto("/resources?q=widget");
  await expect(page.getByRole("heading", { name: "资源浏览器" })).toBeVisible();
  const widgetRow = page.getByRole("row").filter({ has: page.getByRole("link", { name: "Widget", exact: true }) });
  await expect(widgetRow).toContainText("首选");
  await widgetRow.getByRole("link", { name: "Widget", exact: true }).click();
  await expect(page).toHaveURL(/\/resources\/example\.io\/v1\/widgets/);
  await page.getByLabel("API 版本").click();
  await page.getByRole("option", { name: /v1beta1/ }).click();
  await expect(page).toHaveURL(/\/resources\/example\.io\/v1beta1\/widgets/);
  await page.getByRole("link", { name: "sample-widget" }).click();
  await expect(page.getByRole("heading", { name: "sample-widget", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "编辑资源" }).click();
  const editDialog = page.getByRole("dialog");
  await expect(editDialog).toContainText("Schema 表单 / YAML 双模式");
  await editDialog.getByRole("tab", { name: "表单" }).click();
  await expect(editDialog.getByRole("heading", { name: "基本信息" })).toBeVisible();
  await editDialog.getByLabel("尺寸").selectOption("large");
  await editDialog.getByRole("tab", { name: /变更预览/ }).click();
  const diff = editDialog.getByLabel("YAML 变更预览");
  await expect(diff.getByText("size: large", { exact: true })).toBeVisible();
  await expect(diff.getByText("size: small", { exact: true })).toBeVisible();
  await editDialog.getByRole("button", { name: "取消" }).click();

  await page.goto("/resources/example.io/v1/clusterwidgets");
  await expect(page.getByRole("heading", { name: "ClusterWidget", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "创建 YAML" }).click();
  const riskyDialog = page.getByRole("dialog");
  await expect(riskyDialog).toContainText("高风险资源");
  await riskyDialog.getByRole("tab", { name: "表单" }).click();
  await riskyDialog.getByLabel(/^名称/).fill("demo-cluster-widget");
  await riskyDialog.getByLabel(/^尺寸/).selectOption("large");
  const createButton = riskyDialog.getByRole("button", { name: "创建", exact: true });
  await expect(createButton).toBeDisabled();
  await riskyDialog.getByLabel("输入资源名称确认高风险写入").fill("demo-cluster-widget");
  await expect(createButton).toBeEnabled();
});

test("移动端可通过导航抽屉访问节点", async ({ page }) => {
  await installApiMocks(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "打开导航" }).click();
  await page.getByRole("link", { name: "节点管理" }).click();

  await expect(page).toHaveURL(/\/nodes$/);
  await expect(page.getByRole("heading", { name: "节点管理" })).toBeVisible();
  await expect(page.getByRole("link", { name: "worker-0001" })).toBeVisible();

  const tableRegion = page.getByRole("region", { name: "可滚动表格" });
  await expect(tableRegion).toBeVisible();
  await expect(page.getByText("左右滑动查看完整列")).toBeVisible();
  expect(await tableRegion.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  expect(await page.getByRole("columnheader", { name: /节点名称/ }).evaluate((element) => getComputedStyle(element).whiteSpace)).toBe("nowrap");
  expect(await page.getByRole("row").nth(1).evaluate((element) => element.getBoundingClientRect().height)).toBeLessThan(64);
});

test("移动端其他功能默认折叠且可从抽屉进入权限与检查", async ({ page }) => {
  test.setTimeout(60_000);
  await installApiMocks(page);

  for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByRole("button", { name: "打开导航" }).click();
    const drawer = page.locator("aside");
    const other = drawer.getByRole("button", { name: "其他功能", exact: true });
    await expect(other).toHaveAttribute("aria-expanded", "false");
    await expect(drawer.getByRole("link", { name: "应用工作台", exact: true })).toHaveCount(0);
    await expect(drawer.getByRole("link", { name: "集群配置", exact: true })).toHaveCount(0);
    await expect(drawer.getByRole("link", { name: "治理与策略", exact: true })).toHaveCount(0);
    await expectNoPageOverflow(page, `${viewport.width}px collapsed other navigation`);

    await other.click();
    await expect(other).toHaveAttribute("aria-expanded", "true");
    await expect(drawer.getByRole("link", { name: "应用工作台", exact: true })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "集群配置", exact: true })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "治理与策略", exact: true })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "权限与检查", exact: true })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "镜像仓库", exact: true })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "审计日志", exact: true })).toBeVisible();
    await expectElementInsideViewport(page, drawer, `${viewport.width}px expanded other navigation`);
    await expectElementInsideViewport(page, drawer.getByRole("link", { name: "权限与检查", exact: true }), `${viewport.width}px other navigation access link`);
    await expectNoPageOverflow(page, `${viewport.width}px expanded other navigation`);
    await page.screenshot({ path: `test-results/mobile-interactions/other-navigation-${viewport.width}.png`, fullPage: false });
    await drawer.getByRole("link", { name: "权限与检查", exact: true }).click();
    await expect(page).toHaveURL(/\/access$/);
    await expect(page.getByRole("heading", { name: "权限与检查", exact: true })).toBeVisible();
  }
});

test("移动端超长固定列不会遮挡其他列", async ({ page }) => {
  const longName = `web-${"a".repeat(96)}`;
  await installApiMocks(page, { podName: longName });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/pods");

  const region = page.getByRole("region", { name: "可滚动表格" });
  const firstRow = page.getByRole("row").nth(1);
  const firstCell = firstRow.getByRole("cell").first();
  const lastCell = firstRow.getByRole("cell").last();

  const firstCellWidth = await firstCell.evaluate((element) => element.getBoundingClientRect().width);
  expect(firstCellWidth).toBeLessThanOrEqual(150);
  const truncation = await firstCell.evaluate((element) => {
    const content = element.firstElementChild as HTMLElement;
    const style = getComputedStyle(content);
    return { overflow: style.overflow, textOverflow: style.textOverflow, scrollWidth: content.scrollWidth, clientWidth: content.clientWidth };
  });
  expect(truncation.overflow).toBe("hidden");
  expect(truncation.textOverflow).toBe("ellipsis");
  expect(truncation.scrollWidth).toBeGreaterThan(truncation.clientWidth);

  await region.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
  const uncoveredWidth = await lastCell.evaluate((element, stickyWidth) => {
    const scrollRegion = element.closest("[role=region]")!;
    const cellRect = element.getBoundingClientRect();
    const regionRect = scrollRegion.getBoundingClientRect();
    return Math.min(cellRect.right, regionRect.right) - Math.max(cellRect.left, regionRect.left + stickyWidth);
  }, firstCellWidth);

  expect(uncoveredWidth).toBeGreaterThan(20);
  expect(await firstRow.evaluate((element) => element.getBoundingClientRect().height)).toBeLessThan(64);

  const actions = firstRow.getByRole("button", { name: /操作 Pod/ });
  await actions.click();
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "查看 YAML" })).toBeVisible();
  await expectNoPageOverflow(page, "mobile row actions menu");
  await page.keyboard.press("Escape");
});

test("响应式筛选栏在平板自动换行且移动端控件占满内容宽度", async ({ page }) => {
  await installApiMocks(page);

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/resources");
  const tabletSearch = page.getByPlaceholder("搜索 Kind、资源名或 API Group");
  const tabletFavorite = page.getByRole("button", { name: "只看收藏", exact: true });
  await expect(tabletSearch).toBeVisible();
  await expect(tabletFavorite).toBeVisible();
  expect((await tabletSearch.boundingBox())!.width).toBeGreaterThanOrEqual(270);
  expect((await tabletFavorite.boundingBox())!.height).toBeLessThanOrEqual(40);
  await expect(page.getByText("左右滑动查看完整列")).toBeVisible();
  await expectNoPageOverflow(page, "768px resource filters");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/resources");
  const contentWidth = await page.locator("main > div").evaluate((element) => element.getBoundingClientRect().width);
  for (const locator of [
    page.getByPlaceholder("搜索 Kind、资源名或 API Group"),
    page.getByRole("combobox", { name: "命名空间筛选" }),
    page.getByRole("button", { name: "只看收藏", exact: true }),
  ]) {
    await expect(locator).toBeVisible();
    expect((await locator.boundingBox())!.width).toBeGreaterThanOrEqual(contentWidth - 1);
  }
  await expectNoPageOverflow(page, "390px resource filters");
});

test("移动端亮暗主题关键页面布局稳定", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((value) => localStorage.setItem("dosh-theme", value), theme);
    for (const route of [
      { path: "/", name: "overview" },
      { path: "/workloads/deployment/default/web", name: "workload-detail" },
      { path: "/resources", name: "resources" },
      { path: "/storage", name: "storage" },
      { path: "/access", name: "access-review" },
      { path: "/helm/charts", name: "helm-charts" },
    ]) {
      await page.goto(route.path);
      await page.locator("main h1").waitFor({ state: "visible" });
      await expectThemeApplied(page, theme);
      await expectNoPageOverflow(page, `390px ${theme} ${route.name}`);
      await page.screenshot({ path: `test-results/mobile-theme-${theme}/${route.name}.png`, fullPage: true });
    }
  }
});

const layoutAuditRoutes = [
    { path: "/", name: "overview" },
    { path: "/applications?namespace=default", name: "application-workspace" },
    { path: "/cluster/config", name: "cluster-config" },
    { path: "/yaml/create", name: "yaml-create" },
    { path: "/nodes", name: "nodes" },
    { path: "/nodes/worker-0001", name: "node-detail" },
    { path: "/nodes/worker-0001?tab=labels", name: "node-labels" },
    { path: "/nodes/worker-0001?tab=taints", name: "node-taints" },
    { path: "/workloads", name: "workloads" },
    { path: "/workloads/deployment/default/web", name: "workload-detail" },
    { path: "/workloads/deployment/default/web?tab=services", name: "workload-services" },
    { path: "/workloads/deployment/default/web?tab=config", name: "workload-config" },
    { path: "/workloads/deployment/default/web?tab=logs", name: "workload-logs" },
    { path: "/workloads/deployment/default/web?tab=history", name: "workload-history" },
    { path: "/workloads/deployment/default/web?tab=yaml", name: "workload-yaml" },
    { path: "/pods", name: "pods" },
    { path: "/pods/default/web-abcdef-12345", name: "pod-detail" },
    { path: "/pods/default/web-abcdef-12345?tab=logs", name: "pod-logs" },
    { path: "/pods/default/web-abcdef-12345?tab=terminal", name: "pod-terminal" },
    { path: "/pods/default/web-abcdef-12345?tab=yaml", name: "pod-yaml" },
    { path: "/network", name: "network" },
    { path: "/network?tab=ingresses", name: "network-ingresses" },
    { path: "/network?namespace=default&tab=gateway", name: "network-gateway" },
    { path: "/network?namespace=default&tab=policies", name: "network-policies" },
    { path: "/network?namespace=default&tab=connectivity", name: "network-connectivity" },
    { path: "/network/services/default/web", name: "service-detail" },
    { path: "/network/ingresses/default/web", name: "ingress-detail" },
    { path: "/configuration", name: "configuration" },
    { path: "/configuration?tab=secrets", name: "configuration-secrets" },
    { path: "/configuration?tab=certificate", name: "configuration-certificate" },
    { path: "/storage", name: "storage" },
    { path: "/storage?tab=volumes", name: "storage-volumes" },
    { path: "/storage?tab=claims", name: "storage-claims" },
    { path: "/storage/classes/data-standard", name: "storage-class-detail" },
    { path: "/storage/classes/data-standard?tab=events", name: "storage-class-events" },
    { path: "/storage/volumes/pv-data", name: "pv-detail" },
    { path: "/storage/volumes/pv-data?tab=yaml", name: "pv-yaml" },
    { path: "/storage/claims/production/data-claim", name: "pvc-detail" },
    { path: "/storage/claims/production/data-claim?tab=events", name: "pvc-events" },
    { path: "/namespaces", name: "namespaces" },
    { path: "/namespaces/default", name: "namespace-detail" },
    { path: "/namespaces/default?tab=quotas", name: "namespace-quotas" },
    { path: "/namespaces/default?tab=limits", name: "namespace-limits" },
    { path: "/namespaces/default?tab=events", name: "namespace-events" },
    { path: "/namespaces/default?tab=yaml", name: "namespace-yaml" },
    { path: "/events", name: "events" },
    { path: "/audit", name: "audit" },
    { path: "/resources", name: "resources" },
    { path: "/resources/example.io/v1/widgets", name: "resource-list" },
    { path: "/resources/example.io/v1/widgets/sample-widget?namespace=default", name: "resource-detail" },
    { path: "/governance", name: "governance" },
    { path: "/governance?namespace=default", name: "governance-namespace" },
    { path: "/resilience?namespace=default", name: "resilience" },
    { path: "/access", name: "access-review" },
    { path: "/registries", name: "container-registries" },
    { path: "/helm/releases?namespace=default", name: "helm-releases" },
    { path: "/helm/releases/default/web?namespace=default", name: "helm-release-detail" },
    { path: "/helm/releases/default/web?namespace=default&tab=values", name: "helm-release-values" },
    { path: "/helm/releases/default/web?namespace=default&tab=manifest", name: "helm-release-manifest" },
    { path: "/helm/releases/default/web?namespace=default&tab=history", name: "helm-release-history" },
    { path: "/helm/releases/default/web?namespace=default&tab=diff", name: "helm-release-diff" },
    { path: "/helm/charts", name: "helm-charts" },
    { path: "/helm/charts/repo-bitnami/nginx", name: "helm-chart-detail" },
    { path: "/helm/operations", name: "helm-operations" },
    { path: "/helm/repositories", name: "helm-repositories" },
];

const layoutAuditChunkSize = 24;
const layoutAuditChunks = Array.from(
  { length: Math.ceil(layoutAuditRoutes.length / layoutAuditChunkSize) },
  (_, index) => layoutAuditRoutes.slice(index * layoutAuditChunkSize, (index + 1) * layoutAuditChunkSize),
);

test("移动端逐页布局无页面级横向溢出", async ({ page, context }) => {
  test.setTimeout(600_000);
  let currentPage = page;
  await installApiMocks(currentPage);
  await currentPage.setViewportSize({ width: 390, height: 844 });

  for (const [index, routes] of layoutAuditChunks.entries()) {
    if (index > 0) {
      await currentPage.close();
      currentPage = await context.newPage();
      await installApiMocks(currentPage);
      await currentPage.setViewportSize({ width: 390, height: 844 });
    }

    for (const route of routes) {
      await currentPage.goto(route.path);
      await currentPage.locator("main h1").waitFor({ state: "visible" });
      await currentPage.waitForTimeout(250);
      await expectNoPageOverflow(currentPage, route.name);
      await currentPage.screenshot({ path: `test-results/mobile-audit/${route.name}.png`, fullPage: true });
    }
  }
});

test("桌面与平板逐页布局稳定且无控制台异常", async ({ page, context }) => {
  test.setTimeout(900_000);
  let currentPage = page;
  let firstPage = true;
  const runtimeErrors: string[] = [];
  const watchRuntimeErrors = (target: Page) => {
    target.on("pageerror", (error) => runtimeErrors.push(`pageerror: ${error.message}`));
    target.on("console", (message) => {
      if (message.type() === "error") runtimeErrors.push(`console: ${message.text()}`);
    });
  };
  watchRuntimeErrors(currentPage);
  await installApiMocks(currentPage);

  for (const viewport of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }]) {
    const layoutName = viewport.width === 1440 ? "desktop-audit" : "tablet-audit";

    for (const routes of layoutAuditChunks) {
      if (!firstPage) {
        await currentPage.close();
        currentPage = await context.newPage();
        watchRuntimeErrors(currentPage);
        await installApiMocks(currentPage);
      }
      firstPage = false;
      await currentPage.setViewportSize(viewport);

      for (const route of routes) {
        await currentPage.goto(route.path);
        await currentPage.locator("main h1").waitFor({ state: "visible" });
        await waitForVisualStability(currentPage);
        await expectNoPageOverflow(currentPage, `${viewport.width}px ${route.name}`);

        const main = currentPage.locator("main").first();
        const heading = currentPage.locator("main h1").first();
        await expect(main).toBeVisible();
        await expect(heading).toBeVisible();
        const mainBox = await main.boundingBox();
        const headingBox = await heading.boundingBox();
        expect(mainBox, `${viewport.width}px ${route.name} main must have a layout box`).not.toBeNull();
        expect(headingBox, `${viewport.width}px ${route.name} heading must have a layout box`).not.toBeNull();
        const bounds = {
          mainLeft: mainBox!.x,
          mainRight: mainBox!.x + mainBox!.width,
          headingLeft: headingBox!.x,
          headingRight: headingBox!.x + headingBox!.width,
        };
        expect(bounds.mainLeft, `${viewport.width}px ${route.name} main starts inside viewport`).toBeGreaterThanOrEqual(-1);
        expect(bounds.mainRight, `${viewport.width}px ${route.name} main ends inside viewport`).toBeLessThanOrEqual(viewport.width + 1);
        expect(bounds.headingLeft, `${viewport.width}px ${route.name} heading starts inside main`).toBeGreaterThanOrEqual(bounds.mainLeft - 1);
        expect(bounds.headingRight, `${viewport.width}px ${route.name} heading ends inside main`).toBeLessThanOrEqual(bounds.mainRight + 1);
        await currentPage.screenshot({ path: `test-results/${layoutName}/${route.name}.png`, fullPage: true });
      }
    }
  }

  expect(runtimeErrors, `Unexpected browser runtime errors:\n${runtimeErrors.join("\n")}`).toEqual([]);
});

test("移动端登录、抽屉导航和全局搜索可用", async ({ page }) => {
  test.setTimeout(90_000);
  await installApiMocks(page, { authenticated: false });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
  await expectNoPageOverflow(page, "login");
  await page.screenshot({ path: "test-results/mobile-interactions/login.png", fullPage: true });

  await page.getByLabel("用户名").fill("admin");
  await page.getByLabel("密码").fill("e2e-password");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page.getByRole("heading", { name: "集群总览" })).toBeVisible();

  const menuButton = page.getByRole("button", { name: "打开导航" });
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  const drawer = page.locator("aside");
  await expect(drawer.getByRole("link", { name: "节点管理" })).toBeVisible();
  await expectElementInsideViewport(page, drawer, "mobile navigation drawer");
  await page.screenshot({ path: "test-results/mobile-interactions/navigation.png", fullPage: true });

  await drawer.getByRole("link", { name: "节点管理" }).click();
  await expect(page).toHaveURL(/\/nodes$/);
  await expect(page.getByRole("heading", { name: "节点管理" })).toBeVisible();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await page.waitForTimeout(300);
  const closedDrawer = await drawer.boundingBox();
  expect(closedDrawer).not.toBeNull();
  expect(closedDrawer!.x + closedDrawer!.width).toBeLessThanOrEqual(1);
  await expect(drawer.locator("a", { hasText: "节点管理" })).toBeHidden();

  await page.getByRole("button", { name: "搜索" }).click();
  const searchDialog = page.getByRole("dialog", { name: "搜索集群资源" });
  await expect(searchDialog).toBeVisible();
  await searchDialog.getByPlaceholder("输入资源名称…").fill("web");
  await expect(searchDialog.getByRole("button", { name: /web-abcdef-12345/ })).toBeVisible();
  await expectElementInsideViewport(page, searchDialog, "global search dialog");
  await expectNoPageOverflow(page, "global search dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/global-search.png", fullPage: true });
  await page.keyboard.press("Escape");
  await expect(searchDialog).toBeHidden();
  await page.keyboard.press("Control+K");
  await expect(searchDialog).toBeVisible();
  await expect(searchDialog.getByPlaceholder("输入资源名称…")).toHaveValue("");
  await page.keyboard.press("Escape");
});

test("320px 窄屏关键页面无横向溢出", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const route of [
    { path: "/", name: "overview" },
    { path: "/applications?namespace=default", name: "application-workspace" },
    { path: "/nodes", name: "nodes" },
    { path: "/nodes/worker-0001?tab=labels", name: "node-labels" },
    { path: "/nodes/worker-0001?tab=taints", name: "node-taints" },
    { path: "/workloads/deployment/default/web", name: "workload-detail" },
    { path: "/workloads/deployment/default/web?tab=services", name: "workload-services" },
    { path: "/workloads/deployment/default/web?tab=config", name: "workload-config" },
    { path: "/workloads/deployment/default/web?tab=history", name: "workload-history" },
    { path: "/pods/default/web-abcdef-12345?tab=logs", name: "pod-logs" },
    { path: "/pods/default/web-abcdef-12345?tab=terminal", name: "pod-terminal" },
    { path: "/configuration?tab=certificate", name: "certificate" },
    { path: "/events", name: "events" },
    { path: "/audit", name: "audit" },
    { path: "/governance", name: "governance" },
    { path: "/governance?namespace=default", name: "governance-namespace" },
    { path: "/resilience?namespace=default", name: "resilience" },
    { path: "/access", name: "access-review" },
    { path: "/registries", name: "container-registries" },
    { path: "/helm/releases?namespace=default", name: "helm-releases" },
    { path: "/helm/releases/default/web?namespace=default", name: "helm-release-detail" },
    { path: "/helm/releases/default/web?namespace=default&tab=history", name: "helm-release-history" },
    { path: "/helm/releases/default/web?namespace=default&tab=diff", name: "helm-release-diff" },
    { path: "/helm/charts", name: "helm-charts" },
    { path: "/helm/charts/repo-bitnami/nginx", name: "helm-chart-detail" },
    { path: "/helm/operations", name: "helm-operations" },
    { path: "/helm/repositories", name: "helm-repositories" },
  ]) {
    await page.goto(route.path);
    await page.locator("main h1").waitFor({ state: "visible" });
    await expectNoPageOverflow(page, `320px ${route.name}`);
    await page.screenshot({ path: `test-results/mobile-320/${route.name}.png`, fullPage: true });
  }
});

test("Helm Chart 安装计划与仓库弹窗在移动端无溢出", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);

  for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/helm/charts/repo-bitnami/nginx");
    await page.getByRole("button", { name: "安装 / 升级" }).click();
    const dialog = page.getByRole("dialog", { name: "安装 nginx" });
    await expect(dialog).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px Helm install dialog`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px Helm install dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm install dialog`);

    await dialog.getByRole("combobox", { name: "Chart 安装命名空间" }).click();
    await page.getByRole("option", { name: "default", exact: true }).click();
    await dialog.getByLabel("Release 名称").fill("nginx");
    await dialog.getByRole("button", { name: "生成安装计划" }).click();
    await expect(dialog.getByText("渲染资源预检")).toBeVisible();
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px Helm install plan`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm install plan`);
    await page.screenshot({ path: `test-results/mobile-interactions/helm-chart-plan-${viewport.width}.png`, fullPage: true });
    await dialog.getByRole("button", { name: "修改配置" }).click();
    await page.keyboard.press("Escape");

    await page.goto("/helm/repositories");
    await page.getByRole("button", { name: "编辑" }).click();
    const repositoryDialog = page.getByRole("dialog", { name: "编辑 Chart 仓库" });
    await expect(repositoryDialog).toBeVisible();
    await expectElementInsideViewport(page, repositoryDialog, `${viewport.width}px Helm repository dialog`);
    await expectNoHorizontalOverflowInside(repositoryDialog, `${viewport.width}px Helm repository dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm repository dialog`);
    await repositoryDialog.getByLabel("替换已保存认证或 CA").check();
    await expect(repositoryDialog.getByLabel("自定义 CA（PEM，可选）")).toBeVisible();
    await expectNoHorizontalOverflowInside(repositoryDialog, `${viewport.width}px Helm repository replacement form`);
    await page.screenshot({ path: `test-results/mobile-interactions/helm-repository-dialog-${viewport.width}.png`, fullPage: true });
    await repositoryDialog.getByRole("button", { name: "取消" }).click();

    await page.getByRole("button", { name: "添加仓库" }).click();
    const ociDialog = page.getByRole("dialog", { name: "添加 Chart 仓库" });
    await expect(ociDialog).toBeVisible();
    await ociDialog.getByRole("combobox", { name: "仓库类型" }).click();
    await page.getByRole("option", { name: "OCI Chart", exact: true }).click();
    await ociDialog.getByLabel("OCI Chart 地址").fill("oci://registry.example.com/team/charts/nginx");
    await expectNoHorizontalOverflowInside(ociDialog, `${viewport.width}px OCI repository dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px OCI repository dialog`);
    await page.screenshot({ path: `test-results/mobile-interactions/helm-oci-repository-dialog-${viewport.width}.png`, fullPage: true });
    await ociDialog.getByRole("button", { name: "取消" }).click();
  }
});

test("治理页移动端卡片不超出主内容区域", async ({ page }) => {
  test.setTimeout(90_000);
  await installApiMocks(page);

  for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/governance");
    await page.locator("main h1").waitFor({ state: "visible" });
    await page.waitForTimeout(250);

    const layout = await page.evaluate(() => {
      const main = document.querySelector("main")!;
      const mainRect = main.getBoundingClientRect();
      const mainStyle = getComputedStyle(main);
      const contentLeft = mainRect.left + Number.parseFloat(mainStyle.paddingLeft);
      const contentRight = mainRect.right - Number.parseFloat(mainStyle.paddingRight);
      const cards = Array.from(document.querySelectorAll<HTMLAnchorElement>('section[aria-labelledby^="governance-"] a[href^="/resources/"]'));
      const outside = cards.filter((card) => {
        const rect = card.getBoundingClientRect();
        return rect.left < contentLeft - 1 || rect.right > contentRight + 1;
      }).map((card) => ({ text: card.textContent?.trim().slice(0, 80), rect: card.getBoundingClientRect().toJSON(), contentLeft, contentRight }));
      const clipped = cards.flatMap((card) => {
        const cardRect = card.getBoundingClientRect();
        return Array.from(card.querySelectorAll<HTMLElement>("*")).filter((child) => {
          const rect = child.getBoundingClientRect();
          return rect.width > 0 && (rect.left < cardRect.left - 1 || rect.right > cardRect.right + 1);
        }).map((child) => ({ card: card.textContent?.trim().slice(0, 80), tag: child.tagName, className: child.className, text: child.textContent?.trim().slice(0, 80) }));
      });
      return { cardCount: cards.length, outside, clipped };
    });

    expect(layout.cardCount, `${viewport.width}px governance cards`).toBeGreaterThan(0);
    expect(layout.outside, `${viewport.width}px governance cards outside main content`).toEqual([]);
    expect(layout.clipped, `${viewport.width}px governance card descendants clipped`).toEqual([]);
    await page.screenshot({ path: `test-results/mobile-governance/${viewport.width}.png`, fullPage: true });
  }
});

test("320px 登录页无横向溢出", async ({ page }) => {
  test.setTimeout(30_000);
  await installApiMocks(page, { authenticated: false });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
  await expectNoPageOverflow(page, "320px login");
  await page.screenshot({ path: "test-results/mobile-320/login.png", fullPage: true });
});

test("320px 大字体缩放时页面不产生横向溢出", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.addInitScript(() => {
    document.documentElement.style.fontSize = "20px";
  });

  for (const route of [
    { path: "/", name: "overview" },
    { path: "/nodes", name: "nodes" },
    { path: "/workloads/deployment/default/web", name: "workload-detail" },
    { path: "/workloads/deployment/default/web?tab=services", name: "workload-services" },
    { path: "/workloads/deployment/default/web?tab=config", name: "workload-config" },
    { path: "/pods/default/web-abcdef-12345?tab=logs", name: "pod-logs" },
    { path: "/configuration?tab=secrets", name: "secrets" },
    { path: "/events", name: "events" },
    { path: "/resources", name: "resources" },
    { path: "/resources/example.io/v1/widgets", name: "resource-list" },
    { path: "/resources/example.io/v1/widgets/sample-widget?namespace=default", name: "resource-detail" },
    { path: "/governance", name: "governance" },
    { path: "/resilience?namespace=default", name: "resilience" },
  ]) {
    await page.goto(route.path);
    await page.locator("main h1").waitFor({ state: "visible" });
    await expectNoPageOverflow(page, `320px large font ${route.name}`);
    await page.screenshot({ path: `test-results/mobile-320-large-font/${route.name}.png`, fullPage: true });
  }
});

test.describe("Android Chrome 视口", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Android Chrome viewport checks run in Chromium only");
  const { defaultBrowserType: _defaultBrowserType, ...pixel7 } = devices["Pixel 7"];
  test.use({
    ...pixel7,
    viewport: { width: 360, height: 800 },
  });

  test("整页宽度不超过手机视口，滚动只发生在资源表格内部", async ({ page }) => {
    test.setTimeout(120_000);
    await installApiMocks(page);

    for (const route of [
      { path: "/", name: "overview" },
      { path: "/nodes", name: "nodes" },
      { path: "/nodes/worker-0001?tab=labels", name: "node-labels" },
      { path: "/workloads/deployment/default/web", name: "workload-detail" },
      { path: "/workloads/deployment/default/web?tab=services", name: "workload-services" },
      { path: "/workloads/deployment/default/web?tab=config", name: "workload-config" },
      { path: "/configuration?tab=secrets", name: "secrets" },
      { path: "/events", name: "events" },
      { path: "/audit", name: "audit" },
      { path: "/resources", name: "resources" },
      { path: "/resources/example.io/v1/widgets", name: "resource-list" },
      { path: "/resources/example.io/v1/widgets/sample-widget?namespace=default", name: "resource-detail" },
      { path: "/governance", name: "governance" },
      { path: "/resilience?namespace=default", name: "resilience" },
    ]) {
      await page.goto(route.path);
      await page.locator("main h1").waitFor({ state: "visible" });
      await expectNoPageOverflow(page, `Android 360px ${route.name}`);
      await page.screenshot({ path: `test-results/mobile-android/${route.name}.png`, fullPage: true });
    }

    await page.goto("/nodes");
    await page.locator("main h1").waitFor({ state: "visible" });
    const layout = await page.evaluate(() => {
      const header = document.querySelector("header")!.getBoundingClientRect();
      const main = document.querySelector("main")!.getBoundingClientRect();
      const bodyStyle = getComputedStyle(document.body);
      return {
        viewportWidth: window.visualViewport?.width ?? window.innerWidth,
        headerRight: header.right,
        mainRight: main.right,
        textSizeAdjust: bodyStyle.getPropertyValue("text-size-adjust") || bodyStyle.getPropertyValue("-webkit-text-size-adjust"),
        bodyOverflowX: bodyStyle.overflowX,
      };
    });
    expect(layout.headerRight).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.mainRight).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.textSizeAdjust).toBe("100%");
    expect(layout.bodyOverflowX).toBe("clip");
  });

  test("平板横屏使用移动抽屉，顶部栏和污点摘要不溢出", async ({ page }) => {
    test.setTimeout(120_000);
    await installApiMocks(page);
    await page.setViewportSize({ width: 782, height: 361 });

    for (const path of ["/nodes/worker-0001", "/nodes/worker-0001?tab=labels", "/nodes/worker-0001?tab=taints"]) {
      await page.goto(path);
      await page.locator("main h1").waitFor({ state: "visible" });
      await expectNoPageOverflow(page, `Android landscape ${path}`);
    }

    await page.goto("/nodes/worker-0001");
    await page.locator("main h1").waitFor({ state: "visible" });
    const headerOverflow = await page.locator("header").evaluate((header) => {
      const bounds = header.getBoundingClientRect();
      return Array.from(header.querySelectorAll<HTMLElement>("*"))
        .map((element) => ({ element, rect: element.getBoundingClientRect() }))
        .filter(({ rect }) => rect.width > 0 && rect.right > bounds.right + 1)
        .map(({ element, rect }) => ({ tag: element.tagName, right: rect.right, className: String(element.className).slice(0, 80) }));
    });
    expect(headerOverflow).toEqual([]);

    const summary = page.getByTestId("node-taints-summary");
    const summaryOverflow = await summary.evaluate((element) => ({ clientWidth: element.clientWidth, scrollWidth: element.scrollWidth }));
    expect(summaryOverflow.scrollWidth).toBeLessThanOrEqual(summaryOverflow.clientWidth + 1);

    await expect(page.getByRole("button", { name: "打开导航" })).toBeVisible();
    const aside = await page.locator("aside").boundingBox();
    expect(aside).not.toBeNull();
    expect(aside!.x + aside!.width).toBeLessThanOrEqual(1);
    await page.screenshot({ path: "test-results/mobile-android/tablet-landscape.png", fullPage: false });
  });
});

test("移动端关键弹窗与确认框保持在视口内", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/pods/default/web-abcdef-12345");
  await page.getByRole("button", { name: "YAML", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "YAML dialog");
  await expectNoPageOverflow(page, "YAML dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/yaml-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.goto("/configuration");
  await page.getByRole("button", { name: "app-config", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "app-config" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "ConfigMap dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/configmap-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.goto("/configuration?tab=secrets");
  await openResourceMenu(page, "Secret default/app-secret");
  await page.getByRole("menuitem", { name: "查看数据" }).click();
  dialog = page.getByRole("dialog", { name: "app-secret" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "Secret reveal dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/secret-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.goto("/audit");
  await page.getByRole("cell", { name: "alice@example.test" }).click();
  dialog = page.getByRole("dialog", { name: "审计记录 #42" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "audit detail dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/audit-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.goto("/nodes/worker-0001?tab=labels");
  await page.getByRole("button", { name: "添加标签" }).click();
  dialog = page.getByRole("dialog", { name: "添加节点标签" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "node label dialog");
  await expectNoPageOverflow(page, "node label dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/node-label-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.goto("/workloads");
  await page.getByRole("button", { name: "创建工作负载" }).click();
  dialog = page.getByRole("dialog", { name: "创建工作负载" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "workload create dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/workload-create-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.goto("/resources/example.io/v1/widgets?namespace=default");
  await page.getByRole("button", { name: "创建 YAML" }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("tab", { name: "表单" }).click();
  await expect(dialog.getByRole("heading", { name: "基本信息" })).toBeVisible();
  await expectElementInsideViewport(page, dialog, "generic resource form dialog");
  await expectNoPageOverflow(page, "generic resource form dialog");
  const clippedFormContent = await dialog.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return Array.from(element.querySelectorAll<HTMLElement>("*"))
      .map((child) => ({ child, rect: child.getBoundingClientRect() }))
      .filter(({ child, rect }) => rect.width > 0 && getComputedStyle(child).visibility !== "hidden" && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1))
      .map(({ child, rect }) => ({ tag: child.tagName, className: String(child.className).slice(0, 100), left: rect.left, right: rect.right, dialogLeft: bounds.left, dialogRight: bounds.right }));
  });
  expect(clippedFormContent).toEqual([]);
  await page.screenshot({ path: "test-results/mobile-interactions/generic-resource-form-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.goto("/workloads/deployment/default/web");
  await page.getByRole("button", { name: "扩缩容", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "调整副本数" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "workload scale dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/workload-scale-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "更新镜像", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "更新容器镜像" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "workload image dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/workload-image-dialog.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "删除", exact: true }).click();
  const deleteAlert = page.getByRole("alertdialog", { name: "删除 web？" });
  await expect(deleteAlert).toBeVisible();
  await expectElementInsideViewport(page, deleteAlert, "workload delete dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/workload-delete-dialog.png", fullPage: true });
  await deleteAlert.getByRole("button", { name: "取消" }).click();

  await page.goto("/nodes/worker-0001");
  await page.getByRole("button", { name: "停止调度" }).click();
  const alert = page.getByRole("alertdialog", { name: "停止节点调度？" });
  await expect(alert).toBeVisible();
  await expectElementInsideViewport(page, alert, "node scheduling dialog");
  await page.screenshot({ path: "test-results/mobile-interactions/node-scheduling-dialog.png", fullPage: true });
  await page.getByRole("button", { name: "取消" }).click();
});

test("弹性与可用性及高级工作负载配置在桌面和移动端无溢出", async ({ page }) => {
  test.setTimeout(180_000);
  await installApiMocks(page, { workloadCreate: true });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
    { width: 360, height: 800 },
    { width: 320, height: 720 },
  ]) {
    await page.setViewportSize(viewport);

    await page.goto("/resilience?namespace=default");
    await expect(page.getByRole("heading", { name: "弹性与可用性", exact: true })).toBeVisible();
    await expect(page.getByText("当前 45% · 目标 80%")).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px resilience HPA`);
    await expect(page.getByRole("button", { name: "创建 HPA", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "创建 HPA", exact: true }).click();
    let dialog = page.getByRole("dialog", { name: "创建 HPA" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("combobox", { name: "选择目标工作负载" })).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px HPA dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px HPA dialog`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px HPA dialog`);
    await page.keyboard.press("Escape");

    await page.getByRole("tab", { name: /PDB 中断预算/ }).click();
    await expect(page.getByText("健康 / 期望")).toBeVisible();
    await expect(page.getByText("当前允许驱逐 1 个 Pod；节点维护会遵守该上限逐个处理。")).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px resilience PDB`);
    await page.getByRole("button", { name: "创建 PDB", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "创建 PDB" });
    await expect(dialog).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px PDB dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px PDB dialog`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px PDB dialog`);
    await page.screenshot({ path: `test-results/resilience/resilience-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");

    await page.goto("/workloads");
    await page.getByRole("button", { name: "创建工作负载" }).click();
    dialog = page.getByRole("dialog", { name: "创建工作负载" });
    await dialog.getByLabel("Deployment 名称").fill("advanced-mobile");
    await dialog.getByRole("button", { name: "下一步" }).click();
    await expect(dialog.getByRole("heading", { name: /存储卷 \(0\)/ })).toBeVisible();
    await expect(dialog.getByText("健康探针")).toBeVisible();
    await expect(dialog.getByText("环境变量来源（Secret / ConfigMap / FieldRef）")).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px advanced workload dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px advanced workload dialog`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px advanced workload dialog`);
    await page.screenshot({ path: `test-results/resilience/workload-advanced-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");

    await page.goto("/workloads/statefulset/default/db");
    await page.getByRole("button", { name: "发布控制", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "发布控制" });
    await expect(dialog.getByLabel("Partition")).toHaveValue("1");
    await expectElementInsideViewport(page, dialog, `${viewport.width}px StatefulSet rollout dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px StatefulSet rollout dialog`);
    await page.keyboard.press("Escape");

    await page.goto("/workloads/daemonset/default/agent");
    await page.getByRole("button", { name: "发布控制", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "发布控制" });
    await expect(dialog.getByLabel("maxSurge")).toHaveValue("0");
    await expect(dialog.getByLabel("maxUnavailable")).toHaveValue("1");
    await expectElementInsideViewport(page, dialog, `${viewport.width}px DaemonSet rollout dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px DaemonSet rollout dialog`);
    await page.keyboard.press("Escape");
  }
});

test("移动端多容器创建、发布控制与 CronJob 执行弹窗无横向溢出", async ({ page }) => {
  test.setTimeout(180_000);
  await installApiMocks(page, { workloadCreate: true });

  for (const viewport of [{ width: 320, height: 720 }, { width: 360, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);

    await page.goto("/workloads");
    await page.getByRole("button", { name: "创建工作负载" }).click();
    let dialog = page.getByRole("dialog", { name: "创建工作负载" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Deployment 名称").fill("mobile-multi");
    await dialog.getByRole("button", { name: "下一步" }).click();
    await dialog.getByRole("button", { name: "添加应用容器" }).click();
    await dialog.getByRole("button", { name: "添加 Init Container" }).click();
    await expect(dialog.getByRole("region", { name: "应用容器 (2)" })).toBeVisible();
    await expect(dialog.getByRole("region", { name: /初始化容器/ })).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px workload create dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px workload create dialog`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px workload create dialog`);
    await expectNoHorizontalOverflowInside(dialog.getByRole("region", { name: "应用容器 (2)" }), `${viewport.width}px dynamic application containers`);
    await expectNoHorizontalOverflowInside(dialog.getByRole("region", { name: /初始化容器/ }), `${viewport.width}px dynamic init containers`);
    await page.screenshot({ path: `test-results/mobile-workloads/multi-create-${viewport.width}.png`, fullPage: true });

    await dialog.getByText("高级调度与 Pod 安全上下文").click();
    await expect(dialog.getByLabel("优先级类")).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px workload create advanced scheduling`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px workload create advanced scheduling`);
    await page.screenshot({ path: `test-results/mobile-workloads/multi-create-scheduling-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");

    await page.goto("/workloads/deployment/default/web");
    await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
    await expect(page.getByText("发布进度")).toBeVisible();
    await page.getByRole("button", { name: "发布控制" }).click();
    dialog = page.getByRole("dialog", { name: "发布控制" });
    await expect(dialog).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px rollout dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px rollout dialog`);
    await expectNoHorizontalOverflowInside(dialog, `${viewport.width}px rollout dialog`);
    await page.screenshot({ path: `test-results/mobile-workloads/rollout-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");

    await page.goto("/workloads/cronjob/default/backup");
    await expect(page.getByRole("heading", { name: "backup", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "立即执行" }).click();
    const runDialog = page.getByRole("alertdialog", { name: "立即执行 backup？" });
    await expect(runDialog).toBeVisible();
    await expectElementInsideViewport(page, runDialog, `${viewport.width}px cronjob run dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px cronjob run dialog`);
    await expectNoHorizontalOverflowInside(runDialog, `${viewport.width}px cronjob run dialog`);
    await page.screenshot({ path: `test-results/mobile-workloads/cronjob-run-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");
  }
});

test("移动端节点排空与回滚预览不产生横向溢出", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);

  for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/nodes/worker-0001");
    await page.getByRole("button", { name: "排空节点" }).click();
    let dialog = page.getByRole("dialog", { name: "排空节点 worker-0001" });
    await expect(dialog).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px node drain dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px node drain dialog`);
    await page.screenshot({ path: `test-results/mobile-interactions/node-drain-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");

    await page.goto("/workloads/deployment/default/web?tab=history");
    await page.getByRole("row").filter({ hasText: "#1" }).getByRole("button", { name: "回滚" }).click();
    dialog = page.getByRole("alertdialog", { name: "回滚到 revision 1？" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("回滚变更预览")).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px rollback dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px rollback dialog`);
    await page.screenshot({ path: `test-results/mobile-interactions/rollback-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");

    await page.goto("/helm/releases/default/web?namespace=default&tab=history");
    await page.getByRole("button", { name: "回滚到此版本" }).click();
    dialog = page.getByRole("dialog", { name: "受控回滚 Helm Release" });
    await expect(dialog).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px Helm rollback dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px Helm rollback dialog`);
    await page.screenshot({ path: `test-results/mobile-interactions/helm-rollback-${viewport.width}.png`, fullPage: true });
    await page.keyboard.press("Escape");
  }
});

test("应用工作台聚合应用资源并完成页内扩缩容与重启", async ({ page }) => {
  await installApiMocks(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/applications?namespace=default");

  await expect(page.getByRole("heading", { name: "应用工作台" })).toBeVisible();
  await expect(page.getByText("命名空间健康")).toBeVisible();
  await expect(page.getByRole("link", { name: "app-config" })).toBeVisible();
  await expect(page.getByRole("link", { name: "web", exact: true }).first()).toBeVisible();
  await expectNoPageOverflow(page, "application workspace desktop");

  await page.getByRole("button", { name: "操作 Deployment default/web" }).click();
  await page.getByRole("menuitem", { name: "扩缩容" }).click();
  let dialog = page.getByRole("dialog", { name: "调整副本数" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("期望副本数").fill("3");
  await dialog.getByRole("button", { name: "确认调整" }).click();
  await expect(page.getByText("web 副本数已调整为 3")).toBeVisible();

  await page.getByRole("button", { name: "操作 Deployment default/web" }).click();
  await page.getByRole("menuitem", { name: "滚动重启" }).click();
  dialog = page.getByRole("alertdialog", { name: "滚动重启 web？" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "确认重启" }).click();
  await expect(page.getByText("web 已触发滚动重启")).toBeVisible();

  for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/applications?namespace=default");
    await expect(page.getByRole("heading", { name: "应用工作台" })).toBeVisible();
    await expect(page.getByText("命名空间健康")).toBeVisible();
    await expectNoPageOverflow(page, `application workspace ${viewport.width}px`);
    await page.screenshot({ path: `test-results/mobile-workspace/application-workspace-${viewport.width}.png`, fullPage: true });
  }
});

test("命名空间筛选写入 URL 并在刷新后恢复", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/namespaces?q=production");

  await expect(page.getByRole("cell", { name: "production", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "default", exact: true })).toHaveCount(0);
  await expect(page.getByPlaceholder("搜索命名空间")).toHaveValue("production");

  await page.getByPlaceholder("搜索命名空间").fill("default");
  await expect(page).toHaveURL(/\/namespaces\?q=default$/);
  await page.reload();
  await expect(page.getByRole("cell", { name: "default", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "production", exact: true })).toHaveCount(0);
});

test("命名空间详情展示资源配额与限制范围", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/namespaces?q=default");
  await page.getByRole("link", { name: "default", exact: true }).click();

  await expect(page).toHaveURL(/\/namespaces\/default$/);
  await expect(page.getByRole("heading", { name: "default" })).toBeVisible();
  await expect(page.getByText("1 个 ResourceQuota")).toBeVisible();
  await expect(page.getByText("platform")).toBeVisible();

  await page.getByRole("tab", { name: "资源配额 (1)" }).click();
  await expect(page.getByText("requests.cpu", { exact: true })).toBeVisible();
  await expect(page.getByText("compute", { exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "2", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "限制范围 (1)" }).click();
  await expect(page.getByText("container-defaults", { exact: true })).toBeVisible();
  await expect(page.getByText("cpu=100m", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("tab", { name: "限制范围 (1)" })).toHaveAttribute("aria-selected", "true");
});

test("命名空间支持输入名称确认后级联删除", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/namespaces/production");
  await expect(page.getByRole("heading", { name: "production", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "删除命名空间" }).click();
  const dialog = page.getByRole("alertdialog", { name: /删除命名空间 production/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "确认级联删除" })).toBeDisabled();
  await dialog.getByLabel("请输入命名空间名称确认").fill("production");
  const deleteRequest = page.waitForRequest((request) => request.method() === "DELETE" && new URL(request.url()).pathname === "/api/v1/namespaces/production");
  await dialog.getByRole("button", { name: "确认级联删除" }).click();
  const request = await deleteRequest;
  expect(request.headers()["x-csrf-token"]).toBe(csrfToken);
  expect(new URL(request.url()).searchParams.get("resourceVersion")).toBe("17");
  await expect(page).toHaveURL(/\/namespaces$/);
});

test("存储筛选写入 URL 并在刷新后恢复", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/storage?tab=classes&q=logs");

  await expect(page.getByRole("cell", { name: "logs-fast", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "data-standard", exact: true })).toHaveCount(0);
  await expect(page.getByPlaceholder("搜索存储资源")).toHaveValue("logs");

  await page.getByPlaceholder("搜索存储资源").fill("data");
  await expect(page).toHaveURL(/\/storage\?tab=classes&q=data$/);
  await page.reload();
  await expect(page.getByRole("cell", { name: "data-standard", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "logs-fast", exact: true })).toHaveCount(0);
});

test("存储标签可深链并在刷新后保持", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/storage?tab=claims");

  await expect(page.getByRole("tab", { name: /PVC/ })).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(page.getByRole("tab", { name: /PVC/ })).toHaveAttribute("aria-selected", "true");
});

test("存储中心在桌面与移动端完成目录、预检和存储验证", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/storage");

  await expect(page.getByRole("heading", { name: "存储中心", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "存储中心" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Local Path Provisioner", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("CSI Driver for NFS", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("NFS Subdir External Provisioner", { exact: true })).toHaveCount(0);
  await expect(page.getByText("rancher/local-path-provisioner", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("CSI Example", { exact: true })).toBeVisible();
  await expectNoPageOverflow(page, "desktop storage center");

  await page.getByRole("button", { name: "查看方案与预检" }).first().click();
  const catalogDialog = page.getByRole("dialog", { name: "Local Path Provisioner" });
  await expect(catalogDialog).toBeVisible();
  await expectElementInsideViewport(page, catalogDialog, "desktop storage catalog dialog");
  const namespacePicker = catalogDialog.getByRole("combobox", { name: "目标命名空间" });
  await expect(namespacePicker).toContainText("local-path-storage（推荐，将新建）");
  await namespacePicker.click();
  const namespaceSearch = page.getByRole("searchbox", { name: "搜索 目标命名空间" });
  await expect(namespaceSearch).toBeVisible();
  await namespaceSearch.fill("prod");
  await expect(page.getByRole("option", { name: "production", exact: true })).toBeVisible();
  await namespaceSearch.fill("local");
  await page.getByRole("option", { name: "local-path-storage（推荐，将新建）" }).click();
  await catalogDialog.getByRole("button", { name: "运行预检" }).click();
  await expect(catalogDialog.getByText("预检结果")).toBeVisible();
  await expect(catalogDialog.getByText("Chart 来源", { exact: true })).toBeVisible();
  await expectNoPageOverflow(page, "desktop storage catalog dialog");
  await catalogDialog.getByRole("button", { name: "进入 Helm 安装" }).click();
  const helmInstallDialog = page.getByRole("dialog", { name: /安装 local-path-provisioner/ });
  await expect(helmInstallDialog).toBeVisible();
  await expect(helmInstallDialog.getByLabel("Chart 安装命名空间")).toBeVisible();
  await expectElementInsideViewport(page, helmInstallDialog, "desktop storage helm install dialog");
  await expectNoPageOverflow(page, "desktop storage helm install dialog");
  await helmInstallDialog.getByText("高级执行选项", { exact: true }).click();
  await expect(helmInstallDialog.getByRole("checkbox", { name: /自动创建命名空间/ })).toBeChecked();
  const planRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/helm/charts/plan");
  await helmInstallDialog.getByRole("button", { name: "生成安装计划" }).click();
  const planPayload = (await planRequest).postDataJSON() as { options: { createNamespace: boolean } };
  expect(planPayload.options.createNamespace).toBe(true);
  await expect(helmInstallDialog.getByText("渲染资源预检")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(helmInstallDialog).toBeHidden();

  await page.getByRole("button", { name: "验证存储" }).first().click();
  const verifyDialog = page.getByRole("dialog", { name: "验证存储" });
  await expect(verifyDialog).toBeVisible();
  await verifyDialog.getByRole("combobox", { name: "存储验证命名空间" }).click();
  await page.getByRole("option", { name: "production", exact: true }).click();
  await verifyDialog.getByRole("button", { name: "浏览镜像仓" }).click();
  const verifyImagePicker = page.getByRole("dialog", { name: "选择容器镜像" });
  await expect(verifyImagePicker).toBeVisible();
  await expect(verifyImagePicker.getByRole("combobox", { name: "镜像仓" })).toContainText("Primary Registry");
  await verifyImagePicker.getByRole("option", { name: "platform/api", exact: true }).click();
  await verifyImagePicker.getByRole("option", { name: "2.0.0", exact: true }).click();
  await expect(verifyImagePicker.getByText("registry.example.com/platform/api:2.0.0", { exact: true })).toBeVisible();
  await verifyImagePicker.getByRole("button", { name: "使用此镜像", exact: true }).click();
  await expect(verifyImagePicker).toBeHidden();
  await expect(verifyDialog.getByLabel("探针镜像（可选）")).toHaveValue("registry.example.com/platform/api:2.0.0");
  const verifyRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/storage/center/verify");
  await verifyDialog.getByRole("button", { name: "开始验证" }).click();
  const payload = (await verifyRequest).postDataJSON() as { namespace: string; storageClass: string; smokeTest: boolean; smokeTestImage: string };
  expect(payload).toMatchObject({ namespace: "production", storageClass: "local-path", smokeTest: true, smokeTestImage: "registry.example.com/platform/api:2.0.0" });
  await expect(verifyDialog.getByText("验证结果：通过")).toBeVisible();
  await expect(verifyDialog.getByText(/PVC 已绑定且 Pod 已成功挂载存储/).first()).toBeVisible();
  await expectElementInsideViewport(page, verifyDialog, "desktop storage verify dialog");
  await expectNoPageOverflow(page, "desktop storage verify dialog");
  await page.keyboard.press("Escape");
  await expect(verifyDialog).toBeHidden();

  for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/storage?tab=center");
    await expect(page.getByRole("heading", { name: "存储中心", exact: true })).toBeVisible();
    await expect(page.getByText("Local Path Provisioner", { exact: true }).first()).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px storage center`);
    await page.getByRole("button", { name: "查看方案与预检" }).first().click();
    const mobileCatalog = page.getByRole("dialog", { name: "Local Path Provisioner" });
    await expect(mobileCatalog).toBeVisible();
    await expectElementInsideViewport(page, mobileCatalog, `${viewport.width}px storage catalog dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px storage catalog dialog`);
    const mobileNamespacePicker = mobileCatalog.getByRole("combobox", { name: "目标命名空间" });
    await expect(mobileNamespacePicker).toContainText("local-path-storage（推荐，将新建）");
    await mobileNamespacePicker.click();
    const mobileNamespaceList = page.getByRole("listbox", { name: "目标命名空间选项列表" });
    await expect(mobileNamespaceList).toBeVisible();
    await expectElementInsideViewport(page, mobileNamespaceList, `${viewport.width}px storage namespace list`);
    await page.keyboard.press("Escape");
    await expect(mobileNamespaceList).toBeHidden();
    await expect(mobileCatalog).toBeVisible();
    await page.screenshot({ path: `test-results/mobile-storage/center-${viewport.width}.png`, fullPage: false });
    await page.keyboard.press("Escape");
    await expect(mobileCatalog).toBeHidden();

    await page.getByRole("button", { name: "验证存储" }).first().click();
    const mobileVerify = page.getByRole("dialog", { name: "验证存储" });
    await expect(mobileVerify).toBeVisible();
    await expectElementInsideViewport(page, mobileVerify, `${viewport.width}px storage verify dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px storage verify dialog`);
    await mobileVerify.getByRole("button", { name: "浏览镜像仓" }).click();
    const mobileImagePicker = page.getByRole("dialog", { name: "选择容器镜像" });
    await expect(mobileImagePicker).toBeVisible();
    await expectElementInsideViewport(page, mobileImagePicker, `${viewport.width}px storage image picker`);
    await expectNoPageOverflow(page, `${viewport.width}px storage image picker`);
    await mobileImagePicker.getByRole("button", { name: "取消", exact: true }).click();
    await expect(mobileImagePicker).toBeHidden();
    await expect(mobileVerify).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(mobileVerify).toBeHidden();
  }
});

test("StorageClass 详情展示存储参数并支持事件深链", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/storage/classes/data-standard?tab=events");

  await expect(page.getByRole("heading", { name: "data-standard", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "事件", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("该资源暂无事件")).toBeVisible();

  await page.getByRole("tab", { name: "概览", exact: true }).click();
  await expect(page).toHaveURL(/\/storage\/classes\/data-standard$/);
  await expect(page.getByText("premium-rwo", { exact: true })).toBeVisible();
  await expect(page.getByText("discard", { exact: true })).toBeVisible();
});

test("PersistentVolume 详情展示容量与绑定 PVC", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/storage/volumes/pv-data");

  await expect(page.getByRole("heading", { name: "pv-data", exact: true })).toBeVisible();
  await expect(page.getByText("10 GiB").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "production/data-claim", exact: true })).toHaveAttribute("href", "/storage/claims/production/data-claim");
  await expect(page.getByText("csi.example.test", { exact: true })).toBeVisible();
});

test("PersistentVolumeClaim 详情展示申请容量、PV 和状态条件", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/storage/claims/production/data-claim");

  await expect(page.getByRole("heading", { name: "data-claim", exact: true })).toBeVisible();
  await expect(page.getByText("5.0 GiB").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "pv-data", exact: true })).toHaveAttribute("href", "/storage/volumes/pv-data");
  await expect(page.getByText(/volume expansion in progress/)).toBeVisible();

  await page.getByRole("tab", { name: "YAML", exact: true }).click();
  await expect(page).toHaveURL(/tab=yaml/);
});

test("N15 存储运维在桌面与移动端完成创建、快照恢复且无横向溢出", async ({ page }) => {
  test.setTimeout(180_000);
  await installApiMocks(page);
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.goto("/storage?tab=classes");
  await expect(page.locator("main h1")).toBeVisible();
  await expectNoPageOverflow(page, "desktop storage classes");
  await page.getByRole("button", { name: "创建 StorageClass" }).click();
  let dialog = page.getByRole("dialog", { name: "创建 StorageClass" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "desktop StorageClass dialog");
  await expectNoPageOverflow(page, "desktop StorageClass dialog");
  await dialog.getByLabel("名称").fill("fast-ssd");
  await dialog.getByLabel("Provisioner").fill("csi.example.test");
  await dialog.getByRole("button", { name: /允许在线扩容/ }).click();
  const classRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/storageclasses");
  await dialog.getByRole("button", { name: "创建 StorageClass" }).click();
  expect((await classRequest).postDataJSON()).toMatchObject({ name: "fast-ssd", provisioner: "csi.example.test", allowVolumeExpansion: true });
  await expect(page.getByText("StorageClass fast-ssd 已创建")).toBeVisible();

  await page.goto("/storage?tab=volumes");
  await expect(page.getByRole("tab", { name: "PV（0)", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("没有 PersistentVolume")).toBeVisible();
  await page.getByRole("button", { name: "创建 PV" }).click();
  dialog = page.getByRole("dialog", { name: "创建 PersistentVolume" });
  await expect(dialog).toBeVisible();
  await expectElementInsideViewport(page, dialog, "desktop PersistentVolume dialog");
  await expectNoPageOverflow(page, "desktop PersistentVolume dialog");
  await dialog.getByLabel("名称").fill("pv-new");
  await dialog.getByLabel("CSI 驱动").fill("csi.example.test");
  await dialog.getByLabel("卷句柄").fill("vol-new");
  const volumeRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/persistentvolumes");
  await dialog.getByRole("button", { name: "创建 PersistentVolume" }).click();
  expect((await volumeRequest).postDataJSON()).toMatchObject({ name: "pv-new", csi: { driver: "csi.example.test", volumeHandle: "vol-new" } });
  await expect(page.getByText("PersistentVolume pv-new 已创建")).toBeVisible();

  await page.goto("/storage?tab=snapshots&namespace=production");
  await expect(page.getByRole("cell", { name: "snap-daily", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "操作 VolumeSnapshot production/snap-daily" }).click();
  await page.getByRole("menuitem", { name: "从快照恢复 PVC" }).click();
  dialog = page.getByRole("dialog", { name: "从快照恢复 PersistentVolumeClaim" });
  await expect(dialog).toContainText("production/snap-daily");
  await expect(dialog).toContainText("恢复大小 5.0 GiB");
  await expectElementInsideViewport(page, dialog, "desktop snapshot restore dialog");
  await expectNoPageOverflow(page, "desktop snapshot restore dialog");
  await dialog.getByLabel("申请容量").fill("6");
  const restoreRequest = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/v1/persistentvolumeclaims");
  await dialog.getByRole("button", { name: "从快照恢复" }).click();
  expect((await restoreRequest).postDataJSON()).toMatchObject({ name: "snap-daily-restore", namespace: "production", snapshotName: "snap-daily", requestedCapacityBytes: 6 * 1024 ** 3 });
  await expect(page.getByText("PVC snap-daily-restore 已从快照发起恢复")).toBeVisible();

  for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/storage?tab=snapshots&namespace=production");
    await expect(page.getByRole("cell", { name: "snap-daily", exact: true })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px snapshot table`);

    await page.getByRole("button", { name: "操作 VolumeSnapshot production/snap-daily" }).click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expectElementInsideViewport(page, menu, `${viewport.width}px snapshot actions`);
    await expectNoPageOverflow(page, `${viewport.width}px snapshot actions`);
    await page.getByRole("menuitem", { name: "从快照恢复 PVC" }).click();
    dialog = page.getByRole("dialog", { name: "从快照恢复 PersistentVolumeClaim" });
    await expect(dialog).toBeVisible();
    await expectElementInsideViewport(page, dialog, `${viewport.width}px snapshot restore dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px snapshot restore dialog`);
    await page.screenshot({ path: `test-results/mobile-storage/restore-${viewport.width}.png`, fullPage: false });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.goto("/storage?tab=volumes");
    await page.getByRole("button", { name: "创建 PV" }).click();
    dialog = page.getByRole("dialog", { name: "创建 PersistentVolume" });
    await expectElementInsideViewport(page, dialog, `${viewport.width}px PersistentVolume dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px PersistentVolume page`);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.goto("/storage?tab=classes");
    await page.getByRole("button", { name: "创建 StorageClass" }).click();
    dialog = page.getByRole("dialog", { name: "创建 StorageClass" });
    await expectElementInsideViewport(page, dialog, `${viewport.width}px StorageClass dialog`);
    await expectNoPageOverflow(page, `${viewport.width}px StorageClass page`);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
});

test("网络标签写入 URL 并在刷新后保持", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/network");

  await expect(page.getByRole("columnheader", { name: "端点" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "1", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: /Ingress/ }).click();
  await expect(page).toHaveURL(/tab=ingresses/);
  await expect(page.getByRole("tab", { name: /Ingress/ })).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(page.getByRole("tab", { name: /Ingress/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("cell", { name: "web", exact: true }).first()).toBeVisible();
  await expect(page.getByText("就绪", { exact: true })).toBeVisible();
});

test("Gateway API、NetworkPolicy 与连通性诊断在桌面和移动端可用", async ({ page }) => {
  test.setTimeout(180_000);
  await installApiMocks(page);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    await page.setViewportSize(viewport);

    await page.goto("/network?namespace=default&tab=gateway");
    await expect(page.getByRole("heading", { name: "public-gateway" })).toBeVisible();
    await expect(page.getByText("default/edge", { exact: true })).toBeVisible();
    await expect(page.getByText("HTTPRoute default/web", { exact: true })).toBeVisible();
    await expect(page.getByText(/networking\.istio\.io\/virtualservices/)).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px network-gateway`);

    await page.goto("/network?namespace=default&tab=policies");
    await expect(page.getByText("default/web-policy", { exact: true })).toBeVisible();
    await expect(page.getByText(/DNS 53\/TCP/)).toBeVisible();
    await expect(page.getByRole("link", { name: "编辑 YAML" })).toHaveAttribute("href", "/resources/networking.k8s.io/v1/networkpolicies/web-policy?namespace=default");
    await expectNoPageOverflow(page, `${viewport.width}px network-policies`);

    await page.goto("/network?namespace=default&tab=connectivity");
    const sourcePod = page.getByRole("combobox", { name: "源 Pod" });
    await expect(sourcePod).toBeEnabled();
    await sourcePod.click();
    await page.getByRole("option", { name: "web-abcdef-12345" }).click();
    const targetService = page.getByRole("combobox", { name: "目标 Service" });
    await expect(targetService).toBeEnabled();
    await targetService.click();
    await page.getByRole("option", { name: "web" }).click();
    await page.getByRole("button", { name: "开始诊断" }).click();
    await expect(page.getByText("目标 Pod Ingress 策略拒绝该流量")).toBeVisible();
    await expect(page.getByText("被阻断", { exact: true })).toBeVisible();
    await expectNoPageOverflow(page, `${viewport.width}px network-connectivity-result`);
  }
});

test("Service 详情展示 Endpoint 就绪状态并支持事件深链", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/network/services/default/web?tab=endpoints");

  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole("tab", { name: /端点/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("cell", { name: "10.244.1.10", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "web-abcdef-12345", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "事件", exact: true }).click();
  await expect(page).toHaveURL(/tab=events/);
  await expect(page.getByText("该资源暂无事件")).toBeVisible();
});

test("Ingress 详情展示默认后端与 TLS Secret", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/network/ingresses/default/web?tab=routes");

  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole("cell", { name: "默认后端", exact: true })).toBeVisible();
  await expect(page.getByText("web.example.test").first()).toBeVisible();

  await page.getByRole("tab", { name: "概览", exact: true }).click();
  await expect(page.getByText("web-tls", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "YAML", exact: true }).click();
  await expect(page).toHaveURL(/tab=yaml/);
});

test("没有 IngressClass 时显示未安装 Ingress Controller", async ({ page }) => {
  await installApiMocks(page, { noIngressController: true });
  await page.goto("/network?tab=ingresses");

  await expect(page.getByText("未安装 Ingress Controller", { exact: true })).toBeVisible();
  await expect(page.getByText(/当前集群没有 IngressClass/)).toBeVisible();
});

test("配置标签写入 URL 并在刷新后保持", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/configuration");

  await page.getByRole("tab", { name: /Secret/ }).click();
  await expect(page).toHaveURL(/tab=secrets/);
  await expect(page.getByRole("tab", { name: /Secret/ })).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(page.getByRole("tab", { name: /Secret/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("cell", { name: "app-secret", exact: true })).toBeVisible();
});

test("Secret 数据查看解码文本并保留二进制 Base64", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/configuration?tab=secrets");

  await openResourceMenu(page, "Secret default/app-secret");
  await page.getByRole("menuitem", { name: "查看数据" }).click();

  const token = page.locator('pre[aria-label="token 值"]');
  await expect(token).toContainText("token=abc");
  await expect(token).not.toContainText("dG9rZW49YWJjCg==");
  await expect(page.getByText("Base64（二进制）")).toBeVisible();
  await expect(page.locator('pre[aria-label="blob 值"]')).toHaveText("AP8K");
});

test("Secret YAML 展示原始数据并允许编辑", async ({ page }) => {
  await installApiMocks(page);
  await page.goto("/configuration?tab=secrets");

  await openResourceMenu(page, "Secret default/app-secret");
  await page.getByRole("menuitem", { name: "查看 YAML" }).click();

  const dialog = page.getByRole("dialog", { name: "app-secret" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("可编辑 YAML")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "编辑" })).toBeVisible();
  await expect(dialog.getByText("dG9rZW49YWJjCg==", { exact: false })).toBeVisible();
  await expect(dialog.getByText(/脱敏/)).toHaveCount(0);
});

test("暗色主题可切换、刷新后保持并使用暗色语义 token", async ({ page }) => {
  await installApiMocks(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/nodes");

  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "切换为深色主题" }).click();

  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "切换为浅色主题" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("dosh-theme"))).toBe("dark");
  await expect.poll(() => page.evaluate(() => document.documentElement.style.colorScheme)).toBe("dark");
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--background").trim())).toBe("222 28% 9%");

  await page.reload();

  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "切换为浅色主题" })).toBeVisible();
});

test("未保存主题选择时跟随系统暗色偏好", async ({ page }) => {
  await installApiMocks(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/nodes");

  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "切换为浅色主题" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("dosh-theme"))).toBeNull();
});

test("登录页在亮暗主题下无严重可访问性问题", async ({ page }) => {
  await installApiMocks(page, { authenticated: false });
  for (const theme of ["light", "dark"] as const) {
    await page.goto("/login");
    await page.evaluate((value) => localStorage.setItem("dosh-theme", value), theme);
    await reloadThemePage(page);
    await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
    await expectThemeApplied(page, theme);
    await expectNoSeriousAccessibilityViolations(page, `login/${theme}`);
  }
});

test("核心运维页面在亮暗主题下无严重可访问性问题", async ({ page }) => {
  test.setTimeout(480_000);
  await installApiMocks(page);
  for (const theme of ["light", "dark"] as const) {
    for (const path of ["/", "/nodes", "/workloads/deployment/default/web", "/workloads/deployment/default/web?tab=config", "/pods/default/web-abcdef-12345", "/pods/default/web-abcdef-12345?tab=terminal", "/audit", "/access", "/helm/releases?namespace=default", "/helm/releases/default/web?namespace=default", "/helm/charts", "/helm/charts/repo-bitnami/nginx", "/helm/operations", "/helm/repositories", "/resources", "/resources/example.io/v1/widgets", "/resources/example.io/v1/widgets/sample-widget?namespace=default"]) {
      await page.goto(path);
      await page.evaluate((value) => localStorage.setItem("dosh-theme", value), theme);
      await reloadThemePage(page);
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expectThemeApplied(page, theme);
      await expectNoSeriousAccessibilityViolations(page, `${path}/${theme}`);
    }
  }
});

test("通用资源动态表单在亮暗主题下无严重可访问性问题", async ({ page }) => {
  test.setTimeout(120_000);
  await installApiMocks(page);
  for (const theme of ["light", "dark"] as const) {
    await page.goto("/resources/example.io/v1/widgets?namespace=default");
    await page.evaluate((value) => localStorage.setItem("dosh-theme", value), theme);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Widget", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "创建 YAML" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("tab", { name: "表单" }).click();
    await expect(dialog.getByRole("heading", { name: "基本信息" })).toBeVisible();
    await expectThemeApplied(page, theme);
    await expectNoSeriousAccessibilityViolations(page, `generic-resource-form/${theme}`);
    await page.keyboard.press("Escape");
  }
});

test("仅用键盘完成登录、导航、扩容确认和退出", async ({ page }) => {
  await installApiMocks(page, { authenticated: false });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
  await expect(page.getByLabel("用户名")).toBeFocused();
  await page.keyboard.type("admin");
  await page.keyboard.press("Tab");
  await page.keyboard.type("e2e-password");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "登录", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "集群总览" })).toBeVisible();

  await page.keyboard.press("Control+K");
  const searchDialog = page.getByRole("dialog", { name: "搜索集群资源" });
  await expect(searchDialog).toBeVisible();
  await expect(searchDialog.getByRole("textbox", { name: "搜索集群资源" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(searchDialog).toBeHidden();

  await pressTabUntil(page, "workload navigation link", (focus) => focus.tag === "A" && focus.text === "工作负载");
  await expectVisibleFocusRing(page);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "工作负载" })).toBeVisible();

  await pressTabUntil(
    page,
    "workload search input",
    (focus) => focus.tag === "INPUT" && focus.placeholder === "搜索工作负载名称",
  );
  await expectVisibleFocusRing(page);
  await page.keyboard.type("web");
  await expect(page).toHaveURL(/[?&]q=web(?:&|$)/);
  const webLink = page.getByRole("link", { name: "web", exact: true });
  await expect(webLink).toBeVisible();
  await pressTabUntil(page, "web workload link", (focus) => focus.tag === "A" && focus.text === "web");
  await expectVisibleFocusRing(page);
  await expect(webLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "web", exact: true, level: 1 })).toBeVisible();

  await pressTabUntil(
    page,
    "scale button",
    (focus) => (focus.tag === "BUTTON" || focus.role === "button") && focus.text === "扩缩容",
  );
  await expectVisibleFocusRing(page);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "调整副本数" })).toBeVisible();
  await pressTabUntil(page, "replica input", (focus) => focus.tag === "INPUT" && focus.id === "replicas");
  await expectVisibleFocusRing(page);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("3");
  await pressTabUntil(
    page,
    "scale confirm button",
    (focus) => (focus.tag === "BUTTON" || focus.role === "button") && focus.text === "确认调整",
  );
  await expectVisibleFocusRing(page);
  await page.keyboard.press("Enter");
  await expect(page.getByText("副本数已调整为 3", { exact: true })).toBeVisible();

  await pressTabUntil(
    page,
    "admin user menu",
    (focus) => (focus.tag === "BUTTON" || focus.role === "button") && focus.text.includes("admin"),
  );
  await expectVisibleFocusRing(page);
  await page.keyboard.press("Enter");
  await pressTabUntil(page, "logout menu item", (focus) => focus.role === "menuitem" && focus.text === "退出登录");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
});

const i18nEnglishDefault = process.env.DOSH_PLAYWRIGHT_I18N === "1";

async function expectNoChineseInterfaceText(page: Page, context: string) {
  const leaked = await page.evaluate(() => {
    const selector = [
      "aside nav a", "aside nav button", "header button", "header a",
      "main h1", "main h2", "main h3", "main button", "main label", "main th",
      "main [role='tab']", "main [role='columnheader']", "[role='dialog'] h2",
      "[role='dialog'] h3", "[role='dialog'] button", "[role='dialog'] label",
    ].join(",");
    return Array.from(document.querySelectorAll<HTMLElement>(selector)).flatMap((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const text = element.textContent?.trim() ?? "";
      if (!text || rect.width <= 0 || rect.height <= 0 || style.visibility === "hidden" || style.display === "none") return [];
      return /[\u3400-\u9fff]/.test(text) ? [`${element.tagName}: ${text.slice(0, 120)}`] : [];
    });
  });
  expect(leaked, `${context} still contains Chinese UI copy`).toEqual([]);
}

const i18nRoutes = [
  { path: "/", name: "overview" },
  { path: "/workloads", name: "workloads" },
  { path: "/pods", name: "pods" },
  { path: "/network", name: "network" },
  { path: "/configuration", name: "configuration" },
  { path: "/storage", name: "storage" },
  { path: "/namespaces", name: "namespaces" },
  { path: "/events", name: "events" },
  { path: "/helm/charts", name: "helm-charts" },
  { path: "/helm/releases?namespace=default", name: "helm-releases" },
  { path: "/helm/repositories", name: "helm-repositories" },
  { path: "/helm/operations", name: "helm-operations" },
  { path: "/resources", name: "resources" },
  { path: "/governance", name: "governance" },
  { path: "/access", name: "access" },
  { path: "/resilience?namespace=default", name: "resilience" },
  { path: "/system", name: "system" },
  { path: "/audit", name: "audit" },
  { path: "/applications?namespace=default", name: "applications" },
  { path: "/cluster/config", name: "cluster-config" },
  { path: "/yaml/create", name: "yaml-create" },
];

test.describe("@i18n English console", () => {
  test.skip(!i18nEnglishDefault, "Run with the Playwright i18n configuration");

  test("@i18n defaults to English, persists both languages, and syncs locale preferences", async ({ page }) => {
    test.setTimeout(90_000);
    const preferenceRequests: PreferenceRequest[] = [];
    await installApiMocks(page, { authenticated: false, preferenceRequests });
    await page.goto("/login");

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "Sign in to Dosh" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("dosh-locale"))).toBeNull();

    await page.getByRole("button", { name: /Switch language/ }).click();
    await page.getByRole("menuitem", { name: /中文/ }).click();
    await expect(page.getByRole("heading", { name: "登录控制台" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    expect(await page.evaluate(() => localStorage.getItem("dosh-locale"))).toBe("zh-CN");

    await page.getByLabel("用户名").fill("admin");
    await page.getByLabel("密码").fill("e2e-password");
    await page.getByRole("button", { name: "登录", exact: true }).click();
    await expect(page.getByRole("heading", { name: "集群总览" })).toBeVisible();
    await expect.poll(() => preferenceRequests.some((request) => request.body.locale === "zh-CN"), { timeout: 10_000 }).toBe(true);

    await page.getByRole("button", { name: /切换语言/ }).click();
    await page.getByRole("menuitem", { name: /English/ }).click();
    await expect(page.getByRole("heading", { name: "Cluster overview" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(await page.evaluate(() => localStorage.getItem("dosh-locale"))).toBe("en");
    await expect.poll(() => preferenceRequests.some((request) => request.body.locale === "en"), { timeout: 10_000 }).toBe(true);
  });

  test("@i18n English pages fit desktop and do not leak source-language UI copy", async ({ page }) => {
    test.setTimeout(300_000);
    await page.addInitScript(() => localStorage.setItem("dosh-locale", "en"));
    await installApiMocks(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of i18nRoutes) {
      await page.goto(route.path);
      await page.locator("main h1").waitFor({ state: "visible" });
      await waitForVisualStability(page);
      await expectNoPageOverflow(page, `1440px i18n ${route.name}`);
      await expectNoHorizontalOverflowInside(page.locator("main"), `1440px i18n ${route.name}`);
      await expectNoChineseInterfaceText(page, `1440px i18n ${route.name}`);
    }

    await page.getByRole("button", { name: /Switch language/ }).click();
    const languageMenu = page.getByRole("menu");
    await expect(languageMenu).toBeVisible();
    await expectElementInsideViewport(page, languageMenu, "desktop language menu");
    await page.keyboard.press("Escape");
    await expect(languageMenu).toBeHidden();
  });

  test("@i18n English pages fit mobile and the navigation drawer remains usable", async ({ page }) => {
    test.setTimeout(600_000);
    await page.addInitScript(() => localStorage.setItem("dosh-locale", "en"));
    await installApiMocks(page);

    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 720 }]) {
      await page.setViewportSize(viewport);
      for (const route of i18nRoutes) {
        await page.goto(route.path);
        await page.locator("main h1").waitFor({ state: "visible" });
        await waitForVisualStability(page);
        await expectNoPageOverflow(page, `${viewport.width}px i18n ${route.name}`);
        await expectNoHorizontalOverflowInside(page.locator("main"), `${viewport.width}px i18n ${route.name}`);
        await expectNoChineseInterfaceText(page, `${viewport.width}px i18n ${route.name}`);
      }

      await page.goto("/");
      await page.locator("main h1").waitFor({ state: "visible" });
      await page.getByRole("button", { name: "Open navigation" }).click();
      await expect(page.getByRole("link", { name: "Workloads", exact: true })).toBeVisible();
      await expect(page.getByLabel("Main navigation")).toBeVisible();
      await page.getByRole("button", { name: "Close navigation", exact: true }).click();

      await page.getByRole("button", { name: /Switch language/ }).click();
      const languageMenu = page.getByRole("menu");
      await expectElementInsideViewport(page, languageMenu, `${viewport.width}px language menu`);
      await page.keyboard.press("Escape");
    }
  });
});
