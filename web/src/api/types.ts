export interface User {
  username: string;
  groups?: string[];
  admin: boolean;
}

export interface Capabilities {
  read: boolean;
  scale: boolean;
  restart: boolean;
  updateImage: boolean;
  suspendCronJob: boolean;
  delete: boolean;
  create: boolean;
  createService: boolean;
  updateService: boolean;
  deleteService: boolean;
  deleteNamespace: boolean;
  revealSecrets: boolean;
  editYAML: boolean;
  nodeCordon: boolean;
  nodeDrain: boolean;
  podExec: boolean;
  podEphemeralDebug: boolean;
  podPortForward: boolean;
  helmReleases: boolean;
  helmUpgrade: boolean;
  helmChartRepositories: boolean;
  helmChartWrite: boolean;
  reloadCertificate: boolean;
  resourceActions?: Record<string, ResourceCapabilities>;
}

export interface ResourceCapabilities {
  create: boolean;
  update: boolean;
  delete: boolean;
  scale: boolean;
  riskLevel?: "normal" | "high" | "critical";
  riskReasons?: string[];
  requireConfirmation?: boolean;
}

export interface AccessReview {
  allowed: boolean;
  verb: string;
  apiGroup?: string;
  resource: string;
  subresource?: string;
  namespace?: string;
  name?: string;
  reason: "allowed" | "read_only" | "rbac_denied" | "authorization_unavailable";
  guidance: string;
  kubectlCommand: string;
}

export interface AccessTokenRule {
  verbs: string[];
  apiGroups?: string[];
  resources: string[];
  resourceNames?: string[];
}

export interface AccessTokenIssueInput {
  name?: string;
  namespace: string;
  ttlSeconds: number;
  rules: AccessTokenRule[];
}

export interface IssuedAccessToken {
  token: string;
  namespace: string;
  serviceAccount: string;
  createdAt: string;
  expiresAt: string;
  rules: AccessTokenRule[];
  warning?: string;
}

export interface TokenAccessReview {
  identity: User;
  review: AccessReview;
  rulesNamespace?: string;
  rules?: ResourceRule[];
  rulesIncomplete?: boolean;
  ruleWarnings?: string[];
}

export interface ResourceRule {
  verbs?: string[];
  apiGroups?: string[];
  resources?: string[];
  resourceNames?: string[];
}

export interface AccessGrantCleanupResult {
  deleted: number;
}

export interface ServerCertificate {
  mode: "https" | "http";
  enabled: boolean;
  configured: boolean;
  status: "valid" | "expiring" | "expired" | "not_yet_valid" | "disabled" | "unavailable";
  subject?: string;
  issuer?: string;
  serialNumber?: string;
  dnsNames: string[];
  ipAddresses: string[];
  notBefore?: string;
  notAfter?: string;
  daysRemaining: number;
  fingerprintSha256?: string;
  keyAlgorithm?: string;
  autoReload: boolean;
  reloadIntervalSeconds: number;
  lastReloadedAt?: string;
  lastReloadError?: string;
}

export interface SessionResponse {
  user: User;
  csrfToken: string;
  expiresAt: string;
  capabilities: Capabilities;
  authMode: "local" | "oidc" | "token";
}

export interface AuthConfig {
  mode: "local" | "oidc" | "token";
  providerName?: string;
}

export interface EgressStatus {
  mode: "environment" | "explicit" | "direct";
  enabled: boolean;
  httpProxy?: string;
  httpsProxy?: string;
  noProxy?: string;
  credentialsConfigured: boolean;
  caConfigured: boolean;
  source: "bootstrap" | "runtime";
}

export interface EgressSettings {
  mode: "bootstrap" | "explicit" | "direct";
  effectiveMode: "environment" | "explicit" | "direct";
  enabled: boolean;
  httpProxy?: string;
  httpsProxy?: string;
  noProxy?: string;
  username?: string;
  credentialsConfigured: boolean;
  caConfigured: boolean;
  source: "bootstrap" | "runtime";
  revision?: string;
  updatedAt?: string;
  networkPolicy: EgressNetworkPolicyStatus;
}

export interface EgressNetworkPolicyStatus {
  enabled: boolean;
  mode: "disabled" | "helm" | "runtime";
  autoManage: boolean;
  canAutoManage: boolean;
  policyName?: string;
  helmPolicyName?: string;
  message?: string;
}

export interface EgressProxyTarget {
  kind: "http" | "https";
  url: string;
  host: string;
  port: number;
  hostname: boolean;
  addresses: string[];
  cidrs: string[];
  reachable: boolean;
  latencyMs?: number;
  error?: string;
  allowed: boolean;
  policySource?: string;
}

export interface EgressPreflight {
  status: "ok" | "warning" | "error";
  message: string;
  networkPolicy: EgressNetworkPolicyStatus;
  targets: EgressProxyTarget[];
  requiredIpBlocks: string[];
  requiredPorts: number[];
}

export interface EgressSettingsUpdate {
  mode: "bootstrap" | "explicit" | "direct";
  httpProxy: string;
  httpsProxy: string;
  noProxy: string;
  username: string;
  password?: string;
  clearCredentials: boolean;
  caPEM?: string;
  clearCA: boolean;
  revision?: string;
}

export interface SystemInfo {
  version: string;
  commit: string;
  buildDate: string;
  chartVersion: string;
  goVersion: string;
  clusterName: string;
  authMode: "local" | "oidc" | "token";
  readOnly: boolean;
  requestTimeout: string;
  egress: EgressStatus;
}

export type UpdateStatusValue = "disabled" | "current" | "update_available" | "unknown" | "error";

export interface UpdateStatus {
  enabled: boolean;
  status: UpdateStatusValue;
  currentVersion: string;
  latestVersion?: string;
  latestUrl?: string;
  publishedAt?: string;
  checkedAt?: string;
  notes?: string;
  message?: string;
  source?: string;
}

export interface ListMeta {
  total: number;
  totalKnown: boolean;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  nextCursor?: string;
  truncated?: boolean;
  warnings?: string[];
  sort?: string;
  order?: "asc" | "desc";
  filters?: Record<string, string>;
  namespace?: string;
  search?: string;
  kind?: string;
  status?: string;
  columns?: ResourceColumn[];
}

export interface ListResponse<T> {
  items: T[];
  meta: ListMeta;
}

export interface Problem {
  code: string;
  message: string;
  requestId?: string;
  fieldErrors?: Record<string, string>;
}

export type DiagnosisSeverity = "healthy" | "info" | "warning" | "critical";
export type DiagnosisCheckStatus = "pass" | "info" | "warning" | "critical" | "skipped";

export interface DiagnosisTarget {
  kind: string;
  namespace?: string;
  name: string;
  status?: string;
}

export interface DiagnosisCheck {
  id: string;
  label: string;
  status: DiagnosisCheckStatus;
  message: string;
}

export interface DiagnosisEvidence {
  label: string;
  value: string;
}

export interface DiagnosisRecommendation {
  label: string;
  description?: string;
  path?: string;
  command?: string;
}

export interface DiagnosisFinding {
  id: string;
  severity: DiagnosisSeverity;
  title: string;
  cause: string;
  evidence: DiagnosisEvidence[];
  recommendations: DiagnosisRecommendation[];
}

export interface DiagnosisRelated {
  kind: string;
  namespace?: string;
  name: string;
  status?: string;
  relationship: string;
  path?: string;
}

export interface Diagnosis {
  target: DiagnosisTarget;
  severity: DiagnosisSeverity;
  summary: string;
  generatedAt: string;
  checks: DiagnosisCheck[];
  findings: DiagnosisFinding[];
  related: DiagnosisRelated[];
  warnings: string[];
}

export interface Condition {
  type: string;
  status: string;
  reason?: string;
  message?: string;
  lastTransitionTime?: string;
}

export interface Taint {
  key: string;
  value?: string;
  effect: string;
  timeAdded?: string;
}

export interface ClusterInfo {
  name: string;
  version: string;
  platform?: string;
  cni?: string;
  status: string;
  metricsAvailable: boolean;
}

export interface OverviewCounts {
  nodes: number;
  readyNodes: number;
  pods: number;
  runningPods: number;
  workloads: number;
  namespaces: number;
  unhealthyPods: number;
  warningEvents: number;
}

export interface ClusterCapacity {
  cpuAllocatableMilli: number;
  memoryAllocatableBytes: number;
  podCapacity: number;
  cpuRequestsMilli: number;
  memoryRequestsBytes: number;
  cpuLimitsMilli: number;
  memoryLimitsBytes: number;
  cpuUsageMilli: number;
  memoryUsageBytes: number;
}

export interface EventItem {
  uid: string;
  namespace: string;
  type: string;
  reason: string;
  message: string;
  objectKind: string;
  objectName: string;
  count: number;
  firstSeen: string;
  lastSeen: string;
  source?: string;
}

export interface AuditRecord {
  id: number;
  timestamp: string;
  user: string;
  groups?: string[];
  action: string;
  resource: string;
  namespace?: string;
  name?: string;
  result: "success" | "failure" | "denied";
  requestId?: string;
  error?: string;
  details?: Record<string, unknown>;
}

export interface ClusterNodeCIDR {
  name: string;
  internalIP?: string;
  podCIDRs: string[];
}

export interface ClusterConfiguration {
  name: string;
  version: string;
  platform?: string;
  cni?: string;
  controlPlaneEndpoint?: string;
  podCIDR?: string;
  serviceCIDR?: string;
  dnsDomain?: string;
  kubernetesServiceIP?: string;
  dnsServiceIP?: string;
  source?: string;
  nodeCIDRs: ClusterNodeCIDR[];
  warnings?: string[];
}

export interface Overview {
  cluster: ClusterInfo;
  counts: OverviewCounts;
  capacity: ClusterCapacity;
  recentEvents: EventItem[];
  warnings?: string[];
}

export interface NodeSummary {
  name: string;
  status: string;
  roles: string[];
  internalIP: string;
  version: string;
  osImage: string;
  kernelVersion: string;
  containerRuntime: string;
  cpuCapacityMilli: number;
  memoryCapacityBytes: number;
  podCapacity: number;
  podCount: number;
  cpuRequestsMilli: number;
  memoryRequestsBytes: number;
  cpuUsageMilli?: number;
  memoryUsageBytes?: number;
  hasMetrics: boolean;
  unschedulable: boolean;
  createdAt: string;
}

export interface NodeDetail extends NodeSummary {
  resourceVersion: string;
  conditions: Condition[];
  taints: Taint[];
  labels: Record<string, string>;
  annotations: Record<string, string>;
  pods: PodSummary[];
}

export interface NodeLabelUpdate {
  labels: Record<string, string>;
  resourceVersion: string;
}

export interface NodeTaintUpdate {
  taints: Taint[];
  resourceVersion: string;
}

export interface NodeDrainOptions {
  ignoreDaemonSets: boolean;
  force: boolean;
  timeoutSeconds: number;
  confirmation: string;
}

export type NodeDrainAction = "evict" | "skip" | "block" | "blocked" | "failed" | "remaining";

export interface NodeDrainPod {
  name: string;
  namespace: string;
  status: string;
  ownerKind?: string;
  ownerName?: string;
  action: NodeDrainAction;
  reason?: string;
  pdbNames?: string[];
  evictionError?: string;
}

export interface NodeDrainPlan {
  node: string;
  unschedulable: boolean;
  pods: NodeDrainPod[];
  evictCount: number;
  skippedCount: number;
  warnings?: string[];
}

export interface NodeDrainResult {
  node: string;
  cordoned: boolean;
  pods: NodeDrainPod[];
  evictedCount: number;
  blockedCount: number;
  failedCount: number;
  skippedCount: number;
  warnings?: string[];
}

export interface NamespaceItem {
  name: string;
  status: string;
  resourceVersion?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  createdAt: string;
}

export interface NamespaceCreateInput {
  name: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
}

export interface ResourceQuota {
  name: string;
  hard: Record<string, string>;
  used: Record<string, string>;
  createdAt: string;
}

export interface LimitRangeItem {
  type: string;
  min: Record<string, string>;
  max: Record<string, string>;
  default: Record<string, string>;
  defaultRequest: Record<string, string>;
}

export interface LimitRange {
  name: string;
  limits: LimitRangeItem[];
  createdAt: string;
}

export interface NamespaceDetail extends NamespaceItem {
  resourceQuotas: ResourceQuota[];
  limitRanges: LimitRange[];
}

export interface WorkloadSummary {
  kind: string;
  name: string;
  namespace: string;
  resourceVersion?: string;
  status: string;
  ready: string;
  desired: number;
  restarts: number;
  images: string[];
  createdAt: string;
  labels?: Record<string, string>;
}

export interface WorkloadDetail extends WorkloadSummary {
  conditions: Condition[];
  selector: Record<string, string>;
  pods: PodSummary[];
  volumes: WorkloadVolume[];
  containers: WorkloadContainer[];
  initContainers?: WorkloadContainer[];
  rollout?: WorkloadRolloutStatus;
  replicaSets?: WorkloadReplicaSet[];
  batch?: WorkloadBatchStatus;
}

export interface WorkloadRolloutStatus {
  paused: boolean;
  strategy: string;
  maxSurge?: string;
  maxUnavailable?: string;
  partition?: number;
  observedGeneration: number;
  updatedReplicas: number;
  readyReplicas: number;
  availableReplicas: number;
  unavailableReplicas: number;
}

export interface WorkloadReplicaSet {
  name: string;
  revision: number;
  current: boolean;
  desired: number;
  ready: number;
  available: number;
  images: string[];
  createdAt: string;
}

export interface WorkloadBatchStatus {
  active: number;
  succeeded: number;
  failed: number;
  completions?: number;
  parallelism?: number;
  backoffLimit?: number;
  activeDeadlineSeconds?: number;
  ttlSecondsAfterFinished?: number;
  lastScheduleTime?: string;
  lastSuccessfulTime?: string;
  failureReason?: string;
  failureMessage?: string;
  activeJobs?: WorkloadActiveJob[];
}

export interface WorkloadActiveJob {
  name: string;
  status: string;
  succeeded: number;
  failed: number;
  startTime?: string;
  completionTime?: string;
}

export interface WorkloadRevision {
  kind: string;
  name: string;
  revision: number;
  current: boolean;
  changeCause?: string;
  status: string;
  replicas: number;
  readyReplicas: number;
  images: string[];
  template?: string;
  createdAt: string;
}

export interface WorkloadContainer {
  name: string;
  image: string;
  ports: WorkloadContainerPort[];
  resources: WorkloadContainerResources;
  env: WorkloadEnvVar[];
  volumeMounts: WorkloadVolumeMount[];
  livenessProbe?: WorkloadProbe;
  readinessProbe?: WorkloadProbe;
  startupProbe?: WorkloadProbe;
}

export interface WorkloadContainerPort {
  name?: string;
  containerPort: number;
  protocol: string;
}

export interface WorkloadContainerResources {
  cpuRequestMilli: number;
  cpuLimitMilli: number;
  memoryRequestBytes: number;
  memoryLimitBytes: number;
}

export interface WorkloadEnvValueFrom {
  kind: "configMapKeyRef" | "secretKeyRef" | "fieldRef" | "resourceFieldRef";
  name?: string;
  key?: string;
  optional?: boolean;
}

export interface WorkloadEnvVar {
  name: string;
  value: string;
  valueFrom?: WorkloadEnvValueFrom;
}

export interface WorkloadVolumeMount {
  name: string;
  mountPath: string;
  subPath?: string;
  readOnly: boolean;
}

export interface WorkloadVolume {
  name: string;
  type: string;
  source: string;
  readOnly: boolean;
}

export interface WorkloadProbe {
  type: "httpGet" | "tcpSocket" | "exec" | "grpc";
  path?: string;
  host?: string;
  scheme?: "HTTP" | "HTTPS";
  port?: string;
  service?: string;
  command: string[];
  initialDelaySeconds: number;
  periodSeconds: number;
  timeoutSeconds: number;
  successThreshold: number;
  failureThreshold: number;
}

export interface WorkloadContainerConfigUpdateInput {
  env: WorkloadEnvVar[];
  volumeMounts: WorkloadVolumeMount[];
  livenessProbe?: WorkloadProbe;
  readinessProbe?: WorkloadProbe;
  startupProbe?: WorkloadProbe;
  resourceVersion?: string;
}

export interface WorkloadImageUpdateInput {
  containerName: string;
  image: string;
  registryId?: string;
  resourceVersion?: string;
}

export interface WorkloadPodTemplate {
  kind: string;
  namespace: string;
  name: string;
  resourceVersion?: string;
  template: Record<string, unknown>;
  yaml: string;
  selector?: Record<string, string>;
  protectedLabels?: string[];
  editable: boolean;
  restrictions?: string[];
  warnings?: string[];
}

export interface WorkloadPodTemplateUpdateInput {
  resourceVersion?: string;
  template: Record<string, unknown>;
  changeCause?: string;
  source?: "form" | "yaml";
  dryRun?: boolean;
  acknowledgeRisks?: boolean;
}

export interface WorkloadTemplateDiff {
  path: string;
  before?: unknown;
  after?: unknown;
}

export interface WorkloadTemplateRollout {
  effect: "none" | "rollingUpdate" | "futureJobs";
  message: string;
}

export interface WorkloadPodTemplateResult extends WorkloadPodTemplate {
  changed: boolean;
  diff: WorkloadTemplateDiff[];
  rollout: WorkloadTemplateRollout;
  newWarnings?: string[];
}

export interface WorkloadContainerRuntime {
  pods: number;
  running: number;
  ready: number;
  terminated: number;
  restarts: number;
  metricsAvailable: boolean;
  cpuUsageMilli?: number;
  memoryUsageBytes?: number;
}

export interface WorkloadContainerInstance {
  pod: string;
  namespace: string;
  node?: string;
  job?: string;
  image: string;
  state: string;
  reason?: string;
  message?: string;
  ready: boolean;
  restartCount: number;
  startedAt?: string;
  metricsAvailable: boolean;
  cpuUsageMilli?: number;
  memoryUsageBytes?: number;
}

export interface WorkloadContainerState extends WorkloadContainer {
  type: "container" | "initContainer" | "sidecar";
  init: boolean;
  sidecar: boolean;
  runtime: WorkloadContainerRuntime;
  instances: WorkloadContainerInstance[];
}

export interface WorkloadContainerInventory {
  kind: string;
  namespace: string;
  name: string;
  resourceVersion?: string;
  selector?: Record<string, string>;
  containers: WorkloadContainerState[];
  templateEditable: boolean;
  metricsAvailable: boolean;
  warnings?: string[];
  refreshedAt: string;
}

export interface CronJobSuspendInput {
  suspend: boolean;
  resourceVersion?: string;
}

export interface WorkloadRollbackInput {
  revision: number;
}

export interface DeploymentEnvVar {
  name: string;
  value: string;
}

export type WorkloadCreateKind = "deployment" | "statefulset" | "daemonset" | "job" | "cronjob";

export interface WorkloadContainerSecurityContext {
  runAsUser?: number;
  runAsGroup?: number;
  runAsNonRoot?: boolean;
  readOnlyRootFilesystem?: boolean;
  allowPrivilegeEscalation?: boolean;
  capabilitiesAdd?: string[];
  capabilitiesDrop?: string[];
}

export interface WorkloadPodSecurityContext {
  runAsUser?: number;
  runAsGroup?: number;
  fsGroup?: number;
  runAsNonRoot?: boolean;
  seccompProfile?: "RuntimeDefault" | "Localhost" | "Unconfined";
}

export interface WorkloadContainerSpec {
  name?: string;
  image: string;
  registryId?: string;
  containerPort?: number;
  cpuRequestMilli?: number;
  cpuLimitMilli?: number;
  memoryRequestBytes?: number;
  memoryLimitBytes?: number;
  env?: WorkloadEnvVar[];
  command?: string[];
  args?: string[];
  securityContext?: WorkloadContainerSecurityContext;
  volumeMounts?: WorkloadVolumeMount[];
  livenessProbe?: WorkloadProbe;
  readinessProbe?: WorkloadProbe;
  startupProbe?: WorkloadProbe;
}

export interface WorkloadVolumeSpec {
  name: string;
  type: "configMap" | "secret" | "persistentVolumeClaim";
  source: string;
  optional?: boolean;
}

export interface WorkloadToleration {
  key?: string;
  operator?: "Equal" | "Exists";
  value?: string;
  effect?: "" | "NoSchedule" | "PreferNoSchedule" | "NoExecute";
  tolerationSeconds?: number;
}

export interface WorkloadNodeSelectorRequirement {
  key: string;
  operator: "In" | "NotIn" | "Exists" | "DoesNotExist";
  values?: string[];
}

export interface WorkloadTopologySpreadConstraint {
  maxSkew: number;
  topologyKey: string;
  whenUnsatisfiable: "DoNotSchedule" | "ScheduleAnyway";
}

export interface WorkloadCreateInput {
  kind: WorkloadCreateKind;
  name: string;
  namespace: string;
  replicas?: number;
  serviceName?: string;
  schedule?: string;
  concurrencyPolicy?: "Allow" | "Forbid" | "Replace";
  suspend?: boolean;
  containerName?: string;
  image?: string;
  registryId?: string;
  containerPort?: number;
  cpuRequestMilli?: number;
  cpuLimitMilli?: number;
  memoryRequestBytes?: number;
  memoryLimitBytes?: number;
  env?: DeploymentEnvVar[];
  imagePullSecrets?: string[];
  labels?: Record<string, string>;
  containers?: WorkloadContainerSpec[];
  initContainers?: WorkloadContainerSpec[];
  volumes?: WorkloadVolumeSpec[];
  command?: string[];
  args?: string[];
  nodeSelector?: Record<string, string>;
  tolerations?: WorkloadToleration[];
  nodeAffinity?: WorkloadNodeSelectorRequirement[];
  topologySpreadConstraints?: WorkloadTopologySpreadConstraint[];
  priorityClassName?: string;
  serviceAccountName?: string;
  podSecurityContext?: WorkloadPodSecurityContext;
  runtimeClassName?: string;
  terminationGracePeriodSeconds?: number;
  jobCompletions?: number;
  jobParallelism?: number;
  jobBackoffLimit?: number;
  jobActiveDeadlineSeconds?: number;
  jobTtlSecondsAfterFinished?: number;
}

export type DeploymentCreateInput = WorkloadCreateInput;

export interface DeploymentPreview {
  yaml: string;
}

export interface WorkloadRolloutInput {
  paused?: boolean;
  maxSurge?: string;
  maxUnavailable?: string;
  partition?: number;
  resourceVersion?: string;
}

export interface CronJobRunInput {
  containerName?: string;
  command?: string[];
  args?: string[];
}

export type AuditExportFormat = "csv" | "json";

export interface AuditExportParams {
  namespace?: string;
  q?: string;
  action?: string;
  result?: string;
  format: AuditExportFormat;
}

export interface ContainerRegistryCapabilities {
  catalog: boolean;
  tags: boolean;
}

export interface ContainerRegistryTest {
  ok: boolean;
  message?: string;
  testedAt: string;
  capabilities: ContainerRegistryCapabilities;
}

export interface ContainerRegistry {
  id: string;
  name: string;
  endpoint: string;
  repositoryPrefix?: string;
  authType: "anonymous" | "basic" | "bearer";
  hasCredentials: boolean;
  hasCustomCa: boolean;
  insecureSkipTlsVerify: boolean;
  pullSecretName?: string;
  default: boolean;
  capabilities: ContainerRegistryCapabilities;
  lastTest?: ContainerRegistryTest;
  createdAt: string;
  updatedAt: string;
  revision?: string;
}

export interface ContainerRegistryCredentialsInput {
  username?: string;
  password?: string;
  token?: string;
  caPem?: string;
}

export interface ContainerRegistryUpsertInput {
  name: string;
  endpoint: string;
  repositoryPrefix?: string;
  authType: "anonymous" | "basic" | "bearer";
  credentials?: ContainerRegistryCredentialsInput;
  clearCredentials?: boolean;
  insecureSkipTlsVerify?: boolean;
  pullSecretName?: string;
  default?: boolean;
  revision?: string;
}

export interface ContainerRegistryRepository {
  name: string;
  image: string;
}

export interface ContainerRegistryTag {
  name: string;
  image: string;
}

export interface ImageReferenceResolution {
  image: string;
  explicitRegistry: boolean;
  registryId?: string;
  registryName?: string;
  registryEndpoint?: string;
  repository?: string;
  tag?: string;
  digest?: string;
  matched: boolean;
}

export interface ContainerInfo {
  name: string;
  image: string;
  ports?: ContainerPort[];
  init?: boolean;
  ephemeral?: boolean;
  ready: boolean;
  restartCount: number;
  state: string;
  reason?: string;
  cpuRequestMilli: number;
  cpuLimitMilli: number;
  memoryRequestBytes: number;
  memoryLimitBytes: number;
}

export interface ContainerPort {
  name?: string;
  protocol: string;
  port: number;
}

export interface PortForwardSession {
  id: string;
  namespace: string;
  pod: string;
  service?: string;
  port: number;
  path: string;
  createdAt: string;
  expiresAt: string;
  ports?: PortForwardPort[];
}

export interface PortForwardSessionList {
  items: PortForwardSession[];
}

export interface PortForwardPort {
  id: string;
  namespace: string;
  pod: string;
  service?: string;
  requestedPort: number;
  port: number;
  protocol: "TCP";
  path: string;
  expiresAt: string;
}

export interface PortForwardCreateInput {
  port?: number;
  ports?: number[];
  pod?: string;
}

export interface PodSummary {
  name: string;
  namespace: string;
  status: string;
  ready: string;
  restarts: number;
  ip: string;
  node: string;
  ownerKind?: string;
  ownerName?: string;
  createdAt: string;
  labels?: Record<string, string>;
  cpuUsageMilli?: number;
  memoryUsageBytes?: number;
  hasMetrics: boolean;
}

export interface PodDetail extends PodSummary {
  containers: ContainerInfo[];
  conditions: Condition[];
  qosClass: string;
  serviceAccount: string;
}

export interface PodEphemeralContainerInput {
  image: string;
  targetContainerName?: string;
  shell?: "sh" | "bash" | "ash";
}

export interface PodEphemeralContainerResult {
  name: string;
  status: string;
}

export interface HelmReleaseSummary {
  name: string;
  namespace: string;
  chart: string;
  chartVersion: string;
  appVersion?: string;
  revision: number;
  status: string;
  description?: string;
  updatedAt?: string;
}

export interface HelmReleaseDiff {
  namespace: string;
  name: string;
  from: HelmReleaseSummary;
  to: HelmReleaseSummary;
  valuesDiff: string;
  manifestDiff: string;
  warnings?: string[];
}

export interface HelmReleaseRollbackInput {
  targetRevision: number;
  confirmation: string;
}

export interface HelmReleaseRollbackResult {
  namespace: string;
  name: string;
  targetRevision: number;
  revision: number;
  appliedObjects: number;
  warnings?: string[];
}

export interface HelmReleaseUpgradeRequest {
  values: string;
  confirmation?: string;
  currentRevision?: number;
  options?: HelmExecutionOptionsInput;
  idempotencyKey?: string;
}

export interface HelmReleaseUpgradePreview {
  namespace: string;
  name: string;
  currentRevision: number;
  nextRevision: number;
  valuesDiff: string;
  manifestDiff: string;
  warnings?: string[];
}

export interface HelmReleaseTestHook {
  name: string;
  kind: string;
  path?: string;
  status: string;
  message?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface HelmReleaseTestResult {
  namespace: string;
  name: string;
  revision: number;
  status: "succeeded" | "failed" | string;
  message?: string;
  hooks: HelmReleaseTestHook[];
  logs?: string;
  warnings?: string[];
  startedAt: string;
  finishedAt: string;
}

export interface HelmRepositorySync {
  ok: boolean;
  message: string;
  chartCount: number;
  trigger?: "create" | "update" | "manual" | "scheduled";
  attempt?: number;
  durationMs?: number;
  syncedAt: string;
}

export interface HelmRepository {
  id: string;
  name: string;
  url: string;
  description?: string;
  default: boolean;
  enabled: boolean;
  syncEnabled: boolean;
  syncIntervalSeconds: number;
  syncFailureCount?: number;
  insecureSkipTLSVerify: boolean;
  authType: "anonymous" | "basic" | "bearer";
  hasCredentials: boolean;
  hasCustomCA: boolean;
  lastSync?: HelmRepositorySync;
  syncHistory?: HelmRepositorySync[];
  nextSyncAt?: string;
  chartCount: number;
  revision?: string;
  supplyChain?: HelmSupplyChainPolicy;
  createdAt: string;
  updatedAt: string;
}

export interface HelmSupplyChainIdentity {
  issuer?: string;
  subject?: string;
  issuerRegExp?: string;
  subjectRegExp?: string;
}

export interface HelmSupplyChainPolicy {
  mode: "disabled" | "key" | "keyless";
  publicKeys?: string[];
  identities?: HelmSupplyChainIdentity[];
  requireAttestation: boolean;
  attestationPredicateType?: string;
}

export interface HelmSupplyChainStatus {
  policy: "disabled" | "key" | "keyless";
  verified: boolean;
  signatureVerified: boolean;
  attestationVerified: boolean;
  reference?: string;
  manifestDigest?: string;
  chartDigest?: string;
  signer?: string;
  issuer?: string;
  subject?: string;
  keyFingerprint?: string;
  verifiedAt?: string;
  message?: string;
}

export interface HelmRepositoryUpsertInput {
  name: string;
  url: string;
  description?: string;
  default: boolean;
  enabled?: boolean;
  syncEnabled?: boolean;
  syncIntervalSeconds?: number;
  insecureSkipTLSVerify?: boolean;
  authType?: "anonymous" | "basic" | "bearer";
  username?: string;
  password?: string;
  token?: string;
  caPEM?: string;
  clearCredentials?: boolean;
  revision?: string;
  supplyChain?: HelmSupplyChainPolicy;
}

export interface HelmCacheStats {
  root: string;
  limitBytes: number;
  totalBytes: number;
  indexBytes: number;
  packageBytes: number;
  indexCount: number;
  packageCount: number;
  oldestAt?: string;
  newestAt?: string;
}

export interface HelmCacheCleanupResult {
  deletedFiles: number;
  freedBytes: number;
  stats: HelmCacheStats;
}

export interface HelmChartSummary {
  repositoryId: string;
  repositoryName: string;
  name: string;
  version: string;
  appVersion?: string;
  description?: string;
  icon?: string;
  deprecated: boolean;
  digest?: string;
  createdAt?: string;
  keywords?: string[];
}

export interface HelmChartVersion {
  version: string;
  appVersion?: string;
  digest?: string;
  createdAt?: string;
  deprecated: boolean;
  urls?: string[];
}

export interface HelmChartDetail extends HelmChartSummary {
  home?: string;
  sources?: string[];
  maintainers?: Array<{ name: string; email?: string; url?: string }>;
  readme?: string;
  values: string;
  schema?: string;
  dependencies?: Array<{ name: string; version: string; repository?: string; condition?: string; alias?: string }>;
  versions: HelmChartVersion[];
  warnings?: string[];
  supplyChain?: HelmSupplyChainStatus;
}

export interface HelmChartPlanInput {
  repositoryId: string;
  chartName: string;
  version: string;
  digest?: string;
  mode: "install" | "upgrade";
  namespace: string;
  releaseName: string;
  values?: string;
  options?: HelmExecutionOptionsInput;
}

export interface HelmExecutionOptionsInput {
  timeoutSeconds?: number;
  wait?: boolean;
  waitForJobs?: boolean;
  atomic?: boolean;
  cleanupOnFail?: boolean;
  maxHistory?: number;
  createNamespace?: boolean;
  disableHooks?: boolean;
  skipCRDs?: boolean;
  keepHistory?: boolean;
}

export interface HelmExecutionOptions {
  timeoutSeconds: number;
  wait: boolean;
  waitForJobs: boolean;
  atomic: boolean;
  cleanupOnFail: boolean;
  maxHistory: number;
  createNamespace: boolean;
  disableHooks: boolean;
  skipCRDs: boolean;
  keepHistory: boolean;
}

export interface HelmChartPlanResource {
  apiVersion: string;
  kind: string;
  namespace?: string;
  name: string;
  hook: boolean;
  crd: boolean;
  action: "create" | "update" | "delete";
  apiGroup?: string;
  resource: string;
  exists: boolean;
}

export interface HelmChartPlan {
  action: "install" | "upgrade";
  repositoryId: string;
  repositoryName: string;
  chartName: string;
  chartVersion: string;
  appVersion?: string;
  digest: string;
  namespace: string;
  releaseName: string;
  currentRevision?: number;
  manifest: string;
  values: string;
  resources: HelmChartPlanResource[];
  hookCount: number;
  crdCount: number;
  warnings?: string[];
  planDigest: string;
  options: HelmExecutionOptions;
  supplyChain?: HelmSupplyChainStatus;
}

export interface HelmChartOperationInput extends HelmChartPlanInput {
  planDigest: string;
  confirmation: string;
  idempotencyKey?: string;
}

export interface HelmChartOperation {
  id: string;
  type: "install" | "upgrade" | "uninstall" | "rollback";
  status: "pending" | "running" | "success" | "failed" | "cancelled";
  message?: string;
  repositoryId?: string;
  chartName?: string;
  chartVersion?: string;
  digest?: string;
  namespace: string;
  releaseName: string;
  revision?: number;
  resources?: HelmOperationResource[];
  warnings?: string[];
  options?: HelmExecutionOptions;
  startedAt: string;
  finishedAt?: string;
  heartbeatAt?: string;
  cancelRequested?: boolean;
  idempotencyKey?: string;
  requestDigest?: string;
}

export interface HelmOperationResource {
  apiVersion: string;
  kind: string;
  namespace?: string;
  name: string;
  hook: boolean;
  crd: boolean;
  action: "create" | "update" | "delete";
  apiGroup?: string;
  resource: string;
  status: "pending" | "waiting" | "ready" | "failed" | "created" | "unknown";
  message?: string;
}

export interface HelmChartUninstallInput {
  namespace: string;
  releaseName: string;
  confirmation: string;
  options?: HelmExecutionOptionsInput;
  idempotencyKey?: string;
}

export interface HelmChartRollbackInput extends HelmChartUninstallInput {
  targetRevision: number;
}

export interface HelmReleaseDetail extends HelmReleaseSummary {
  firstDeployed?: string;
  lastDeployed?: string;
  notes?: string;
  values: string;
  manifest: string;
  history: HelmReleaseSummary[];
  warnings?: string[];
}

export interface ServicePort {
  name?: string;
  protocol: string;
  port: number;
  targetPort: string;
  nodePort?: number;
}

export interface ServiceSummary {
  name: string;
  namespace: string;
  resourceVersion?: string;
  type: string;
  headless: boolean;
  clusterIP: string;
  externalIP: string;
  ports: ServicePort[];
  selector?: Record<string, string>;
  endpointCount: number;
  createdAt: string;
}

export interface ServicePortInput {
  name?: string;
  protocol?: string;
  port: number;
  targetPort?: string;
}

export interface ServiceCreateInput {
  name: string;
  namespace: string;
  type: string;
  headless?: boolean;
  selector: Record<string, string>;
  ports: ServicePortInput[];
}

export interface ServiceUpdateInput {
  type: string;
  headless?: boolean;
  selector: Record<string, string>;
  ports: ServicePortInput[];
  resourceVersion?: string;
}

export interface ServiceEndpoint {
  addresses: string[];
  ready: boolean;
  targetKind?: string;
  targetName?: string;
  targetNamespace?: string;
  nodeName?: string;
}

export interface ServiceDetail extends ServiceSummary {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  externalName?: string;
  sessionAffinity: string;
  ipFamilies: string[];
  ipFamilyPolicy?: string;
  loadBalancerClass?: string;
  endpoints: ServiceEndpoint[];
}

export interface IngressPath {
  host: string;
  path: string;
  pathType: string;
  service: string;
  port: string;
  targetStatus: "Ready" | "NoReadyEndpoints" | "ServiceNotFound" | "PortNotFound" | "Unknown";
}

export interface IngressSummary {
  name: string;
  namespace: string;
  resourceVersion?: string;
  class: string;
  paths: IngressPath[];
  tlsHosts?: string[];
  createdAt: string;
}

export interface IngressTLS {
  hosts: string[];
  secretName?: string;
}

export interface IngressDetail extends IngressSummary {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  defaultBackend?: IngressPath;
  tls?: IngressTLS[];
}

export interface IngressClassSummary {
  name: string;
  controller: string;
  default: boolean;
  createdAt: string;
}

export interface GatewayAPIAddress {
  type: string;
  value: string;
}

export interface GatewayAPIListener {
  name: string;
  protocol: string;
  port: number;
  hostname?: string;
  tlsMode?: string;
  allowedRoutes?: string;
  conditions?: Condition[];
}

export interface GatewayClassSummary {
  name: string;
  controller: string;
  status: string;
  conditions?: Condition[];
  createdAt: string;
  resourceVersion?: string;
  apiVersion: string;
  resource: string;
}

export interface GatewaySummary {
  name: string;
  namespace: string;
  className: string;
  addresses?: GatewayAPIAddress[];
  listeners?: GatewayAPIListener[];
  conditions?: Condition[];
  status: string;
  createdAt: string;
  resourceVersion?: string;
  apiVersion: string;
  resource: string;
}

export interface GatewayParentReference {
  group?: string;
  kind?: string;
  namespace?: string;
  name: string;
  sectionName?: string;
  port?: number;
}

export interface GatewayRouteBackend {
  group?: string;
  kind?: string;
  namespace?: string;
  name: string;
  port?: string;
  weight?: number;
}

export interface GatewayRouteMatch {
  path?: string;
  pathType?: string;
  method?: string;
  headers?: string[];
  query?: string[];
}

export interface GatewayRouteRule {
  matches?: GatewayRouteMatch[];
  filters?: string[];
  backends?: GatewayRouteBackend[];
}

export interface GatewayRouteSummary {
  kind: string;
  name: string;
  namespace: string;
  hostnames?: string[];
  parentRefs?: GatewayParentReference[];
  rules?: GatewayRouteRule[];
  conditions?: Condition[];
  status: string;
  createdAt: string;
  resourceVersion?: string;
  apiVersion: string;
  resource: string;
}

export interface GatewayAPIOverview {
  available: boolean;
  version?: string;
  warnings?: string[];
  classes: GatewayClassSummary[];
  gateways: GatewaySummary[];
  routes: GatewayRouteSummary[];
  generatedAt: string;
}

export interface LabelSelectorRequirement {
  key: string;
  operator: string;
  values?: string[];
}

export interface NetworkPolicyIPBlock {
  cidr: string;
  except?: string[];
}

export interface NetworkPolicyPeer {
  podSelector?: Record<string, string>;
  podSelectorExpressions?: LabelSelectorRequirement[];
  namespaceSelector?: Record<string, string>;
  namespaceSelectorExpressions?: LabelSelectorRequirement[];
  ipBlock?: NetworkPolicyIPBlock;
}

export interface NetworkPolicyPort {
  protocol: string;
  port?: string;
  endPort?: number;
}

export interface NetworkPolicyRule {
  peers?: NetworkPolicyPeer[];
  ports?: NetworkPolicyPort[];
}

export interface NetworkPolicySummary {
  name: string;
  namespace: string;
  podSelector: Record<string, string>;
  podSelectorExpressions?: LabelSelectorRequirement[];
  policyTypes: string[];
  ingress: NetworkPolicyRule[];
  egress: NetworkPolicyRule[];
  matchedPods: number;
  warnings?: string[];
  resourceVersion?: string;
  createdAt: string;
  apiVersion: string;
  resource: string;
}

export interface NetworkPolicyOverview {
  items: NetworkPolicySummary[];
  warnings?: string[];
  generatedAt: string;
}

export interface ConnectivityRequest {
  sourceNamespace: string;
  sourcePod: string;
  destinationNamespace: string;
  destinationService: string;
  port: number;
  protocol: string;
}

export interface ConnectivitySource {
  name: string;
  namespace: string;
  ip?: string;
  labels?: Record<string, string>;
  status?: string;
}

export interface ConnectivityDestination {
  name: string;
  namespace: string;
  type: string;
  clusterIP: string;
  headless: boolean;
  externalName?: string;
  selector?: Record<string, string>;
}

export interface ConnectivityDNS {
  name: string;
  clusterIP?: string;
  externalName?: string;
  headless: boolean;
  explanation: string;
}

export interface ConnectivityPortMapping {
  servicePort: number;
  targetPort: string;
  protocol: string;
}

export interface ConnectivityCheck {
  id: string;
  label: string;
  status: string;
  message: string;
}

export interface ConnectivityPolicyDecision {
  name: string;
  namespace: string;
  direction: string;
  selected: boolean;
  allowed: boolean;
  reason: string;
}

export interface ConnectivityEndpoint {
  pod?: string;
  podIP?: string;
  ready: boolean;
  egressAllowed?: boolean;
  ingressAllowed?: boolean;
  allowed: string;
  reasons?: string[];
}

export type ConnectivityVerdict = "allowed" | "degraded" | "blocked" | "unknown";

export interface ConnectivityDiagnosis {
  verdict: ConnectivityVerdict;
  summary: string;
  source: ConnectivitySource;
  destination: ConnectivityDestination;
  dns: ConnectivityDNS;
  port: ConnectivityPortMapping;
  endpoints: ConnectivityEndpoint[];
  checks: ConnectivityCheck[];
  egressPolicies: ConnectivityPolicyDecision[];
  ingressPolicies: ConnectivityPolicyDecision[];
  findings: DiagnosisFinding[];
  warnings?: string[];
  generatedAt: string;
}

export interface IngressPathInput {
  host?: string;
  path: string;
  pathType?: string;
  service: string;
  port: string;
}

export interface IngressCreateInput {
  name: string;
  namespace: string;
  class?: string;
  paths: IngressPathInput[];
  tls?: IngressTLS[];
  annotations?: Record<string, string>;
}

export interface IngressUpdateInput {
  class?: string;
  paths: IngressPathInput[];
  tls?: IngressTLS[];
  annotations?: Record<string, string>;
  resourceVersion?: string;
}

export interface ConfigMapSummary {
  name: string;
  namespace: string;
  resourceVersion?: string;
  keys: string[];
  dataBytes: number;
  createdAt: string;
}

export interface ConfigMapDetail extends ConfigMapSummary {
  data: Record<string, string>;
}

export interface ConfigMapCreateInput {
  name: string;
  namespace: string;
  data: Record<string, string>;
  annotations?: Record<string, string>;
}

export interface ConfigMapUpdateInput {
  data: Record<string, string>;
  annotations?: Record<string, string>;
  resourceVersion?: string;
}

export interface SecretKey {
  key: string;
  size: number;
}

export interface SecretSummary {
  name: string;
  namespace: string;
  resourceVersion?: string;
  type: string;
  keys: SecretKey[];
  createdAt: string;
}

export interface SecretReveal extends SecretSummary {
  data: Record<string, string>;
}

export interface SecretWriteInput {
  name?: string;
  namespace?: string;
  type: string;
  data: Record<string, string>;
  annotations?: Record<string, string>;
  resourceVersion?: string;
}

export interface StorageClass {
  name: string;
  resourceVersion?: string;
  provisioner: string;
  reclaimPolicy: string;
  volumeBinding: string;
  allowVolumeExpansion?: boolean;
  default: boolean;
  createdAt: string;
}

export interface StorageClassDetail extends StorageClass {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  parameters?: Record<string, string>;
  mountOptions?: string[];
  allowVolumeExpansion: boolean;
}

export interface StorageClassWriteInput {
  name?: string;
  provisioner: string;
  reclaimPolicy: string;
  volumeBinding: string;
  allowVolumeExpansion: boolean;
  default: boolean;
  parameters?: Record<string, string>;
  mountOptions?: string[];
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  resourceVersion?: string;
}

export interface PersistentVolume {
  name: string;
  resourceVersion?: string;
  capacityBytes: number;
  accessModes: string[];
  reclaimPolicy: string;
  status: string;
  claim?: string;
  storageClass: string;
  volumeMode?: string;
  impact?: StorageImpact;
  createdAt: string;
}

export interface PersistentVolumeDetail extends PersistentVolume {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  volumeMode: string;
  mountOptions?: string[];
  claimNamespace?: string;
  claimName?: string;
  csiDriver?: string;
  source?: PersistentVolumeSource;
}

export interface PersistentVolumeSource {
  type: "CSI";
  csiDriver?: string;
  csiVolumeHandle?: string;
  csiFsType?: string;
  csiReadOnly?: boolean;
}

export interface PersistentVolumeCreateInput {
  name: string;
  capacityBytes: number;
  accessModes: string[];
  reclaimPolicy: string;
  volumeMode?: string;
  storageClass?: string;
  mountOptions?: string[];
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  csi: {
    driver: string;
    volumeHandle: string;
    fsType?: string;
    readOnly?: boolean;
  };
}

export interface PersistentVolumeUpdateInput {
  capacityBytes: number;
  reclaimPolicy: string;
  mountOptions?: string[];
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  resourceVersion: string;
}

export interface PersistentVolumeClaim {
  name: string;
  namespace: string;
  resourceVersion?: string;
  status: string;
  volumeName?: string;
  capacityBytes: number;
  accessModes: string[];
  storageClass: string;
  createdAt: string;
}

export interface PersistentVolumeClaimDetail extends PersistentVolumeClaim {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  volumeMode: string;
  requestedCapacityBytes: number;
  conditions: Condition[];
  storageClassAvailable?: boolean;
  allowVolumeExpansion?: boolean;
  expansionStatus?: "ready" | "expanding" | "blocked";
  expansionMessage?: string;
  impact?: StorageImpact;
}

export interface PersistentVolumeClaimCreateInput {
  name: string;
  namespace: string;
  storageClass?: string;
  accessModes: string[];
  requestedCapacityBytes: number;
  volumeMode?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  snapshotName?: string;
}

export interface PersistentVolumeClaimUpdateInput {
  requestedCapacityBytes: number;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  resourceVersion?: string;
}

export interface StorageMount {
  pod: string;
  namespace: string;
  workloadKind?: string;
  workloadName?: string;
  containers: string[];
  mountPaths: string[];
}

export interface StorageImpact {
  mounts: StorageMount[];
  mountCount: number;
  volumeSnapshotCount: number;
  warnings?: string[];
}

export interface VolumeSnapshot {
  name: string;
  namespace: string;
  resourceVersion?: string;
  sourcePvc: string;
  volumeSnapshotClassName?: string;
  volumeSnapshotContent?: string;
  status: "Ready" | "Pending" | "Error";
  readyToUse: boolean;
  restoreSizeBytes?: number;
  errorMessage?: string;
  creationTime?: string;
  createdAt: string;
}

export interface VolumeSnapshotCreateInput {
  name: string;
  namespace: string;
  sourcePvc: string;
  volumeSnapshotClassName?: string;
}

export interface VolumeSnapshotFeature {
  available: boolean;
  apiVersion?: string;
  reason?: string;
  classes: string[];
  defaultClass?: string;
}

export interface YAMLResource {
  kind: string;
  namespace?: string;
  name: string;
  yaml: string;
}

export interface ResourceDescriptor {
  group: string;
  version: string;
  resource: string;
  kind: string;
  singularName?: string;
  namespaced: boolean;
  preferred?: boolean;
  verbs: string[];
  subresources?: string[];
  shortNames?: string[];
  categories?: string[];
}

export interface ResourceColumn {
  name: string;
  type: string;
  format?: string;
  description?: string;
}

export interface ResourceDiscovery {
  items: ResourceDescriptor[];
  warnings?: string[];
}

export interface ResourceSchema {
  group: string;
  version: string;
  resource: string;
  kind: string;
  source: "openapi-v2" | "unavailable";
  schema: Record<string, unknown>;
  definitions?: Record<string, Record<string, unknown>>;
  warnings?: string[];
}

export interface ResourceReference {
  group: string;
  version: string;
  resource: string;
}

export interface GenericResourceSummary {
  apiVersion: string;
  kind: string;
  resource?: string;
  name: string;
  namespace?: string;
  uid?: string;
  resourceVersion?: string;
  createdAt?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  cells?: Record<string, unknown>;
}

export interface GenericResourceSearch {
  items: GenericResourceSummary[];
  warnings?: string[];
  truncated?: boolean;
}

export interface GenericResourceDetail extends GenericResourceSummary {
  object: Record<string, unknown>;
  yaml: string;
  redacted?: boolean;
  warnings?: string[];
}

export interface ResourceRelation {
  apiVersion: string;
  kind: string;
  resource?: string;
  name: string;
  namespace?: string;
  relationship: string;
  direction: "upstream" | "downstream" | "related";
  status?: string;
}

export interface ResourceRelations {
  items: ResourceRelation[];
  warnings?: string[];
}

export interface RecentResourcePreference {
  path: string;
  title: string;
  subtitle: string;
  kind?: string;
  namespace?: string;
  visitedAt: number;
}

export interface SavedResourceViewPreference {
  id: string;
  name: string;
  q?: string;
  namespace?: string;
  hiddenColumns?: string[];
  createdAt: number;
}

export interface UserPreferences {
  locale?: "en" | "zh-CN";
  favorites?: string[];
  recent?: RecentResourcePreference[];
  savedViews?: Record<string, SavedResourceViewPreference[]>;
  hiddenColumns?: Record<string, string[]>;
  updatedAt?: string;
}

export interface GenericResourceMutationInput {
  namespace?: string;
  yaml: string;
  resourceVersion?: string;
  dryRun?: boolean;
  confirmation?: string;
}

export type WorkloadKind = "deployment" | "statefulset" | "daemonset" | "job" | "cronjob";

export interface ListParams {
  format?: string;
  namespace?: string;
  q?: string;
  kind?: string;
  status?: string;
  action?: string;
  result?: string;
  objectKind?: string;
  objectName?: string;
  page?: number;
  pageSize?: number;
  cursor?: string;
  sort?: string;
  order?: "asc" | "desc";
}

export interface AutoscalerMetric {
  type: string;
  resource?: string;
  current?: string;
  target?: string;
  currentUtilization?: number;
  targetUtilization?: number;
}

export interface AutoscalerSummary {
  name: string;
  namespace: string;
  resourceVersion?: string;
  targetKind: string;
  targetName: string;
  minReplicas: number;
  maxReplicas: number;
  currentReplicas: number;
  desiredReplicas: number;
  status: string;
  metrics: AutoscalerMetric[];
  conditions: Condition[];
  lastScaleTime?: string;
  createdAt: string;
}

export interface AutoscalerInput {
  name: string;
  namespace: string;
  targetKind: "Deployment" | "StatefulSet";
  targetName: string;
  minReplicas: number;
  maxReplicas: number;
  cpuUtilization?: number;
  memoryUtilization?: number;
  resourceVersion?: string;
}

export interface VPAContainerPolicy {
  containerName: string;
  mode?: "Off" | "Auto";
  minAllowed?: Record<string, string>;
  maxAllowed?: Record<string, string>;
  controlledValues?: "RequestsAndLimits" | "RequestsOnly";
  controlledResources?: Array<"cpu" | "memory">;
}

export interface VPARecommendation {
  containerName: string;
  lowerBound?: Record<string, string>;
  target: Record<string, string>;
  upperBound?: Record<string, string>;
  uncappedTarget?: Record<string, string>;
}

export interface VerticalAutoscalerSummary {
  name: string;
  namespace: string;
  resourceVersion?: string;
  targetApiVersion: string;
  targetKind: "Deployment" | "StatefulSet" | "DaemonSet" | "ReplicaSet" | string;
  targetName: string;
  updatePolicy: "Off" | "Initial" | "Recreate" | "Auto" | "InPlaceOrRecreate" | string;
  minReplicas?: number;
  containerPolicies: VPAContainerPolicy[];
  recommendation: VPARecommendation[];
  recommendationAge?: string;
  conditions: Condition[];
  status: "Ready" | "Pending" | "Degraded" | string;
  message?: string;
  createdAt: string;
}

export interface VerticalAutoscalerInput {
  name: string;
  namespace: string;
  targetApiVersion?: string;
  targetKind: "Deployment" | "StatefulSet" | "DaemonSet" | "ReplicaSet";
  targetName: string;
  updatePolicy: "Off" | "Initial" | "Recreate" | "Auto" | "InPlaceOrRecreate";
  minReplicas?: number;
  containerPolicies?: VPAContainerPolicy[];
  resourceVersion?: string;
}

export interface DisruptionBudgetSummary {
  name: string;
  namespace: string;
  resourceVersion?: string;
  minAvailable?: string;
  maxUnavailable?: string;
  selector: Record<string, string>;
  currentHealthy: number;
  desiredHealthy: number;
  disruptionsAllowed: number;
  expectedPods: number;
  observedGeneration: number;
  status: string;
  conditions: Condition[];
  createdAt: string;
}

export interface DisruptionBudgetInput {
  name: string;
  namespace: string;
  minAvailable?: string;
  maxUnavailable?: string;
  selector: Record<string, string>;
  resourceVersion?: string;
}


export type StorageSupportLevel = "verified" | "generic";
export type StorageCatalogStatus = "available" | "repository-missing" | "chart-missing" | "forbidden";
export type StorageIntegrationSource = "managed" | "adopted";
export type StorageIntegrationStatus = "healthy" | "degraded" | "unknown";
export type StorageCheckStatus = "pass" | "warning" | "fail" | "info";

export interface StorageCenterSummary {
  nodeCount: number;
  readyNodeCount: number;
  storageClassCount: number;
  defaultStorageClassCount: number;
  persistentVolumeCount: number;
  persistentVolumeClaimCount: number;
  pendingClaimCount: number;
  managedIntegrationCount: number;
  adoptedIntegrationCount: number;
  volumeSnapshotAvailable: boolean;
}

export interface StorageCatalogChart {
  repositoryId: string;
  repositoryName: string;
  chartName: string;
  version: string;
  appVersion?: string;
  digest?: string;
  deprecated: boolean;
}

export interface StorageCatalogItem {
  id: string;
  name: string;
  vendor: string;
  project: string;
  category: string;
  description: string;
  supportLevel: StorageSupportLevel;
  status: StorageCatalogStatus;
  statusMessage?: string;
  chart?: StorageCatalogChart;
  defaultNamespace: string;
  defaultReleaseName: string;
  provisioners: string[];
  expectedStorageClasses: string[];
  capabilities: string[];
  prerequisites: string[];
  warnings?: string[];
  installed: boolean;
  integrationId?: string;
}

export interface StorageIntegration {
  id: string;
  name: string;
  kind: string;
  provisioner?: string;
  source: StorageIntegrationSource;
  status: StorageIntegrationStatus;
  releaseName?: string;
  releaseNamespace?: string;
  storageClasses: string[];
  driverRegistered: boolean;
  podCount: number;
  readyPodCount: number;
  defaultClass?: string;
  message?: string;
  warnings?: string[];
}

export interface StorageDiagnostic {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  resource?: string;
  suggestion?: string;
}

export interface StorageCenter {
  summary: StorageCenterSummary;
  catalog: StorageCatalogItem[];
  integrations: StorageIntegration[];
  diagnostics: StorageDiagnostic[];
  warnings?: string[];
  generatedAt: string;
}

export interface StorageCheck {
  id: string;
  title: string;
  status: StorageCheckStatus;
  message: string;
  suggestion?: string;
}

export interface StoragePreflightRequest {
  catalogId: string;
  namespace?: string;
  releaseName?: string;
}

export interface StoragePreflight {
  catalogId: string;
  status: "pass" | "warning" | "fail";
  checks: StorageCheck[];
  warnings?: string[];
  catalog?: StorageCatalogItem;
}

export interface StorageVerifyRequest {
  catalogId?: string;
  namespace: string;
  storageClass: string;
  releaseName?: string;
  smokeTest: boolean;
  smokeTestImage?: string;
}

export interface StorageSmokeTestResult {
  name: string;
  namespace: string;
  storageClass: string;
  pvcName?: string;
  podName?: string;
  bound: boolean;
  podRunning: boolean;
  volumeName?: string;
  durationMs: number;
  cleanedUp: boolean;
  message?: string;
}

export interface StorageVerification {
  status: "pass" | "warning" | "fail";
  namespace: string;
  storageClass: string;
  checks: StorageCheck[];
  smokeTest?: StorageSmokeTestResult;
  warnings?: string[];
}
