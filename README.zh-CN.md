<div align="center">
  <img src="web/public/favicon.svg" width="72" height="72" alt="Dosh" />

  <h1>Dosh</h1>

  <p><strong>面向 Kubernetes 日常运维的轻量级可视化控制台</strong></p>

  <p>一个二进制，提供集群总览、固定与通用资源视图、一键故障诊断、工作负载日志聚合、Helm 诊断与受控回滚、权限检查、网络、配置、存储、事件、YAML 创建与审计能力。</p>

  <p><a href="#快速开始">快速开始</a> · <a href="#产品截图">产品截图</a> · <a href="#功能一览">功能一览</a> · <a href="#部署与配置">部署与配置</a> · <a href="#认证与权限">认证与权限</a> · <a href="#本地开发">本地开发</a> · <a href="docs/operations-runbook.md">运维手册</a></p>

  <p><sub><a href="README.md">English</a> · <strong>简体中文</strong></sub></p>
</div>

## Dosh 是什么

Dosh 是一套自研的 Kubernetes 运维控制台，面向平台团队、SRE 和日常运维人员。它以华为云 CCE 的信息层级和操作习惯为参考，重新设计了视觉与交互，让常见运维任务在一个界面中完成，而不是在多个 `kubectl` 命令、日志窗口和 YAML 编辑器之间来回切换。

Dosh 不替代 Kubernetes，也不绕过 Kubernetes。所有身份、权限和资源操作最终都由 API Server、TokenReview、SubjectAccessReview 和 RBAC 决定。

### 核心特点

- **轻量部署**：前端通过 `go:embed` 打包进 Go 二进制，不依赖外部数据库或集群内 Agent；运行时使用 distroless 非 root 镜像。
- **Kubernetes 原生权限**：默认使用 Bearer Token 登录，也支持 OIDC 和本地管理员模式；默认不另建用户体系，不替用户提升权限。
- **日常运维闭环**：覆盖节点、工作负载、Pod、日志与终端、Helm Release、Service、Ingress、ConfigMap、Secret、PVC、命名空间、事件、权限检查和审计。
- **安全可控**：写操作经过 RBAC、CSRF、资源版本锁和审计；支持全局只读模式、危险操作确认和 YAML Dry Run。
- **HTTP/HTTPS 一体**：同一个二进制支持两种传输模式；HTTPS 证书可从 Secret 只读挂载并热加载。
- **移动端可用**：列表、搜索、弹窗和详情页在 320px/390px、大字体和 Android 视口下执行页面级溢出与弹窗边界验收。

## 产品截图

<p align="center">
  <img src="docs/images/readme/overview.png" alt="Dosh 集群总览" />
</p>

| 工作负载 | 集群事件 |
|---|---|
| ![工作负载](docs/images/readme/workloads.png) | ![集群事件](docs/images/readme/events.png) |

![YAML 创建](docs/images/readme/yaml-create.png)

> 截图来自真实控制台。控制台默认使用英文，可随时切换为简体中文；语言选择会持久化，并同步到用户偏好。

## 功能一览

| 模块 | 主要能力 |
|---|---|
| 集群总览 | 集群版本、CNI、节点与 Pod 健康度、工作负载数量、CPU/内存使用和调度容量；Metrics API 不可用时自动回退到 requests 数据 |
| 节点管理 | 节点状态、角色、容量、标签、污点、Pod 分布、事件和日志；按权限执行停止/恢复调度，以及带 PodDisruptionBudget 预检的排空计划与执行 |
| 工作负载 | Deployment、StatefulSet、DaemonSet、Job、CronJob；详情、实例、多应用容器、Init Container、容器配置、关联 Service、事件、日志和 YAML；Deployment 展示发布进度与 ReplicaSet，StatefulSet 展示 Partition，DaemonSet 展示滚动发布状态，Job/CronJob 展示批处理结果与近期 Job |
| 应用工作台 | 以命名空间为应用边界，聚合工作负载、Pod、Service、Ingress、ConfigMap、PVC、HPA、PDB 和近期 Warning 事件；提供就绪汇总、依赖关系与健康问题解释，并支持在工作台内查看详情、日志、扩缩容和滚动重启；单类数据无权访问时保留其他区域并明确降级 |
| 工作负载操作 | 创建 Deployment、StatefulSet、DaemonSet、Job、CronJob，支持多应用容器、Init Container、ConfigMap/Secret/PVC 存储卷与挂载、Secret/ConfigMap/FieldRef 环境变量来源、HTTP/TCP/Exec/gRPC 探针、ImagePullSecrets、RuntimeClass、优雅终止时间、NodeSelector、容忍、节点亲和性、拓扑分布、ServiceAccount、PriorityClass 和 Pod/容器 SecurityContext；扩缩容、滚动重启、更新镜像、暂停/恢复 CronJob、调整 Deployment 的暂停状态与 maxSurge/maxUnavailable、设置 StatefulSet Partition、配置 DaemonSet maxSurge/maxUnavailable、指定容器并覆盖 Command/Args 从 CronJob 立即执行一次性 Job、完成 Job 参数配置、删除、查看发布历史及回滚前 Pod 模板 Diff 并回滚，以及按资源级权限编辑 YAML |
| Pod | 状态、普通/Init/Ephemeral Container、重启次数、资源、归属控制器与节点深链、事件、日志和 YAML；在具备 `pods/exec` 权限时提供经审计的浏览器交互终端，并允许有权限的用户为无 Shell 镜像创建受控的 Ephemeral 调试容器；具备 `pods/portforward` 权限时可创建回环、限时、自动回收的 Pod/Service 临时 HTTP 隧道 |
| 一键故障诊断 | 对 Pod、Deployment、StatefulSet、DaemonSet、Job、CronJob、Service、Ingress、PVC 和 Node 提供只读、确定性、证据驱动的诊断；按严重程度展示检查项、原因、证据、相关资源与可复制的 `kubectl` 命令，不自动执行修复。事件和有界近期日志受 Kubernetes RBAC 约束，权限不足时会明确降级为“跳过”，不会中断其余检查 |
| 日志 | 单 Pod 实时日志，以及最多 20 条 Pod/容器流的受控工作负载级聚合；支持容器、上一实例、行数、时间戳、时间范围、来源前缀、关键词过滤和逐流权限 warning |
| Helm | 管理员登记受控 HTTP/HTTPS 或 OCI Chart 仓库、可搜索目录、Chart 详情、固定版本与 SHA-256 校验、values.schema.json 预检、安装/升级计划审阅和操作记录；支持从 Chart 目录更换版本升级已有 Release，也支持从 Helm Secret 查看 Release、values、渲染清单、Notes、warning、revision 历史、任意两个 revision 间的 values/清单 Diff，以及受控回滚和增量 Values 升级。常见敏感键与 Secret 载荷在服务端遮蔽；安装、升级、卸载和回滚均强制输入 Release 名称确认，并经过 Kubernetes RBAC、只读模式、impersonation 和审计。 |
| 权限检查 | 解释当前身份的 SubjectAccessReview 结果，区分 Dosh 只读模式与 RBAC 拒绝，并生成对应的 `kubectl auth can-i` 命令 |
| 弹性与可用性 | 独立的 HPA 与 PDB 管理流程：CPU/内存扩缩目标、副本上下限、当前指标与 Condition 解释、minAvailable/maxUnavailable 中断预算、允许驱逐与健康副本说明、可搜索工作负载选择、创建前 Dry Run、基于 resourceVersion 的并发保护、按 RBAC 显隐操作，以及带审计的创建/更新/删除 |
| 网络 | Service 与 Ingress 列表和详情；按权限创建、编辑、删除 ClusterIP、NodePort、LoadBalancer 和 Ingress；动态发现 GatewayClass、Gateway、HTTPRoute、GRPCRoute；解释 NetworkPolicy 的 selector、默认拒绝、DNS 风险与双向规则；静态推演 Pod → Service 的 DNS、端口、EndpointSlice 和 Egress/Ingress 策略路径；识别 Istio/Linkerd 并提供通用资源入口，不托管 Service Mesh 控制面 |
| 配置与密钥 | ConfigMap、Secret 的查看、创建、编辑、删除、数据查看和 YAML；Secret 数据仅对有权限且经过审计的请求返回 |
| 存储 | StorageClass、CSI PersistentVolume、PVC 的结构化创建/编辑/删除；PVC 扩容前置检查与进度、回收与绑定影响提示；CSI VolumeSnapshot 列表、创建、删除和快照恢复；未安装快照 CRD 时自动降级并给出明确说明 |
| 命名空间 | 创建、详情、YAML 和受保护的级联删除；`default` 与 `kube-*` 始终拒绝删除 |
| 事件 | 集群事件检索、命名空间过滤、Warning 识别、对象快速跳转和实时事件流 |
| 资源浏览器 | 通过 Kubernetes API Discovery 浏览全部 served version 的内置资源与 CRD 类型；按 API Group、Kind、资源名筛选并切换版本；提供收藏、最近资源、保存视图、隐藏列、通用列表/详情/事件、可筛选的跨资源关系拓扑、带字段搜索的 Schema 动态表单、StatefulSet/DaemonSet/Job/CronJob/PV/StorageClass 推荐模板、YAML 创建/编辑/删除、变更 Diff、本地模板/草稿恢复、全屏编辑和 Owner References，所有读写均受 Kubernetes RBAC 约束；通用 Secret 写入仍由专用页面承担 |
| YAML 创建 | 按模板编辑、本地模板与最近草稿恢复、Dry Run、创建或 Server-Side Apply；支持多文档顺序提交和常用内置资源白名单；CRD 与其他已发现资源通过资源浏览器的 Schema/YAML 双模式写入，高风险资源需要名称二次确认 |
| 集群配置 | Kubernetes 版本、平台、CNI、控制面地址、DNS 域名、Pod/Service 网段和节点 Pod CIDR |
| 审计 | 查看认证与写操作审计记录，按服务端实际动作目录筛选，并将当前筛选快照导出为 CSV/JSON；导出行为本身也会留痕。审计同时写入标准输出，可选 HTTPS Webhook 和 HMAC 签名 |
| 服务端证书 | 查看 HTTPS 证书有效期、SAN、密钥算法、指纹和加载状态；证书更新后按周期热加载 |
| 本地化 | 提供英文与简体中文界面及 API 文案，默认英文且不跟随浏览器语言；Dosh 自身生成的标签、校验错误、诊断结论和动态服务端文案通过 `Accept-Language` 本地化，Kubernetes 与用户产生的内容保持原样。登录页与顶栏均可切换语言，选择会跨刷新保留并同步到当前用户偏好 |

## 设计原则

### 权限跟随 Kubernetes

Dosh 不保存用户的 Kubernetes 凭据，也不使用独立的角色系统。Token 登录流程如下：

1. 服务端使用 `TokenReview` 校验 Token 身份。
2. 服务端创建加密 HttpOnly 会话 Cookie，Token 不进入 Cookie、浏览器存储或审计日志。
3. 业务请求通过 impersonation 使用当前用户身份访问 API Server。
4. 页面按钮和 API 操作分别通过 `SubjectAccessReview` 判断权限。

因此，用户在 Dosh 中能看到的资源和能执行的操作，与直接使用 `kubectl` 时保持一致。

### 写操作默认谨慎

- 删除、重启、暂停和级联操作需要明确确认；删除工作负载和命名空间需要输入资源名称。
- 更新资源时携带 `resourceVersion`，避免覆盖其他操作者的并发修改。
- YAML 创建先执行 Dry Run，再根据目标资源是否存在检查 `create` 或 `update`/`patch` 权限。
- 所有写操作、认证事件和敏感数据读取都会生成审计记录。
- 可通过 `runtime.readOnly=true` 将整个控制台切换为只读。

### 单二进制、低依赖

```text
浏览器
  └─ HTTP / HTTPS :32626
       └─ Go BFF + 内嵌 React SPA
            ├─ 认证、RBAC、CSRF、审计
            ├─ client-go → Kubernetes API Server
            ├─ SSE 事件流 / Pod 日志流
            └─ metrics.k8s.io（可选）
```

后端采用 `http → app → domain` 的依赖方向，`platform/kube` 只实现上层定义的最小端口。路由、业务用例和 Kubernetes 适配层保持分离，API 契约以 [`api/openapi.yaml`](api/openapi.yaml) 为唯一来源。

## 快速开始

### 前置条件

- Kubernetes `1.30+`
- Helm `3.x`
- 可访问 Kubernetes API 的集群凭据
- 一个可用的 Dosh 镜像仓库；或从源码构建镜像

### 1. 创建命名空间和会话密钥

```bash
kubectl create namespace dosh

kubectl -n dosh create secret generic dosh-auth \
  --from-literal=session-key="$(openssl rand -base64 48)"
```

### 2. 准备 HTTPS 证书（生产推荐）

证书的 SAN 必须包含实际访问地址。创建标准 TLS Secret：

```bash
kubectl -n dosh create secret tls dosh-tls \
  --cert=/path/to/tls.crt \
  --key=/path/to/tls.key
```

如只做隔离环境体验，也可以略过 TLS Secret，并在部署时关闭 TLS。

> 不要在生产环境通过明文 HTTP 传输 Token 或 Secret 数据。

### 3. 安装 Dosh

默认 Chart 从 GHCR 拉取镜像，使用 NodePort `32626`、2 副本和跨节点反亲和：

```bash
helm upgrade --install dosh oci://ghcr.io/kube-dosh/charts/dosh \
  --namespace dosh \
  --create-namespace \
  --version 0.1.10 \
  --set runtime.clusterName=my-cluster
```

HTTP 试用部署可以使用完整命令：

```bash
helm upgrade --install dosh oci://ghcr.io/kube-dosh/charts/dosh \
  --namespace dosh \
  --create-namespace \
  --version 0.1.10 \
  --set runtime.clusterName=my-cluster \
  --set tls.enabled=false \
  --set auth.cookieSecure=false
```

检查发布状态：

```bash
helm -n dosh status dosh
kubectl -n dosh rollout status deployment/dosh
```

HTTPS 部署访问 `https://<node-ip>:32626`；HTTP 试用部署访问 `http://<node-ip>:32626`。首次打开会进入登录页。

### 4. 登录

默认认证模式为 Kubernetes Token。准备一个具备目标集群权限的 ServiceAccount，并签发短期 Token：

```bash
kubectl -n <namespace> create token <service-account> --duration=1h
```

将输出粘贴到登录页即可。Token 的权限取决于对应身份的 RBAC；Dosh 不会自动授予集群权限。

仅用于隔离体验时，可以创建一个临时管理员：

```bash
kubectl -n dosh create serviceaccount dosh-admin
kubectl create clusterrolebinding dosh-admin \
  --clusterrole=cluster-admin \
  --serviceaccount=dosh:dosh-admin
kubectl -n dosh create token dosh-admin --duration=1h
```

生产环境应使用最小权限 ServiceAccount 或 OIDC 身份，不要长期分发 `cluster-admin` Token。

## 构建镜像

```bash
make web-install
make build

make image TAG=0.1.8
make push  TAG=0.1.8
```

默认镜像名为 `ghcr.io/kube-dosh/dosh:0.1.8`。需要推送到其他仓库时，通过 `IMAGE` 覆盖：

```bash
IMAGE=registry.example.com/dosh/dosh make image TAG=0.1.8
```

`make build` 会先构建前端并生成 `web/dist`，随后将静态资源嵌入 `bin/dosh`。运行镜像只包含该二进制。

## 部署与配置

主要 Helm 配置位于 [`deploy/helm/dosh/values.yaml`](deploy/helm/dosh/values.yaml)：

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `replicaCount` | `2` | Dosh 副本数 |
| `image.repository` / `image.tag` | `ghcr.io/kube-dosh/dosh` / `0.1.8` | 公共镜像；生产建议固定 digest |
| `service.type` / `service.port` | `NodePort` / `32626` | 对外服务类型和容器端口 |
| `service.nodePort` | `32626` | NodePort 端口 |
| `tls.enabled` | `true` | 是否启用 HTTPS |
| `tls.existingSecret` | `dosh-tls` | 存放 `tls.crt` 与 `tls.key` 的 Secret |
| `auth.mode` | `token` | `token`、`oidc` 或 `local` |
| `rbac.localReadAllResources` | `true` | local 模式下授予全资源只读权限，支持资源浏览器浏览内置资源和 CRD；不影响 Token/OIDC 的用户级 RBAC |
| `auth.existingSecret` | `dosh-auth` | 会话密钥等敏感配置 |
| `auth.sessionTTL` | `8h` | 登录会话有效期，最大 8 小时 |
| `runtime.clusterName` | `kubedo-lab` | 控制台展示的集群名称 |
| `runtime.readOnly` | `false` | 是否禁用全部写操作 |
| `egress.proxy.mode` | `environment` | 统一出站策略：`environment`、`explicit` 或 `direct` |
| `egress.proxy.httpProxy` / `httpsProxy` | `""` | `explicit` 模式下的代理地址；代理认证只能通过 Secret 注入 |
| `egress.proxy.existingSecret` | `""` | 提供 `DOSH_EGRESS_PROXY_USERNAME` / `DOSH_EGRESS_PROXY_PASSWORD` 的 Secret |
| `egress.proxy.ca.existingConfigMap` | `""` | 代理 TLS 检查所需的自定义 CA ConfigMap |
| `networkPolicy.outboundProxy.ipBlocks` | `[]` | NetworkPolicy 下允许访问代理的 CIDR；`explicit` 模式开启 NetworkPolicy 时必填 |
| `networkPolicy.runtimeManagement.enabled` | `false` | 允许 Dosh 保存运行时代理时自动维护独立的精确代理 NetworkPolicy |
| `updateCheck.enabled` | `false` | 是否启用 Dosh 更新检查；只提示版本，不自动升级 |
| `updateCheck.url` / `channel` | GitHub Releases / `stable` | 更新源、稳定版或预发布通道 |
| `audit.webhook.enabled` | `false` | 是否向 HTTPS 审计接收端投递事件 |
| `networkPolicy.enabled` | `true` | 是否创建默认网络策略 |

### 统一出站网络

Helm Chart 拉取、OCI Chart、镜像仓目录/Tag 探测、OIDC 发现与 Token 交换、审计 Webhook 和 Dosh 更新检查统一经过 `internal/platform/egress` 客户端工厂。修改代理策略不需要分别配置各个功能；新接入的外部拉取能力也不应绕过该工厂。

- `environment`：读取容器环境的 `HTTP_PROXY`、`HTTPS_PROXY` 和 `NO_PROXY`，适合由集群注入代理。
- `explicit`：使用 `egress.proxy.httpProxy` / `httpsProxy` / `noProxy`。URL 中禁止写入用户名、密码或查询参数，凭据通过 Kubernetes Secret 注入。
- `direct`：强制直连，忽略环境代理。

Kubernetes API、Pod Exec、日志流、Port-forward 和浏览器访问始终直连集群，不经过业务出站代理。开启 NetworkPolicy 时必须显式放行代理 CIDR，Chart 不会自动使用 `0.0.0.0/0` 兜底：

```yaml
egress:
  proxy:
    mode: explicit
    httpsProxy: https://proxy.operations.example.test:8443
    noProxy: .svc,.cluster.local,kubernetes.default.svc
    existingSecret: dosh-egress-proxy
    ca:
      existingConfigMap: dosh-egress-ca

networkPolicy:
  outboundProxy:
    ipBlocks:
      - 10.20.0.0/24
    ports:
      - 8443
  runtimeManagement:
    enabled: true
    policyName: ""

updateCheck:
  enabled: true
  channel: stable
```

系统信息页 `/system` 展示版本、构建时间、Go 版本、Chart 版本、认证模式、只读状态和脱敏后的代理状态，并可复制诊断信息。更新检查只有管理员可以手动触发，且只展示状态和 Release Notes 链接。

开启 `networkPolicy.runtimeManagement.enabled` 后，保存代理前会解析目标域名到具体 IP，并只放行对应的 `/32` 或 `/128` 与端口；更换代理地址不再需要人工升级 Helm。切回 `direct` 或 `bootstrap` 会删除专用策略。未开启时，页面预检会明确列出需要写入 `outboundProxy` 的精确 CIDR 和端口。

TLS 证书更新后，Dosh 默认每 30 秒检查一次挂载文件并热加载，不需要重启 Pod。详细证书、审计、网络策略和回滚流程见 [`docs/operations-runbook.md`](docs/operations-runbook.md)。

## 认证与权限

| 模式 | 适用场景 | 说明 |
|---|---|---|
| `token` | 默认模式、ServiceAccount、自动化运维 | 通过 `TokenReview` 校验，按用户身份访问集群 |
| `oidc` | 企业统一身份 | Authorization Code + PKCE，校验 issuer、audience、state 和 nonce |
| `local` | 无 IdP 的隔离环境 | 本地管理员用户名和密码哈希，仍按配置权限操作集群 |

认证模式通过 `auth.mode` 配置。OIDC 的组织映射、CA、管理员组和回滚方式见运维手册。

## 兼容性与边界

- **Kubernetes**：Chart 要求 Kubernetes `1.30+`。
- **Metrics**：未安装 Metrics Server 时，CPU/内存展示 Pod requests 和节点 allocatable，不影响资源管理。
- **YAML 创建**：`/yaml/create` 使用受控的内置资源白名单，暂不开放 Namespace 和 Node；CRD 与其他已发现资源通过资源浏览器的 Schema 动态表单或 YAML 编辑器创建、更新和删除。Schema 不可用时回退 YAML，API Server Dry Run 仍是权威校验；Namespace、Node、CRD、准入 Webhook、集群 RBAC、PV/StorageClass 等高风险写入需要名称确认。Secret 通用写入关闭并继续使用专用页面。
- **存储**：StorageClass、CSI PersistentVolume 和 PVC 写入均受权限保护，提交前执行 API Server Dry Run，更新与删除要求 resourceVersion。仅当关联 StorageClass 设置 `allowVolumeExpansion=true` 时才允许 PVC 扩容；默认 StorageClass 与 `kube-*` 受删除保护。检测到 `snapshot.storage.k8s.io` 时自动启用 VolumeSnapshot，否则快照页保持可用并明确说明缺失的 CRD 或控制器。
- **Secret**：拥有读取权限的用户可以查看 Secret 数据；该行为受 RBAC 约束并写入审计，不提供额外的二次遮蔽层。
- **浏览器**：遵循同一套响应式界面，建议使用较新的 Chrome、Edge、Firefox 或 Safari。

## 本地开发

前置条件：Go `1.26+`、Node.js `24+`、npm，以及可访问 Kubernetes 的 kubeconfig。

```bash
make web-install

export DOSH_SESSION_KEY="$(openssl rand -base64 48)"
export DOSH_AUTH_MODE=token
export DOSH_CLUSTER_NAME=dev-cluster
export DOSH_READ_ONLY=false

make web-build
go run ./cmd/dosh
```

前端开发服务器：

```bash
cd web
npm run dev
```

访问 `http://127.0.0.1:5173`。Vite 会将 `/api`、`/healthz` 和 `/readyz` 代理到 `http://127.0.0.1:32626`。

常用质量检查：

```bash
make verify
make web-e2e-container
```

完整的测试矩阵、Playwright 隔离约束和发布门禁见运维手册。

## 项目结构

```text
cmd/dosh/                程序入口
internal/bootstrap/      依赖装配、Router 和生命周期
internal/modules/        按业务模块拆分的 http / app / domain
internal/platform/       Kubernetes、配置、审计等基础设施适配
web/                     React + TypeScript + Tailwind + shadcn 风格组件
api/openapi.yaml         API 契约
deploy/helm/dosh/        Helm Chart
docs/                    需求、方案、路线图和运维手册
scripts/                 构建、验证和发布辅助脚本
```

## 文档

- [运维手册](docs/operations-runbook.md)：部署、证书、Token、审计、回滚和故障排查
- [NFS 挂载卷](docs/nfs-persistence.md)：可选 RWX 卷的部署与挂载检查
- [Helm Chart 管理](docs/helm-chart-management.md)：受控仓库、凭据、计划审阅、RBAC 和生命周期操作
- [EARS 实施计划](docs/ears-implementation-plan.md)：需求、验收标准和实施步骤
- [集群管理路线图](docs/cluster-management-roadmap.md)：后续能力规划
- [商用化 TODO](docs/commercialization-todo.md)：外部依赖和商业化门禁
- [GitHub 发布流水线](docs/github-release.md)：标签发布、双架构产物、GHCR 镜像和 Helm OCI Chart
- [OpenAPI 契约](api/openapi.yaml)：REST API 定义

---

如果你正在寻找一个轻量、贴近 Kubernetes 权限模型、适合内网和移动端日常运维的控制台，Dosh 就是为此而构建的。

## License

Apache License 2.0，详见 [LICENSE](LICENSE)。
