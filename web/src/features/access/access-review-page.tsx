import { tr } from "@/lib/i18n";
import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2, Clock3, KeyRound, Loader2, Plus, ShieldAlert, ShieldCheck, ShieldX, Sparkles, Trash2, UserRoundCheck,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { AccessReview, AccessTokenRule, IssuedAccessToken, ResourceDescriptor, ResourceRule, TokenAccessReview } from "@/api/types";
import { CopyButton } from "@/components/data/copy-button";
import { ErrorState } from "@/components/feedback/states";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableMultiSelect, SearchableSelect } from "@/components/ui/searchable-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useSessionQuery } from "@/features/auth/use-session";
import { formatDate } from "@/lib/utils";

const presets = [
  { label: tr("查看 Pod"), verb: "list", apiGroup: "", resource: "pods", subresource: "", namespace: "default" },
  { label: tr("查看日志"), verb: "get", apiGroup: "", resource: "pods", subresource: "log", namespace: "default" },
  { label: tr("打开终端"), verb: "create", apiGroup: "", resource: "pods", subresource: "exec", namespace: "default" },
  { label: tr("更新 Deployment"), verb: "update", apiGroup: "apps", resource: "deployments", subresource: "", namespace: "default" },
  { label: tr("读取 Secret"), verb: "get", apiGroup: "", resource: "secrets", subresource: "", namespace: "default" },
  { label: tr("恢复节点调度"), verb: "update", apiGroup: "", resource: "nodes", subresource: "", namespace: "" },
];

const verbs = ["get", "list", "watch", "create", "update", "patch", "delete", "deletecollection"];
const subresourceLabels: Record<string, string> = {
  log: tr("log（日志）"),
  exec: tr("exec（终端）"),
  status: tr("status（状态）"),
  scale: tr("scale（扩缩容）"),
  ephemeralcontainers: tr("ephemeralcontainers（临时容器）"),
  proxy: tr("proxy（代理）"),
  finalize: tr("finalize（终结）"),
};

type FieldOption = { value: string; label: string };
type ManualField = "resource" | "apiGroup" | "subresource" | "namespace" | "name";
type AccessTab = "current" | "token" | "issue";
type GrantRuleDraft = {
  verbs: string[];
  apiGroup: string;
  resources: string[];
  manualResourceText: string;
  subresource: string;
  resourceName: string;
  manualResource: boolean;
  manualGroup: boolean;
};

function descriptorKey(descriptor: Pick<ResourceDescriptor, "group" | "resource">) {
  return `${descriptor.group}/${descriptor.resource}`;
}

function versionRank(version: string) {
  return (version.match(/\d+/g) ?? []).reduce((rank, part) => rank * 1000 + Number(part), 0);
}

function preferredResourceDescriptors(items: ResourceDescriptor[]) {
  const descriptors = new Map<string, ResourceDescriptor>();
  for (const item of items) {
    const key = descriptorKey(item);
    const current = descriptors.get(key);
    if (!current
      || (item.preferred && !current.preferred)
      || (!item.preferred && !current.preferred && versionRank(item.version) > versionRank(current.version))) {
      descriptors.set(key, item);
    }
  }
  return [...descriptors.values()].sort((left, right) => (
    (left.group || "core").localeCompare(right.group || "core")
    || left.kind.localeCompare(right.kind)
    || left.resource.localeCompare(right.resource)
  ));
}

function LinkedField({ id, label, value, options, onChange, manual, onManualChange, placeholder, manualPlaceholder, manualValue, onManualValueChange, loading = false, disabled = false, hint }: {
  id: string;
  label: string;
  value: string;
  options: FieldOption[];
  onChange: (value: string) => void;
  manual: boolean;
  onManualChange: (manual: boolean) => void;
  placeholder: string;
  manualPlaceholder: string;
  manualValue?: string;
  onManualValueChange?: (value: string) => void;
  loading?: boolean;
  disabled?: boolean;
  hint?: string;
}) {
  const inputValue = manualValue ?? value;
  const hasValue = options.some((option) => option.value === value);
  const isManual = manual || (!loading && (options.length === 0 || (inputValue !== "" && !hasValue)));
  const returnToList = () => {
    onManualChange(false);
    if (!hasValue) {
      if (onManualValueChange) onManualValueChange("");
      else onChange("");
    }
  };
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {isManual && options.length > 0 ? <button type="button" className="shrink-0 text-xs text-primary underline-offset-4 hover:underline" aria-label={tr("返回 {{v0}} 列表", { v0: label })} onClick={returnToList}>{tr("返回列表")}</button> : null}
      </div>
      {loading && options.length === 0 ? (
        <SearchableSelect id={id} label={label} value="" options={[]} onChange={onChange} onManualSelect={() => onManualChange(true)} placeholder={tr("正在读取列表…")} disabled />
      ) : isManual ? (
        <Input id={id} aria-label={label} value={inputValue} onChange={(event) => (onManualValueChange ?? onChange)(event.target.value)} placeholder={manualPlaceholder} autoComplete="off" disabled={disabled} />
      ) : (
        <SearchableSelect
          id={id}
          label={label}
          value={value}
          options={options}
          onChange={onChange}
          onManualSelect={() => onManualChange(true)}
          placeholder={placeholder}
          disabled={disabled}
        />
      )}
      {hint ? <p className="break-words text-xs leading-5 text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function AccessReviewResult({ review }: { review: AccessReview }) {
  return (
    <Card className={review.allowed ? "border-success/35" : "border-destructive/35"}>
      <CardHeader>
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              {review.allowed ? <CheckCircle2 className="h-5 w-5 text-success" /> : review.reason === "read_only" ? <ShieldAlert className="h-5 w-5 text-warning" /> : <ShieldX className="h-5 w-5 text-destructive-strong" />}
              {review.allowed ? tr("允许执行") : tr("不允许执行")}
            </CardTitle>
            <CardDescription className="mt-1 break-all font-mono">{review.verb} {review.resource}{review.apiGroup ? `.${review.apiGroup}` : ""}{review.subresource ? `/${review.subresource}` : ""}{review.namespace ? ` · ${review.namespace}` : tr(" · 集群级")}{review.name ? ` · ${review.name}` : ""}</CardDescription>
          </div>
          <Badge variant={review.allowed ? "success" : review.reason === "read_only" ? "warning" : "destructive"}>{review.reason === "allowed" ? tr("Allowed") : review.reason === "read_only" ? tr("Read-only") : review.reason === "rbac_denied" ? tr("RBAC denied") : tr("Unavailable")}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="break-words text-sm leading-6 text-muted-foreground">{review.guidance}</p>
        <div className="min-w-0 rounded-md border bg-muted/20 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-medium">{tr("复现命令")}</p><CopyButton value={review.kubectlCommand} label={tr("复制")} /></div>
          <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs">{review.kubectlCommand}</pre>
        </div>
        {!review.allowed ? <p className="text-xs leading-5 text-muted-foreground">{tr("排查建议：先确认 SubjectAccessReview 条件与页面请求完全一致，再检查 RoleBinding / ClusterRoleBinding 是否覆盖目标身份或所属 Group。Role 只对所在命名空间生效。")}</p> : null}
      </CardContent>
    </Card>
  );
}

type TokenRuleView = {
  key: string;
  apiGroups: string[];
  resources: string[];
  verbs: string[];
  resourceNames: string[];
};

function tokenRuleViews(rules: ResourceRule[]): TokenRuleView[] {
  const grouped = new Map<string, TokenRuleView>();
  for (const rule of rules) {
    const apiGroups = [...new Set(rule.apiGroups ?? [""])].sort((left, right) => (left || "core").localeCompare(right || "core"));
    const resources = [...new Set(rule.resources ?? [])].sort((left, right) => left.localeCompare(right));
    const resourceNames = [...new Set(rule.resourceNames ?? [])].sort((left, right) => left.localeCompare(right));
    const key = `${apiGroups.join(",")}\u0000${resources.join(",")}\u0000${resourceNames.join(",")}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.verbs = [...new Set([...existing.verbs, ...(rule.verbs ?? [])])].sort((left, right) => left.localeCompare(right));
      continue;
    }
    grouped.set(key, {
      key,
      apiGroups,
      resources,
      resourceNames,
      verbs: [...new Set(rule.verbs ?? [])].sort((left, right) => left.localeCompare(right)),
    });
  }
  return [...grouped.values()].sort((left, right) => (
    (left.apiGroups[0] || "core").localeCompare(right.apiGroups[0] || "core")
    || left.resources.join(",").localeCompare(right.resources.join(","))
  ));
}

function TokenPermissions({ review }: { review: TokenAccessReview }) {
  const rules = tokenRuleViews(review.rules ?? []);
  const warnings = review.ruleWarnings ?? [];
  return (
    <Card className="min-w-0">
      <CardHeader className="pb-3">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-4 w-4 text-primary" />{tr("Token 权限")}</CardTitle>
            <CardDescription className="mt-1">{tr("来自 Kubernetes SelfSubjectRulesReview，展示该 Token 在指定命名空间内的有效资源权限。")}</CardDescription>
          </div>
          <Badge variant="outline" className="max-w-full break-all font-mono">{review.rulesNamespace || "default"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {warnings.map((warning) => <p key={warning} className="break-words rounded-md border border-warning/35 bg-warning/10 px-3 py-2 text-xs leading-5 text-warning">{warning}</p>)}
        {review.rulesIncomplete ? <p className="text-xs leading-5 text-muted-foreground">{tr("Kubernetes 返回的规则可能不完整，未列出的权限不代表一定不存在。")}</p> : null}
        {rules.length === 0 ? (
          <p className="rounded-md border bg-muted/20 px-3 py-5 text-center text-sm text-muted-foreground">{tr("该命名空间内未发现 Token 的资源权限。")}</p>
        ) : (
          <div className="max-h-80 min-w-0 space-y-2 overflow-y-auto pr-1">
            {rules.map((rule) => (
              <div key={rule.key} className="min-w-0 rounded-md border bg-muted/20 p-3">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {rule.apiGroups.map((group) => <Badge key={group || "core"} variant="secondary" className="font-mono">{group || "core"}</Badge>)}
                  <span className="min-w-0 break-all font-mono text-xs">{rule.resources.length > 0 ? rule.resources.join(", ") : tr("未声明资源")}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">{rule.verbs.length > 0 ? rule.verbs.map((verb) => <Badge key={verb} variant="outline" className="font-mono">{verb}</Badge>) : <span className="text-xs text-muted-foreground">{tr("未声明 Verb")}</span>}</div>
                {rule.resourceNames.length > 0 ? <p className="mt-2 break-all text-xs leading-5 text-muted-foreground">{tr("资源名称限制：")}{rule.resourceNames.join(", ")}</p> : null}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs leading-5 text-muted-foreground">{tr("此列表用于说明 Token 身份的有效权限；实际操作仍由每次请求的 Kubernetes RBAC 授权决定。")}</p>
      </CardContent>
    </Card>
  );
}

function AccessCheckPanel({ mode }: { mode: "current" | "token" }) {
  const [form, setForm] = useState({ verb: "list", apiGroup: "", resource: "pods", subresource: "", namespace: "default", name: "" });
  const [manual, setManual] = useState<Record<ManualField, boolean>>({ resource: false, apiGroup: false, subresource: false, namespace: false, name: false });
  const [token, setToken] = useState("");
  const prefix = mode === "token" ? "token" : "current";
  const discovery = useQuery({ queryKey: ["resource-discovery", "all"], queryFn: () => api.resourceDiscovery(), staleTime: 60_000 });
  const namespaces = useQuery({ queryKey: ["namespaces", "access-review"], queryFn: () => api.namespaces({ pageSize: 200 }), staleTime: 60_000, retry: false });
  const currentReview = useMutation({ mutationFn: () => api.accessReview({ ...form, apiGroup: form.apiGroup || undefined, subresource: form.subresource || undefined, namespace: form.namespace || undefined, name: form.name || undefined }) });
  const tokenReview = useMutation({ mutationFn: () => api.reviewAccessToken({
    token, ...form,
    apiGroup: form.apiGroup || undefined,
    subresource: form.subresource || undefined,
    namespace: form.namespace || undefined,
    name: form.name || undefined,
    rulesNamespace: form.namespace || "default",
  }) });

  const descriptors = useMemo(() => preferredResourceDescriptors(discovery.data?.items ?? []), [discovery.data?.items]);
  const selectedDescriptor = useMemo(() => descriptors.find((item) => item.group === form.apiGroup && item.resource === form.resource), [descriptors, form.apiGroup, form.resource]);
  const resourceOptions = useMemo<FieldOption[]>(() => descriptors.map((descriptor) => ({
    value: descriptorKey(descriptor),
    label: `${descriptor.kind} · ${descriptor.resource} · ${descriptor.group || "core"}/${descriptor.version}`,
  })), [descriptors]);
  const groupOptions = useMemo<FieldOption[]>(() => [...new Set(descriptors.map((descriptor) => descriptor.group))]
    .sort((left, right) => (left || "core").localeCompare(right || "core"))
    .map((group) => ({ value: group, label: group || tr("core（留空）") })), [descriptors]);
  const subresourceOptions = useMemo<FieldOption[]>(() => {
    if (!selectedDescriptor) return [];
    const names = [...new Set(selectedDescriptor.subresources ?? [])].sort((left, right) => left.localeCompare(right));
    return [
      { value: "", label: tr("无子资源（留空）") },
      ...names.map((name) => ({ value: name, label: subresourceLabels[name] ?? name })),
    ];
  }, [selectedDescriptor]);
  const namespaceOptions = useMemo<FieldOption[]>(() => [
    { value: "", label: tr("集群级资源（留空）") },
    ...(namespaces.data?.items ?? []).map((item) => ({ value: item.name, label: item.name })),
  ], [namespaces.data?.items]);
  const nameReference = selectedDescriptor
    ? { group: selectedDescriptor.group, version: selectedDescriptor.version, resource: selectedDescriptor.resource }
    : undefined;
  const names = useQuery({
    queryKey: ["access-review-resource-names", nameReference?.group, nameReference?.version, nameReference?.resource, selectedDescriptor?.namespaced ? form.namespace : ""],
    queryFn: () => api.resources(nameReference!, {
      namespace: selectedDescriptor?.namespaced ? form.namespace : undefined,
      pageSize: 200,
    }),
    enabled: Boolean(nameReference) && Boolean(!selectedDescriptor?.namespaced || form.namespace),
    staleTime: 30_000,
    retry: false,
  });
  const nameOptions = useMemo<FieldOption[]>(() => {
    const items = [...new Set((names.data?.items ?? []).map((item) => item.name).filter(Boolean))].sort((left, right) => left.localeCompare(right));
    if (items.length === 0) return [];
    return [{ value: "", label: tr("任意资源（不填名称）") }, ...items.map((name) => ({ value: name, label: name }))];
  }, [names.data?.items]);

  const setManualField = (field: ManualField, value: boolean) => setManual((current) => ({ ...current, [field]: value }));
  const resetManual = () => setManual({ resource: false, apiGroup: false, subresource: false, namespace: false, name: false });
  const mutation = mode === "token" ? tokenReview : currentReview;
  const tokenData = mode === "token" ? tokenReview.data : undefined;
  const result = mode === "token" ? tokenReview.data?.review : currentReview.data;
  const identity = mode === "token" ? tokenReview.data?.identity : undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.verb.trim() || !form.resource.trim() || (mode === "token" && !token.trim())) return;
    if (mode === "token") tokenReview.mutate();
    else currentReview.mutate();
  };
  const applyPreset = (preset: typeof presets[number]) => {
    setForm({ ...preset, name: "" });
    resetManual();
    currentReview.reset();
    tokenReview.reset();
  };
  const selectResource = (key: string) => {
    const descriptor = descriptors.find((item) => descriptorKey(item) === key);
    if (!descriptor) return;
    setForm((current) => current.apiGroup === descriptor.group && current.resource === descriptor.resource ? current : ({
      ...current,
      apiGroup: descriptor.group,
      resource: descriptor.resource,
      subresource: "",
      namespace: descriptor.namespaced ? (current.namespace || (namespaces.data?.items.some((item) => item.name === "default") ? "default" : "")) : "",
      name: "",
    }));
    setManual((current) => ({ ...current, resource: false, apiGroup: false, subresource: false, name: false }));
  };
  const selectGroup = (group: string) => {
    setForm((current) => current.apiGroup === group ? current : ({ ...current, apiGroup: group, subresource: "", name: "" }));
    setManual((current) => ({ ...current, apiGroup: false, subresource: false, name: false }));
  };
  const selectNamespace = (namespace: string) => {
    setForm((current) => current.namespace === namespace ? current : ({ ...current, namespace, name: "" }));
    setManual((current) => ({ ...current, namespace: false, name: false }));
  };
  const clusterScoped = Boolean(selectedDescriptor && !selectedDescriptor.namespaced);
  const resourceHint = discovery.isLoading ? tr("正在读取 Kubernetes API Discovery…") : discovery.isError ? tr("资源列表加载失败，可手动输入 Resource 与 API Group。") : undefined;
  const namespaceHint = clusterScoped ? tr("当前资源为集群级，Namespace 将留空。") : namespaces.isError ? tr("命名空间列表加载失败，可手动输入。") : undefined;

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4" />{mode === "token" ? tr("Token 检查条件") : tr("检查条件")}</CardTitle>
          <CardDescription>{mode === "token" ? tr("先验证 Token 的 Kubernetes 身份，再用 SubjectAccessReview 检查其权限。") : tr("使用当前登录身份执行 SubjectAccessReview，并区分 Dosh 只读模式与 RBAC 拒绝。")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">{tr("常用场景")}</p>
            <div className="flex flex-wrap gap-2">{presets.map((preset) => <Button key={preset.label} type="button" variant="outline" size="sm" onClick={() => applyPreset(preset)}>{preset.label}</Button>)}</div>
          </div>
          <form className="space-y-4" onSubmit={submit}>
            {mode === "token" ? (
              <div className="space-y-1.5">
                <Label htmlFor={`${prefix}-kubernetes-token`}>{tr("Kubernetes Token")}</Label>
                <Textarea id={`${prefix}-kubernetes-token`} aria-label={tr("Kubernetes Token")} value={token} onChange={(event) => setToken(event.target.value)} className="min-h-24 font-mono text-xs" autoComplete="off" spellCheck={false} placeholder={tr("粘贴需要检查的 Bearer Token")} />
                <p className="text-xs leading-5 text-muted-foreground">{tr("Token 仅用于本次 TokenReview 和 SubjectAccessReview，不会写入浏览器存储、审计详情或服务端状态。")}</p>
              </div>
            ) : null}
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor={`${prefix}-verb`}>{tr("Verb")}</Label><Select value={form.verb} onValueChange={(value) => setForm((current) => ({ ...current, verb: value }))}><SelectTrigger id={`${prefix}-verb`} aria-label={tr("Verb")}><SelectValue /></SelectTrigger><SelectContent>{verbs.map((verb) => <SelectItem key={verb} value={verb}>{verb}</SelectItem>)}</SelectContent></Select></div>
              <LinkedField
                id={`${prefix}-resource`}
                label={tr("Resource")}
                value={selectedDescriptor ? descriptorKey(selectedDescriptor) : ""}
                options={resourceOptions}
                onChange={selectResource}
                manual={manual.resource}
                onManualChange={(value) => setManualField("resource", value)}
                manualValue={form.resource}
                onManualValueChange={(resource) => setForm((current) => ({ ...current, resource }))}
                placeholder={tr("选择资源类型")}
                manualPlaceholder="pods"
                loading={discovery.isLoading}
                hint={resourceHint}
              />
              <LinkedField
                id={`${prefix}-api-group`}
                label={tr("API Group")}
                value={form.apiGroup}
                options={groupOptions}
                onChange={selectGroup}
                manual={manual.apiGroup}
                onManualChange={(value) => setManualField("apiGroup", value)}
                manualValue={form.apiGroup}
                onManualValueChange={(apiGroup) => setForm((current) => ({ ...current, apiGroup }))}
                placeholder={tr("选择 API Group")}
                manualPlaceholder={tr("core 资源留空")}
              />
              <LinkedField
                id={`${prefix}-subresource`}
                label={tr("Subresource")}
                value={form.subresource}
                options={subresourceOptions}
                onChange={(subresource) => setForm((current) => ({ ...current, subresource }))}
                manual={manual.subresource}
                onManualChange={(value) => setManualField("subresource", value)}
                placeholder={tr("选择子资源")}
                manualPlaceholder="log / exec / scale"
                hint={!selectedDescriptor && form.resource ? tr("资源未在 Discovery 中匹配，Subresource 可手动输入。") : undefined}
              />
              <LinkedField
                id={`${prefix}-namespace`}
                label={tr("Namespace")}
                value={form.namespace}
                options={namespaceOptions}
                onChange={selectNamespace}
                manual={manual.namespace}
                onManualChange={(value) => setManualField("namespace", value)}
                placeholder={tr("选择命名空间")}
                manualPlaceholder={tr("集群级资源留空")}
                loading={namespaces.isLoading}
                disabled={clusterScoped}
                hint={namespaceHint}
              />
              <LinkedField
                id={`${prefix}-name`}
                label={tr("资源名称")}
                value={form.name}
                options={nameOptions}
                onChange={(name) => setForm((current) => ({ ...current, name }))}
                manual={manual.name}
                onManualChange={(value) => setManualField("name", value)}
                placeholder={tr("任意资源（不填名称）")}
                manualPlaceholder={tr("可选")}
                loading={names.isLoading}
                hint={names.isError ? tr("资源名称列表加载失败，可手动输入。") : undefined}
              />
            </div>
            <Button type="submit" className="w-full" disabled={mutation.isPending || !form.verb.trim() || !form.resource.trim() || (mode === "token" && !token.trim())}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "token" ? <UserRoundCheck className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
              {mutation.isPending ? tr("正在检查…") : mode === "token" ? tr("验证 Token 并检查权限") : tr("检查权限")}
            </Button>
          </form>
        </CardContent>
      </Card>
      <div className="min-w-0 space-y-4">
        {mutation.isError ? <ErrorState error={mutation.error} onRetry={() => mutation.mutate()} /> : null}
        {identity ? (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><UserRoundCheck className="h-4 w-4 text-primary" />{tr("Token 身份")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="break-all font-mono">{identity.username}</p>
              <div className="flex flex-wrap gap-2">{identity.admin ? <Badge variant="warning">{tr("Dosh 管理员")}</Badge> : <Badge variant="secondary">{tr("普通身份")}</Badge>}{identity.groups?.length ? identity.groups.map((group) => <Badge key={group} variant="outline">{group}</Badge>) : <span className="text-xs text-muted-foreground">{tr("无 Group")}</span>}</div>
            </CardContent>
          </Card>
        ) : null}
        {tokenData ? <TokenPermissions review={tokenData} /> : null}
        {!result && !mutation.isError ? <Card><CardContent className="flex min-h-56 flex-col items-center justify-center gap-3 py-10 text-center text-sm text-muted-foreground"><KeyRound className="h-7 w-7" /><p>{mode === "token" ? tr("粘贴 Token 并选择条件后开始检查。") : tr("选择常用场景或填写条件后开始检查。")}</p><p className="max-w-md text-xs">{tr("结果来自 Kubernetes SubjectAccessReview；Token 不会被保存，也不会显示在审计详情中。")}</p></CardContent></Card> : null}
        {result ? <AccessReviewResult review={result} /> : null}
      </div>
    </div>
  );
}

function emptyGrantRule(): GrantRuleDraft {
  return { verbs: ["get", "list"], apiGroup: "", resources: ["pods"], manualResourceText: "", subresource: "", resourceName: "", manualResource: false, manualGroup: false };
}

function namespacedRule(apiGroup: string, resource: string, verbs: string[]): GrantRuleDraft {
  return { verbs, apiGroup, resources: [resource], manualResourceText: "", subresource: "", resourceName: "", manualResource: false, manualGroup: false };
}

function splitRuleResources(value: string): string[] {
  return [...new Set(value.split(/[\s,]+/).map((item) => item.trim()).filter(Boolean))];
}

function AccessTokenIssuePanel() {
  const [name, setName] = useState("");
  const [namespace, setNamespace] = useState("default");
  const [namespaceManual, setNamespaceManual] = useState(false);
  const [ttlSeconds, setTTLSeconds] = useState("3600");
  const [rules, setRules] = useState<GrantRuleDraft[]>([emptyGrantRule()]);
  const [issued, setIssued] = useState<IssuedAccessToken>();
  const discovery = useQuery({ queryKey: ["resource-discovery", "all"], queryFn: () => api.resourceDiscovery(), staleTime: 60_000 });
  const namespaces = useQuery({ queryKey: ["namespaces", "access-review"], queryFn: () => api.namespaces({ pageSize: 200 }), staleTime: 60_000, retry: false });
  const issue = useMutation({ mutationFn: () => api.issueAccessToken({ name: name || undefined, namespace, ttlSeconds: Number(ttlSeconds), rules: rules.map(toAccessTokenRule) }) });
  const cleanup = useMutation({ mutationFn: () => api.cleanupAccessTokens(namespace) });

  const descriptors = useMemo(() => preferredResourceDescriptors(discovery.data?.items ?? []).filter((item) => item.namespaced), [discovery.data?.items]);
  const groupOptions = useMemo<FieldOption[]>(() => [...new Set(descriptors.map((descriptor) => descriptor.group))]
    .sort((left, right) => (left || "core").localeCompare(right || "core"))
    .map((group) => ({ value: group, label: group || tr("core（留空）") })), [descriptors]);
  const namespaceOptions = useMemo<FieldOption[]>(() => (namespaces.data?.items ?? []).map((item) => ({ value: item.name, label: item.name })), [namespaces.data?.items]);
  const grantValid = namespace.trim() !== "" && rules.length > 0 && rules.every((rule) => (
    (rule.manualResource ? splitRuleResources(rule.manualResourceText).length > 0 : rule.resources.length > 0)
    && !(rule.manualResource ? rule.manualResourceText : rule.resources.join(",")).includes("*")
    && !rule.apiGroup.includes("*")
    && !rule.subresource.includes("*")
    && !rule.resourceName.includes("*")
    && rule.verbs.length > 0
  ));

  const updateRule = (index: number, patch: Partial<GrantRuleDraft>) => {
    setRules((current) => current.map((rule, ruleIndex) => ruleIndex === index ? { ...rule, ...patch } : rule));
  };
  const toggleVerb = (index: number, verb: string) => {
    setRules((current) => current.map((rule, ruleIndex) => {
      if (ruleIndex !== index) return rule;
      return { ...rule, verbs: rule.verbs.includes(verb) ? rule.verbs.filter((item) => item !== verb) : [...rule.verbs, verb] };
    }));
  };
  const applyReadonlyPreset = () => {
    setRules([
      namespacedRule("", "pods", ["get", "list", "watch"]),
      namespacedRule("", "services", ["get", "list", "watch"]),
      namespacedRule("", "configmaps", ["get", "list", "watch"]),
      namespacedRule("", "events", ["get", "list", "watch"]),
      namespacedRule("apps", "deployments", ["get", "list", "watch"]),
      namespacedRule("apps", "statefulsets", ["get", "list", "watch"]),
      namespacedRule("apps", "daemonsets", ["get", "list", "watch"]),
      namespacedRule("batch", "jobs", ["get", "list", "watch"]),
      namespacedRule("batch", "cronjobs", ["get", "list", "watch"]),
      namespacedRule("networking.k8s.io", "ingresses", ["get", "list", "watch"]),
    ]);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!grantValid) return;
    issue.mutate(undefined, { onSuccess: (value) => setIssued(value) });
  };

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4" />{tr("签发临时 Token")}</CardTitle>
          <CardDescription>{tr("为指定命名空间创建独立 ServiceAccount、Role 和 RoleBinding，并签发有时效的 Token。权限必须以显式规则授予。")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={submit}>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="grant-name">{tr("用途名称")}</Label><Input id="grant-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={tr("例如 web-oncall")} maxLength={80} autoComplete="off" /></div>
              <LinkedField id="grant-namespace" label={tr("Namespace")} value={namespace} options={namespaceOptions} onChange={setNamespace} manual={namespaceManual} onManualChange={setNamespaceManual} placeholder={tr("选择命名空间")} manualPlaceholder="default" loading={namespaces.isLoading} hint={namespaces.isError ? tr("命名空间列表加载失败，可手动输入。") : undefined} />
              <div className="space-y-1.5">
                <Label htmlFor="grant-ttl">{tr("有效期")}</Label>
                <Select value={ttlSeconds} onValueChange={setTTLSeconds}><SelectTrigger id="grant-ttl" aria-label={tr("Token 有效期")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="900">{tr("15 分钟")}</SelectItem><SelectItem value="3600">{tr("1 小时")}</SelectItem><SelectItem value="28800">{tr("8 小时")}</SelectItem><SelectItem value="86400">{tr("24 小时")}</SelectItem></SelectContent></Select>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="text-sm font-medium">{tr("权限规则")}</p><p className="text-xs text-muted-foreground">{tr("仅支持命名空间级资源；Subresource 请填写 log、exec、scale 等值。签发规则不接受 * 通配符。")}</p></div>
                <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={applyReadonlyPreset}><ShieldCheck className="h-3.5 w-3.5" />{tr("命名空间只读")}</Button><Button type="button" variant="outline" size="sm" onClick={() => setRules((current) => [...current, emptyGrantRule()])} disabled={rules.length >= 20}><Plus className="h-3.5 w-3.5" />{tr("添加规则")}</Button></div>
              </div>
              <div className="space-y-3">
                {rules.map((rule, index) => {
                  const resourceOptions = descriptors
                    .filter((descriptor) => descriptor.group === rule.apiGroup)
                    .map((descriptor) => ({ value: descriptor.resource, label: `${descriptor.kind} · ${descriptor.resource}` }));
                  const manualResources = rule.manualResource || (!discovery.isLoading && resourceOptions.length === 0);
                  return (
                  <div key={index} className="min-w-0 space-y-3 rounded-lg border bg-muted/20 p-3">
                    <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">{tr("规则")} {index + 1}</p><Button type="button" variant="ghost" size="icon" aria-label={tr("删除规则 {{v0}}", { v0: index + 1 })} onClick={() => setRules((current) => current.filter((_, ruleIndex) => ruleIndex !== index))} disabled={rules.length === 1}><Trash2 className="h-4 w-4" /></Button></div>
                    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex min-w-0 items-center justify-between gap-2"><Label htmlFor={`grant-api-group-${index}`}>{tr("API Group")} {index + 1}</Label>{rule.manualGroup && groupOptions.length > 0 ? <button type="button" className="shrink-0 text-xs text-primary underline-offset-4 hover:underline" onClick={() => updateRule(index, { manualGroup: false, apiGroup: "", resources: [], manualResource: false, manualResourceText: "" })}>{tr("返回列表")}</button> : null}</div>
                        {!rule.manualGroup && (discovery.isLoading || groupOptions.length > 0) ? (
                          <SearchableSelect id={`grant-api-group-${index}`} label={`${tr("API Group")} ${index + 1}`} value={rule.apiGroup} options={groupOptions} onChange={(apiGroup) => updateRule(index, { apiGroup, resources: [], manualResource: false, manualResourceText: "" })} onManualSelect={() => updateRule(index, { manualGroup: true })} placeholder={tr("选择 API Group")} />
                        ) : (
                          <Input id={`grant-api-group-${index}`} aria-label={`${tr("API Group")} ${index + 1}`} value={rule.apiGroup} onChange={(event) => updateRule(index, { manualGroup: true, apiGroup: event.target.value, resources: [], manualResource: false, manualResourceText: "" })} placeholder={tr("core 资源留空")} autoComplete="off" />
                        )}
                        {!rule.manualGroup && !discovery.isLoading && groupOptions.length === 0 ? <p className="text-xs leading-5 text-muted-foreground">{tr("资源列表不可用，已切换为手动输入。")}</p> : null}
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex min-w-0 items-center justify-between gap-2"><Label htmlFor={`grant-resource-${index}`}>{tr("资源")} {index + 1}{tr("（可多选）")}</Label>{rule.manualResource && resourceOptions.length > 0 ? <button type="button" className="shrink-0 text-xs text-primary underline-offset-4 hover:underline" onClick={() => updateRule(index, { manualResource: false })}>{tr("返回列表")}</button> : null}</div>
                        {!manualResources ? (
                          <SearchableMultiSelect id={`grant-resource-${index}`} label={tr("资源 {{v0}}", { v0: index + 1 })} values={rule.resources} options={resourceOptions} onChange={(resources) => updateRule(index, { resources })} onManualSelect={() => updateRule(index, { manualResource: true, manualResourceText: rule.resources.join(", ") })} placeholder={discovery.isLoading ? tr("正在读取资源列表…") : tr("选择命名空间级资源，可多选")} disabled={discovery.isLoading} />
                        ) : (
                          <Input id={`grant-resource-${index}`} aria-label={tr("资源 {{v0}}", { v0: index + 1 })} value={rule.manualResourceText} onChange={(event) => updateRule(index, { manualResource: true, manualResourceText: event.target.value })} placeholder="pods, deployments" autoComplete="off" />
                        )}
                        {manualResources ? <p className="text-xs leading-5 text-muted-foreground">{tr("多个资源可用逗号或空格分隔；当前 API Group 将应用于全部所选资源。")}</p> : null}
                        {!rule.manualResource && !discovery.isLoading && resourceOptions.length === 0 ? <p className="text-xs leading-5 text-muted-foreground">{tr("当前 API Group 没有可选择的资源，已切换为手动输入。")}</p> : null}
                      </div>
                      <div className="space-y-1.5"><Label htmlFor={`grant-subresource-${index}`}>{tr("Subresource")} {index + 1}</Label><Input id={`grant-subresource-${index}`} aria-label={`${tr("Subresource")} ${index + 1}`} value={rule.subresource} onChange={(event) => updateRule(index, { subresource: event.target.value })} placeholder={tr("可选，例如 log / exec")} autoComplete="off" />{rule.resources.length > 1 || (rule.manualResource && splitRuleResources(rule.manualResourceText).length > 1) ? <p className="text-xs leading-5 text-muted-foreground">{tr("Subresource 将应用于每个所选资源。")}</p> : null}</div>
                      <div className="space-y-1.5"><Label htmlFor={`grant-resource-name-${index}`}>{tr("资源名称")} {index + 1}</Label><Input id={`grant-resource-name-${index}`} aria-label={tr("资源名称 {{v0}}", { v0: index + 1 })} value={rule.resourceName} onChange={(event) => updateRule(index, { resourceName: event.target.value })} placeholder={tr("可选；不填表示该类型全部对象")} autoComplete="off" /></div>
                    </div>
                    <div className="space-y-2"><p className="text-xs font-medium text-muted-foreground">{tr("Verbs")}</p><div className="flex flex-wrap gap-1.5">{verbs.map((verb) => <Button key={verb} type="button" size="sm" variant={rule.verbs.includes(verb) ? "default" : "outline"} aria-pressed={rule.verbs.includes(verb)} aria-label={tr("{{v0}} 权限", { v0: verb })} onClick={() => toggleVerb(index, verb)}>{verb}</Button>)}</div>{rule.verbs.length === 0 ? <p className="text-xs text-destructive-strong">{tr("至少选择一个 Verb")}</p> : null}</div>
                  </div>
                  );
                })}
              </div>
            </div>
            {issue.isError ? <ErrorState error={issue.error} /> : null}
            <Button type="submit" className="w-full" disabled={!grantValid || issue.isPending}>{issue.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}{issue.isPending ? tr("正在创建临时身份并签发…") : tr("签发 Token")}</Button>
          </form>
        </CardContent>
      </Card>
      <div className="min-w-0 space-y-4">
        {issued ? (
          <Card className="border-success/35">
            <CardHeader><CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-success" />{tr("Token 已签发")}</CardTitle><CardDescription>{tr("Token 只在此处显示一次。请立即复制并通过安全渠道交付。")}</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2"><Badge variant="secondary" className="font-mono">{tr("Token")}</Badge><Badge variant="outline" className="break-all font-mono">{issued.namespace}/{issued.serviceAccount}</Badge></div>
              <div className="min-w-0 rounded-md border bg-muted/30 p-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-medium">{tr("Bearer Token")}</p><CopyButton value={issued.token} label={tr("复制 Token")} /></div><Textarea readOnly aria-label={tr("签发结果 Token")} value={issued.token} className="min-h-32 font-mono text-xs" /></div>
              <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2"><p>{tr("签发时间：")}{formatDate(issued.createdAt)}</p><p>{tr("到期时间：")}{formatDate(issued.expiresAt)}</p></div>
              <p className="text-xs leading-5 text-muted-foreground">{tr("权限：")}{issued.rules.map((rule) => `${rule.verbs.join("/")} ${rule.resources.join(",")}`).join(tr("；"))}</p>
              <p className="text-xs leading-5 text-muted-foreground">{tr("Token 到期后自动失效，但 ServiceAccount/Role/RoleBinding 需要清理。可使用下方操作清理当前命名空间内已过期授权。")}</p>
              {issued.warning ? <p className="text-xs text-warning">{issued.warning}</p> : null}
            </CardContent>
          </Card>
        ) : (
          <Card><CardContent className="flex min-h-56 flex-col items-center justify-center gap-3 py-10 text-center text-sm text-muted-foreground"><KeyRound className="h-7 w-7" /><p>{tr("填写有期限的命名空间权限后签发 Token。")}</p><p className="max-w-md text-xs">{tr("Dosh 不保存 Token。签发的身份拥有独立 RBAC，不会复用当前登录用户身份。")}</p></CardContent></Card>
        )}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Clock3 className="h-4 w-4" />{tr("过期授权清理")}</CardTitle><CardDescription>{tr("清理当前命名空间内由 Dosh 签发且已过期的 ServiceAccount、Role 和 RoleBinding。")}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {cleanup.isError ? <ErrorState error={cleanup.error} /> : null}
            <Button type="button" variant="outline" className="w-full" disabled={!namespace || cleanup.isPending} onClick={() => cleanup.mutate(undefined, { onSuccess: (result) => toast.success(result.deleted > 0 ? tr("已清理 {{v0}} 个过期授权", { v0: result.deleted }) : tr("当前命名空间没有过期授权")) })}>{cleanup.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}{cleanup.isPending ? tr("正在清理…") : tr("清理 {{v0}} 的过期授权", { v0: namespace || "当前命名空间" })}</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function toAccessTokenRule(rule: GrantRuleDraft): AccessTokenRule {
  const subresource = rule.subresource.trim();
  const resourceName = rule.resourceName.trim();
  const resources = rule.manualResource ? splitRuleResources(rule.manualResourceText) : rule.resources;
  return {
    verbs: rule.verbs,
    apiGroups: [rule.apiGroup.trim()],
    resources: resources.map((resource) => subresource ? `${resource}/${subresource}` : resource),
    ...(resourceName ? { resourceNames: [resourceName] } : {}),
  };
}

export function AccessReviewPage() {
  const session = useSessionQuery();
  const [tab, setTab] = useState<AccessTab>("current");
  const admin = Boolean(session.data?.user.admin);
  const effectiveTab = tab === "issue" && !admin ? "current" : tab;
  return (
    <>
      <PageHeader title={tr("权限与检查")} breadcrumb={tr("其他功能 / 权限与检查")} description={tr("检查当前身份或指定 Token 的 Kubernetes 权限，并由管理员签发有时效的命名空间级访问 Token。")} />
      <Tabs value={effectiveTab} onValueChange={(value) => setTab(value as AccessTab)}>
        <TabsList aria-label={tr("权限与检查模式")}>
          <TabsTrigger value="current">{tr("当前身份")}</TabsTrigger>
          <TabsTrigger value="token">{tr("Token 检查")}</TabsTrigger>
          {admin ? <TabsTrigger value="issue">{tr("签发 Token")}</TabsTrigger> : null}
        </TabsList>
        <TabsContent value="current"><AccessCheckPanel mode="current" /></TabsContent>
        <TabsContent value="token"><AccessCheckPanel mode="token" /></TabsContent>
        {admin ? <TabsContent value="issue"><AccessTokenIssuePanel /></TabsContent> : null}
      </Tabs>
    </>
  );
}
