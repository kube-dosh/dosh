import { tr } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Boxes,
  Loader2,
  PackageCheck,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type {
  HelmChartDetail,
  HelmChartOperation,
  HelmChartPlan,
  HelmExecutionOptionsInput,
  HelmOperationResource,
} from "@/api/types";
import {
  NamespacePicker,
  type NamespacePlan,
} from "@/components/layout/namespace-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  defaultHelmExecutionOptions,
  HelmExecutionOptionsFields,
} from "@/features/helm/helm-execution-options";

type Mode = "install" | "upgrade";

const helmOperationPollIntervalMS = 2_000;
const helmOperationPollTimeoutMS = 12 * 60_000;

const helmResourceStatusLabel: Record<HelmOperationResource["status"], string> =
  {
    pending: tr("等待执行"),
    waiting: tr("等待就绪"),
    ready: tr("已就绪"),
    failed: tr("失败"),
    created: tr("已创建"),
    unknown: tr("状态未知"),
  };

function helmResourceBadgeVariant(
  status: HelmOperationResource["status"],
): "default" | "secondary" | "success" | "warning" | "destructive" | "outline" {
  switch (status) {
    case "ready":
      return "success";
    case "failed":
      return "destructive";
    case "waiting":
      return "warning";
    case "created":
      return "default";
    case "unknown":
      return "outline";
    default:
      return "secondary";
  }
}

function HelmOperationProgress({
  operation,
}: {
  operation: HelmChartOperation;
}) {
  const resources = useMemo(() => {
    const priority: Record<HelmOperationResource["status"], number> = {
      failed: 0,
      waiting: 1,
      unknown: 2,
      pending: 3,
      created: 4,
      ready: 5,
    };
    return [...(operation.resources ?? [])].sort(
      (left, right) => priority[left.status] - priority[right.status],
    );
  }, [operation.resources]);
  const completed = resources.filter(
    (resource) => resource.status === "ready" || resource.status === "created",
  ).length;
  const waiting = resources.filter(
    (resource) => resource.status === "waiting" || resource.status === "pending",
  ).length;
  const failed = resources.filter(
    (resource) => resource.status === "failed",
  ).length;
  const running =
    operation.status === "pending" || operation.status === "running";
  const summary = running
    ? tr("Helm 操作执行中{{v0}}", { v0: resources.length > 0 ? ` · 已就绪 ${completed}/${resources.length}${waiting > 0 ? ` · 等待 ${waiting}` : ""}${failed > 0 ? ` · 失败 ${failed}` : ""}` : "" })
    : operation.status === "failed"
      ? tr("操作失败：{{v0}}", { v0: operation.message ?? "未知错误" })
      : tr("操作成功，Revision {{v0}}", { v0: operation.revision ?? "—" });

  return (
    <section
      role="status"
      aria-live="polite"
      className={`min-w-0 overflow-hidden rounded-md border text-xs ${operation.status === "failed" ? "border-destructive/30 bg-destructive/10 text-destructive-strong" : operation.status === "success" ? "border-success/30 bg-success/5 text-success" : "border-primary/30 bg-primary/5 text-primary"}`}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2">
        {running ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
        ) : null}
        <span className="min-w-0 break-words font-medium">{summary}</span>
        {running && resources.length > 0 ? (
          <span className="text-[11px] font-normal text-muted-foreground">
            {tr("资源状态每 3 秒刷新")}
          </span>
        ) : null}
      </div>
      {resources.length > 0 ? (
        <div className="max-h-72 space-y-2 overflow-y-auto border-t px-3 py-2">
          {resources.map((resource) => (
            <div
              key={`${resource.apiVersion}/${resource.kind}/${resource.namespace ?? ""}/${resource.name}`}
              className={`min-w-0 rounded-md border bg-background/70 px-2.5 py-2 ${resource.status === "failed" ? "border-destructive/35" : resource.status === "waiting" ? "border-warning/35" : ""}`}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <Badge variant={helmResourceBadgeVariant(resource.status)}>
                  {helmResourceStatusLabel[resource.status]}
                </Badge>
                <Badge variant="secondary" className="max-w-full">
                  <span className="truncate">{resource.kind}</span>
                </Badge>
                {resource.hook ? <Badge variant="outline">{tr("Hook")}</Badge> : null}
                {resource.crd ? <Badge variant="outline">{tr("CRD")}</Badge> : null}
                <span className="min-w-0 flex-1 break-all text-left font-mono text-[11px] text-foreground">
                  {resource.namespace ? `${resource.namespace}/` : ""}
                  {resource.name}
                </span>
              </div>
              {resource.message ? (
                <p className="mt-1 break-words text-[11px] font-normal text-muted-foreground">
                  {resource.message}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export function HelmInstallDialog({
  chart,
  open,
  onOpenChange,
  initialNamespace,
  initialCreateNamespace,
  initialReleaseName,
  onInstalled,
}: {
  chart: HelmChartDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialNamespace?: string;
  initialCreateNamespace?: boolean;
  initialReleaseName?: string;
  onInstalled?: (operation: HelmChartOperation) => void;
}) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("install");
  const [namespace, setNamespace] = useState("");
  const [namespacePlan, setNamespacePlan] = useState<NamespacePlan>();
  const [releaseName, setReleaseName] = useState("");
  const [version, setVersion] = useState(chart.version);
  const [manualVersion, setManualVersion] = useState(false);
  const [manualRelease, setManualRelease] = useState(false);
  const [values, setValues] = useState(chart.values || "{}");
  const [options, setOptions] = useState<HelmExecutionOptionsInput>({
    ...defaultHelmExecutionOptions,
  });
  const [plan, setPlan] = useState<HelmChartPlan>();
  const [operation, setOperation] = useState<HelmChartOperation>();
  const [confirmation, setConfirmation] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setMode("install");
    setNamespace(initialNamespace ?? "");
    setNamespacePlan(undefined);
    setReleaseName(initialReleaseName ?? "");
    setVersion(chart.version);
    setManualVersion(false);
    setManualRelease(false);
    setValues(chart.values || "{}");
    setOptions({
      ...defaultHelmExecutionOptions,
      createNamespace: initialCreateNamespace ?? false,
    });
    setPlan(undefined);
    setOperation(undefined);
    setConfirmation("");
    setIdempotencyKey("");
    setError("");
  }, [open, chart.repositoryId, chart.name, chart.version, chart.values, initialCreateNamespace, initialNamespace, initialReleaseName]);

  useEffect(() => {
    if (!open || !namespacePlan || plan) return;
    setOptions((current) =>
      current.createNamespace === namespacePlan.createRequired
        ? current
        : { ...current, createNamespace: namespacePlan.createRequired },
    );
  }, [namespacePlan, open, plan]);

  const releases = useQuery({
    queryKey: ["helm-releases", namespace],
    queryFn: () => api.helmReleases(namespace),
    enabled: open && mode === "upgrade" && Boolean(namespace),
    retry: false,
    staleTime: 15_000,
  });

  const versionOptions = useMemo(
    () =>
      chart.versions.map((item) => ({
        value: item.version,
        label: `v${item.version}${item.appVersion ? ` · app ${item.appVersion}` : ""}${item.deprecated ? tr(" · 已弃用") : ""}`,
      })),
    [chart.versions],
  );
  const releaseOptions = useMemo(
    () =>
      (releases.data?.items ?? []).map((item) => ({
        value: item.name,
        label: `${item.name} · rev ${item.revision} · ${item.status}`,
      })),
    [releases.data?.items],
  );

  const invalidatePlan = () => {
    setPlan(undefined);
    setOperation(undefined);
    setConfirmation("");
    setIdempotencyKey("");
    setError("");
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    setManualRelease(false);
    setValues(
      next === "upgrade"
        ? ""
        : version === chart.version
          ? chart.values || "{}"
          : "",
    );
    invalidatePlan();
  };
  const changeNamespace = (next: string) => {
    setNamespace(next);
    setReleaseName("");
    setManualRelease(false);
    invalidatePlan();
  };
  const changeRelease = (next: string) => {
    setReleaseName(next);
    invalidatePlan();
  };
  const changeVersion = (next: string) => {
    setVersion(next);
    setManualVersion(false);
    if (mode === "install") {
      setValues(next === chart.version ? chart.values || "{}" : "");
    }
    invalidatePlan();
  };
  const changeValues = (next: string) => {
    setValues(next);
    invalidatePlan();
  };
  const changeOptions = (next: HelmExecutionOptionsInput) => {
    setOptions(next);
    invalidatePlan();
  };

  const planMutation = useMutation({
    mutationFn: () =>
      api.planHelmChart({
        repositoryId: chart.repositoryId,
        chartName: chart.name,
        version,
        digest: chart.versions.find((item) => item.version === version)?.digest,
        mode,
        namespace,
        releaseName,
        values,
        options,
      }),
    onSuccess: (result) => {
      setPlan(result);
      setOperation(undefined);
      setConfirmation("");
      setIdempotencyKey(`dosh-helm-${crypto.randomUUID()}`);
      setError("");
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const waitForOperation = async (initial: HelmChartOperation) => {
    let current = initial;
    setOperation(current);
    const deadline = Date.now() + helmOperationPollTimeoutMS;
    while (current.status === "pending" || current.status === "running") {
      if (Date.now() >= deadline)
        throw new Error(
          tr("Helm 操作仍在执行，请稍后在 Helm Release 页面查看结果"),
        );
      await new Promise((resolve) =>
        window.setTimeout(resolve, helmOperationPollIntervalMS),
      );
      current = await api.helmChartOperation(current.id);
      setOperation(current);
    }
    if (current.status === "failed")
      throw new Error(current.message || tr("Helm 操作失败"));
    return current;
  };

  const executeMutation = useMutation({
    mutationFn: async () => {
      if (!plan) throw new Error(tr("请先生成安装计划"));
      const input = {
        repositoryId: chart.repositoryId,
        chartName: chart.name,
        version,
        digest: plan.digest,
        mode,
        namespace,
        releaseName,
        values,
        options: plan.options,
        planDigest: plan.planDigest,
        confirmation,
        idempotencyKey,
      };
      setError("");
      const started =
        mode === "install"
          ? await api.installHelmChart(input)
          : await api.upgradeHelmChart(input);
      return waitForOperation(started);
    },
    onSuccess: (result) => {
      setOperation(result);
      toast.success(
        mode === "install"
          ? tr("{{v0}} 安装完成", { v0: result.releaseName })
          : tr("{{v0}} 升级完成", { v0: result.releaseName }),
      );
      onOpenChange(false);
      if (onInstalled) {
        onInstalled(result);
        return;
      }
      void navigate({
        to: "/helm/releases/$namespace/$name",
        params: { namespace: result.namespace, name: result.releaseName },
      });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const canPlan = Boolean(
    namespace &&
    releaseName.trim() &&
    version.trim() &&
    !planMutation.isPending,
  );
  const canExecute = Boolean(
    plan &&
    confirmation.trim() === releaseName.trim() &&
    !executeMutation.isPending,
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!executeMutation.isPending) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-3xl overflow-y-auto p-4 sm:w-[calc(100%-2rem)] sm:p-6">
        <DialogHeader>
          <DialogTitle className="break-all">
            {mode === "install" ? tr("安装") : tr("升级")} {chart.name}
          </DialogTitle>
          <DialogDescription className="break-words">
            {tr("Dosh 会固定 Chart 版本和包摘要，在写入集群前逐项检查 Hook、CRD、资源冲突与 RBAC。")}
          </DialogDescription>
        </DialogHeader>

        {!plan ? (
          <div className="min-w-0 space-y-4">
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="helm-install-mode">{tr("操作类型")}</Label>
                <Select
                  value={mode}
                  onValueChange={(value) => changeMode(value as Mode)}
                >
                  <SelectTrigger id="helm-install-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="install">{tr("安装新 Release")}</SelectItem>
                    <SelectItem value="upgrade">{tr("升级已有 Release")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label>{tr("目标命名空间")}</Label>
                <NamespacePicker
                  id="helm-install-namespace"
                  label={tr("Chart 安装命名空间")}
                  value={namespace}
                  onChange={changeNamespace}
                  onPlanChange={setNamespacePlan}
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="helm-install-release">{tr("Release 名称")}</Label>
                {mode === "upgrade" &&
                releaseOptions.length > 0 &&
                !manualRelease ? (
                  <SearchableSelect
                    id="helm-install-release"
                    label={tr("Release")}
                    value={releaseName}
                    options={releaseOptions}
                    onChange={changeRelease}
                    onManualSelect={() => setManualRelease(true)}
                    placeholder={tr("选择要升级的 Release")}
                    searchPlaceholder={tr("搜索 Release…")}
                  />
                ) : (
                  <Input
                    id="helm-install-release"
                    value={releaseName}
                    onChange={(event) => changeRelease(event.target.value)}
                    placeholder="my-release"
                    maxLength={53}
                    className="font-mono"
                    autoComplete="off"
                    spellCheck={false}
                  />
                )}
                {mode === "upgrade" && manualRelease ? (
                  <button
                    type="button"
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                    onClick={() => setManualRelease(false)}
                  >
                    <ArrowLeft className="h-3 w-3" />
                    {tr("返回 Release 列表")}
                  </button>
                ) : null}
                {mode === "upgrade" && releases.isError ? (
                  <p className="text-xs text-warning">
                    {tr("无法读取该命名空间的 Release 列表，可直接输入名称。")}
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="helm-install-version">{tr("Chart 版本")}</Label>
                {!manualVersion && versionOptions.length > 0 ? (
                  <SearchableSelect
                    id="helm-install-version"
                    label={tr("Chart 版本")}
                    value={version}
                    options={versionOptions}
                    onChange={changeVersion}
                    onManualSelect={() => setManualVersion(true)}
                    placeholder={tr("选择 Chart 版本")}
                    searchPlaceholder={tr("搜索版本、appVersion…")}
                  />
                ) : (
                  <Input
                    id="helm-install-version"
                    value={version}
                    onChange={(event) => changeVersion(event.target.value)}
                    maxLength={128}
                    className="font-mono"
                    autoComplete="off"
                    spellCheck={false}
                  />
                )}
                {manualVersion ? (
                  <button
                    type="button"
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                    onClick={() => setManualVersion(false)}
                  >
                    <ArrowLeft className="h-3 w-3" />
                    {tr("返回版本列表")}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="helm-install-values">{tr("Values YAML")}</Label>
              <Textarea
                id="helm-install-values"
                value={values}
                onChange={(event) => changeValues(event.target.value)}
                className="min-h-44 max-h-72 resize-y font-mono text-xs"
                spellCheck={false}
                placeholder={
                  mode === "upgrade"
                    ? tr("留空保留 Release 当前 Values；填写的内容会作为增量覆盖。")
                    : tr("留空使用所选 Chart 版本的默认 Values。")
                }
              />
              <p className="text-xs text-muted-foreground">
                {mode === "upgrade"
                  ? tr("服务端会先合并 Release 当前 Values 与这里的增量，再用目标版本的 values.schema.json 校验；敏感字段在计划中遮蔽。")
                  : tr("安装时留空会使用所选 Chart 版本的默认 Values；服务端会用该版本的 values.schema.json 校验，并遮蔽敏感字段。")}
              </p>
            </div>

            <HelmExecutionOptionsFields
              idPrefix="helm-install-options"
              mode={mode}
              value={options}
              onChange={changeOptions}
              disabled={planMutation.isPending}
            />

            {error ? (
              <p
                role="alert"
                className="break-words rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive-strong"
              >
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                variant="outline"
                type="button"
                onClick={() => onOpenChange(false)}
                disabled={planMutation.isPending}
              >
                {tr("取消")}
              </Button>
              <Button
                type="button"
                onClick={() => planMutation.mutate()}
                disabled={!canPlan}
              >
                {planMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Boxes className="h-4 w-4" />
                )}
                {tr("生成安装计划")}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="min-w-0 space-y-4">
            <div className="grid min-w-0 gap-2 rounded-md border bg-muted/25 p-3 text-sm sm:grid-cols-2">
              <p className="min-w-0 break-all">
                <span className="text-muted-foreground">{tr("Release：")}</span>
                <span className="font-medium">
                  {plan.namespace}/{plan.releaseName}
                </span>
              </p>
              <p className="min-w-0 break-all">
                <span className="text-muted-foreground">{tr("Chart：")}</span>
                <span className="font-medium">
                  {plan.chartName} v{plan.chartVersion}
                </span>
              </p>
              <p className="min-w-0 break-all">
                <span className="text-muted-foreground">{tr("资源：")}</span>
                {plan.resources.length} {tr("项 ·")} {plan.hookCount} {tr("Hook")} ·{" "}
                {plan.crdCount} {tr("CRD")}
              </p>
              <p className="min-w-0 break-all">
                <span className="text-muted-foreground">{tr("执行策略：")}</span>
                {tr("超时")} {plan.options.timeoutSeconds}{tr("s · 历史")} {plan.options.maxHistory} {tr("个 ·")}{" "}
                {plan.options.wait ? tr("等待就绪") : tr("不等待")} ·{" "}
                {plan.options.atomic ? tr("原子回滚") : tr("非原子")}
              </p>
              {chart.schema ? (
                <p className="min-w-0 break-all">
                  <span className="text-muted-foreground">{tr("Values Schema：")}</span>
                  {tr("已通过校验")}
                </p>
              ) : null}
              <p className="min-w-0 break-all font-mono text-xs">
                <span className="text-muted-foreground">{tr("包摘要：")}</span>
                {plan.digest}
              </p>
              <p className="min-w-0 break-all font-mono text-xs">
                <span className="text-muted-foreground">{tr("计划摘要：")}</span>
                {plan.planDigest}
              </p>
            </div>

            {plan.supplyChain ? (
              <div className="min-w-0 rounded-md border border-success/25 bg-success/5 px-3 py-2 text-xs text-muted-foreground">
                <p className="font-medium text-success">{tr("OCI 供应链校验通过 ·")} {plan.supplyChain.policy}</p>
                <p className="mt-1 break-all font-mono">{tr("Manifest")} {plan.supplyChain.manifestDigest || "—"}</p>
                <p className="break-all font-mono">{tr("Chart 包")} {plan.supplyChain.chartDigest || "—"}</p>
                {plan.supplyChain.issuer ? <p className="mt-1 break-all">{tr("Issuer：")}{plan.supplyChain.issuer}</p> : null}
                {plan.supplyChain.subject ? <p className="mt-1 break-all">{tr("Subject：")}{plan.supplyChain.subject}</p> : null}
                {plan.supplyChain.keyFingerprint ? <p className="mt-1 break-all font-mono">{tr("Key：")}{plan.supplyChain.keyFingerprint}</p> : null}
                {plan.supplyChain.attestationVerified ? <p className="mt-1">{tr("in-toto Attestation 已验证")}</p> : null}
              </div>
            ) : null}

            {plan.warnings?.length ? (
              <div
                role="alert"
                className="space-y-1 rounded-md border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-warning"
              >
                {plan.warnings.map((warning, index) => (
                  <p
                    key={index}
                    className="flex min-w-0 items-start gap-2 break-words"
                  >
                    <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {warning}
                  </p>
                ))}
              </div>
            ) : null}

            {plan.crdCount > 0 || plan.hookCount > 0 ? (
              <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  {tr("已审核的计划会锁定 Chart 包摘要、Values、目标资源和当前 Revision；执行时若发生变化会拒绝写入。")}
                </span>
              </div>
            ) : null}

            <div className="min-w-0 space-y-2">
              <p className="text-sm font-medium">{tr("渲染资源预检")}</p>
              <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                {plan.resources.map((resource) => (
                  <div
                    key={`${resource.apiVersion}/${resource.kind}/${resource.namespace}/${resource.name}`}
                    className="min-w-0 rounded-md border px-3 py-2"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          resource.action === "create"
                            ? "success"
                            : resource.action === "delete"
                              ? "destructive"
                              : "warning"
                        }
                      >
                        {resource.action}
                      </Badge>
                      <Badge variant="secondary" className="max-w-full">
                        <span className="truncate">{resource.kind}</span>
                      </Badge>
                      {resource.hook ? (
                        <Badge variant="outline">{tr("Hook")}</Badge>
                      ) : null}
                      {resource.crd ? (
                        <Badge variant="outline">{tr("CRD")}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 break-all font-mono text-xs">
                      {resource.namespace ? `${resource.namespace}/` : ""}
                      {resource.name}
                    </p>
                    <p className="mt-0.5 break-all text-[11px] text-muted-foreground">
                      {resource.apiVersion} · {resource.resource}
                    </p>
                  </div>
                ))}
                {plan.resources.length === 0 ? (
                  <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">
                    {tr("该 Chart 不包含可部署资源。")}
                  </p>
                ) : null}
              </div>
            </div>

            <details className="min-w-0 rounded-md border">
              <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                {tr("查看脱敏后的渲染清单")}
              </summary>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words border-t bg-muted/20 p-3 text-xs">
                {plan.manifest || tr("（空）")}
              </pre>
            </details>

            <div className="min-w-0 space-y-1.5 rounded-md border border-warning/30 p-3">
              <Label htmlFor="helm-install-confirmation">
                {tr("输入 Release 名称确认")}
              </Label>
              <p className="text-xs text-muted-foreground">
                {tr("请输入")}{" "}
                <code className="break-all rounded bg-muted px-1 py-0.5 font-mono">
                  {plan.releaseName}
                </code>{" "}
                {tr("后执行。安装会真实修改集群。")}
              </p>
              <Input
                id="helm-install-confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="break-words rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive-strong"
              >
                {error}
              </p>
            ) : null}
            {operation ? <HelmOperationProgress operation={operation} /> : null}
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setPlan(undefined);
                  setError("");
                }}
                disabled={executeMutation.isPending}
              >
                <ArrowLeft className="h-4 w-4" />
                {tr("修改配置")}
              </Button>
              <Button
                type="button"
                onClick={() => executeMutation.mutate()}
                disabled={!canExecute}
              >
                {executeMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <PackageCheck className="h-4 w-4" />
                )}
                {mode === "install" ? tr("确认安装") : tr("确认升级")}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
