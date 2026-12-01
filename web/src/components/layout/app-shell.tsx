import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Activity, AppWindow, Bell, Boxes, ChevronDown, CircleDot, CloudCog, Database, FileCode2, FolderTree, HelpCircle, Info, Layers3,
  KeyRound, LayoutDashboard, LogOut, Menu, Moon, Network, PackageSearch, ScrollText, Search, Server, Settings2, ShieldCheck, Sun, X,
  type LucideIcon,
} from "lucide-react";
import { ApiError, api } from "@/api/client";
import type { Overview, SystemInfo } from "@/api/types";
import { sessionQueryKey, useSessionQuery } from "@/features/auth/use-session";
import { useOverviewQuery } from "@/features/overview/use-overview-query";
import { GlobalSearch } from "@/components/layout/global-search";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { useResourcePreferencesSync } from "@/features/preferences/use-preferences-sync";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

const nav: Array<{ href: string; label: string; icon: LucideIcon; adminOnly?: boolean; match: (path: string) => boolean }> = [
  { href: "/", label: tr("总览"), icon: LayoutDashboard, match: (path: string) => path === "/" },
  { href: "/workloads", label: tr("工作负载"), icon: Boxes, match: (path: string) => path.startsWith("/workloads") || path.startsWith("/pods") },
  { href: "/nodes", label: tr("节点管理"), icon: Server, match: (path: string) => path.startsWith("/nodes") },
  { href: "/network", label: tr("服务与路由"), icon: Network, match: (path: string) => path.startsWith("/network") },
  { href: "/configuration", label: tr("配置与密钥"), icon: Settings2, match: (path: string) => path.startsWith("/configuration") },
  { href: "/storage", label: tr("存储"), icon: Database, match: (path: string) => path.startsWith("/storage") },
  { href: "/namespaces", label: tr("命名空间"), icon: FolderTree, match: (path: string) => path.startsWith("/namespaces") },
  { href: "/events", label: tr("事件"), icon: Activity, match: (path: string) => path.startsWith("/events") },
  { href: "/helm/charts", label: "Helm", icon: PackageSearch, match: (path: string) => path.startsWith("/helm") },
  { href: "/resources", label: tr("资源浏览器"), icon: Layers3, match: (path: string) => path.startsWith("/resources") },
  { href: "/resilience", label: tr("弹性与可用性"), icon: Activity, match: (path: string) => path.startsWith("/resilience") },
];

const secondaryNav: Array<{ href: string; label: string; icon: LucideIcon; adminOnly?: boolean; match: (path: string) => boolean }> = [
  { href: "/applications", label: tr("应用工作台"), icon: AppWindow, match: (path: string) => path.startsWith("/applications") },
  { href: "/cluster/config", label: tr("集群配置"), icon: CloudCog, match: (path: string) => path.startsWith("/cluster/config") },
  { href: "/registries", label: tr("镜像仓库"), icon: Boxes, match: (path: string) => path.startsWith("/registries") },
  { href: "/access", label: tr("权限与检查"), icon: KeyRound, match: (path: string) => path.startsWith("/access") },
  { href: "/audit", label: tr("审计日志"), icon: ScrollText, adminOnly: true, match: (path: string) => path.startsWith("/audit") },
  { href: "/governance", label: tr("治理与策略"), icon: ShieldCheck, match: (path: string) => path.startsWith("/governance") },
  { href: "/system", label: tr("系统信息"), icon: Info, match: (path: string) => path.startsWith("/system") },
];

type ClusterPresentation = {
  name: string;
  label: string;
  connectionLabel: string;
  detail: string;
  dotClass: string;
};

function clusterPresentation(data: Overview | undefined, error: unknown): ClusterPresentation {
  if (error instanceof ApiError && error.status === 403) {
    return {
      name: tr("权限不足"),
      label: tr("无权限"),
      connectionLabel: tr("集群权限不足"),
      detail: tr("当前身份无法读取集群总览数据"),
      dotClass: "bg-destructive",
    };
  }
  if (error) {
    return {
      name: tr("集群状态不可用"),
      label: tr("连接失败"),
      connectionLabel: tr("集群状态不可用"),
      detail: tr("无法读取集群信息"),
      dotClass: "bg-destructive",
    };
  }
  if (!data?.cluster) {
    return {
      name: tr("读取集群信息"),
      label: tr("连接中"),
      connectionLabel: tr("正在读取集群状态"),
      detail: tr("正在连接 Kubernetes API"),
      dotClass: "animate-pulse bg-muted-foreground",
    };
  }
  const cluster = data.cluster;
  const name = cluster.name || tr("未知集群");
  const detail = `Kubernetes ${cluster.version || tr("版本未知")} · ${cluster.cni || tr("CNI 未知")}`;
  switch (cluster.status.toLowerCase()) {
    case "healthy":
      return { name, label: tr("正常"), connectionLabel: tr("集群连接正常"), detail, dotClass: "bg-success" };
    case "degraded":
      return { name, label: tr("部分异常"), connectionLabel: tr("集群部分异常"), detail, dotClass: "bg-warning" };
    case "unavailable":
      return { name, label: tr("不可用"), connectionLabel: tr("集群状态不可用"), detail, dotClass: "bg-destructive" };
    default:
      return { name, label: tr("状态未知"), connectionLabel: tr("集群状态未知"), detail, dotClass: "bg-muted-foreground" };
  }
}

export function AppShell() {
  const session = useSessionQuery();
  const overview = useOverviewQuery();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const systemInfo = useQuery<SystemInfo>({
    queryKey: ["system", "info"],
    queryFn: api.systemInfo,
    enabled: helpOpen,
    staleTime: 60_000,
    retry: false,
  });
  const cluster = clusterPresentation(overview.data, overview.error);
  const { theme, toggleTheme } = useTheme();
  useResourcePreferencesSync(Boolean(session.data));

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (secondaryNav.some((item) => item.match(pathname))) setOtherOpen(true);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  const localLogout = async () => {
    try {
      await api.logout();
      queryClient.removeQueries({ queryKey: sessionQueryKey });
      await navigate({ to: "/login", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? tr("退出登录失败：{{v0}}", { v0: error.message }) : tr("退出登录失败，请重试"));
    }
  };

  return (
    <div className="flex h-dvh max-h-dvh w-full min-w-0 max-w-full flex-col overflow-hidden bg-background">
      <header className="relative z-40 flex h-14 w-full min-w-0 max-w-full shrink-0 items-center overflow-x-clip border-b bg-card/95 px-4 backdrop-blur md:px-5">
        <Button variant="ghost" size="icon" className="mr-2 shrink-0 lg:hidden" onClick={() => setMobileOpen(true)} aria-label={tr("打开导航")} aria-expanded={mobileOpen} aria-controls="app-navigation"><Menu className="h-5 w-5" /></Button>
        <Link to="/" aria-label={tr("Dosh Console 首页")} className="flex shrink-0 items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-sm">D</div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold leading-4">{tr("Dosh Console")}</p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{tr("Kubernetes Operations")}</p>
          </div>
        </Link>
        <div className="mx-5 hidden h-6 w-px bg-border lg:block" />
        <div className="hidden items-center gap-2 text-sm lg:flex" aria-label={tr("当前集群")}>
          <span className={cn("h-2 w-2 rounded-full", cluster.dotClass)} aria-hidden="true" />
          <span className="max-w-44 truncate font-medium" title={cluster.name}>{cluster.name}</span>
          <span className="text-muted-foreground">/ {cluster.label}</span>
        </div>
        <div className="ml-auto flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
          <button type="button" onClick={() => setSearchOpen(true)} aria-keyshortcuts="Meta+K Control+K" className="hidden h-9 w-64 items-center gap-2 rounded-md border bg-muted/35 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted lg:flex">
            <Search className="h-3.5 w-3.5" /><span>{tr("搜索资源")}</span><kbd className="ml-auto rounded border bg-card px-1.5 py-0.5 text-[10px]">⌘/Ctrl K</kbd>
          </button>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSearchOpen(true)} aria-label={tr("搜索")}><Search className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" asChild aria-label={tr("事件")} className="hidden sm:inline-flex"><Link to="/events"><Bell className="h-4 w-4" /></Link></Button>
          <LanguageSwitcher />
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === "dark" ? tr("切换为浅色主题") : tr("切换为深色主题")} aria-pressed={theme === "dark"} className="hidden sm:inline-flex">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setHelpOpen(true)} aria-label={tr("帮助")} className="hidden sm:inline-flex"><HelpCircle className="h-4 w-4" /></Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-2 px-1.5 sm:px-2" aria-label={tr("用户菜单 {{v0}}", { v0: session.data?.user.username || "管理员" })}>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{(session.data?.user.username || "A").slice(0, 1).toUpperCase()}</span>
                <span className="hidden max-w-28 truncate text-sm lg:block">{session.data?.user.username || tr("管理员")}</span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground lg:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 max-w-[calc(100vw-1rem)]">
              <DropdownMenuLabel><span className="block text-foreground">{session.data?.user.username || tr("管理员")}</span><span className="font-normal">{session.data?.authMode === "oidc" ? tr("企业身份") : session.data?.authMode === "token" ? tr("Kubernetes Token") : tr("本地管理员")}</span></DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="sm:hidden" asChild><Link to="/events"><Bell className="h-4 w-4" />{tr("集群事件")}</Link></DropdownMenuItem>
              <DropdownMenuItem className="sm:hidden" onClick={toggleTheme}>{theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{theme === "dark" ? tr("切换为浅色主题") : tr("切换为深色主题")}</DropdownMenuItem>
              <DropdownMenuItem className="sm:hidden" onClick={() => setHelpOpen(true)}><HelpCircle className="h-4 w-4" />{tr("帮助")}</DropdownMenuItem>
              <DropdownMenuSeparator className="sm:hidden" />
              {session.data?.authMode === "oidc" ? (
                <DropdownMenuItem asChild><a href="/api/v1/auth/oidc/logout"><LogOut className="h-4 w-4" />{tr("退出登录")}</a></DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => void localLogout()}><LogOut className="h-4 w-4" />{tr("退出登录")}</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex min-h-0 w-full min-w-0 max-w-full flex-1">
        <aside id="app-navigation" aria-label={tr("主导航")} className={cn("fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col border-r bg-card transition-transform lg:static lg:z-30 lg:h-full lg:translate-x-0", mobileOpen ? "visible translate-x-0" : "invisible -translate-x-full lg:visible")}>
          <div className="flex h-14 shrink-0 items-center justify-between border-b px-4 lg:hidden">
            <span className="font-semibold">{tr("导航")}</span>
            <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label={tr("关闭导航")}><X className="h-4 w-4" /></Button>
          </div>
          <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
            <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{tr("集群管理")}</p>
            {nav.filter((item) => !item.adminOnly || session.data?.user.admin).map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link key={item.href} to={item.href} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)} className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  <Icon className="h-4 w-4" />{item.label}
                </Link>
              );
            })}
            <div className="pt-3">
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{tr("快捷入口")}</p>
              <Link to="/pods" onClick={() => setMobileOpen(false)} className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", pathname.startsWith("/pods") && "bg-primary/10 font-medium text-primary")}><CircleDot className="h-4 w-4" />{tr("Pod 实例")}</Link>
              <Link to="/yaml/create" onClick={() => setMobileOpen(false)} className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", pathname.startsWith("/yaml/create") && "bg-primary/10 font-medium text-primary")}><FileCode2 className="h-4 w-4" />{tr("YAML 创建")}</Link>
            </div>
          </nav>
          <div className="shrink-0 px-3 py-2">
            <button type="button" aria-expanded={otherOpen} aria-controls="other-navigation" onClick={() => setOtherOpen((current) => !current)} className="flex w-full items-center justify-between rounded-md px-3 pb-2 pt-1 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span>{tr("其他功能")}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", otherOpen && "rotate-180")} />
            </button>
            {otherOpen ? (
              <div id="other-navigation" className="ml-3 space-y-1 border-l pl-2">
                {secondaryNav.filter((item) => !item.adminOnly || session.data?.user.admin).map((item) => {
                  const active = item.match(pathname);
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} to={item.href} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)} className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                      <Icon className="h-4 w-4" />{item.label}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
          <div className="shrink-0 border-t p-3">
            <div className="rounded-md bg-muted/55 p-3 text-xs" role="status" aria-live="polite" aria-label={tr("集群连接状态")}>
              <div className="flex items-center gap-2 font-medium">
                <span className={cn("h-2 w-2 rounded-full", cluster.dotClass)} aria-hidden="true" />
                {cluster.connectionLabel}
              </div>
              <p className="mt-1 text-muted-foreground">{cluster.detail}</p>
              {overview.isError ? <Button variant="ghost" size="sm" className="mt-2 h-7 px-2 text-xs" onClick={() => void overview.refetch()}>{tr("重试")}</Button> : null}
            </div>
          </div>
        </aside>
        {mobileOpen ? <button type="button" aria-label={tr("关闭导航菜单")} className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden" onClick={() => setMobileOpen(false)} /> : null}
        <main className={cn("h-full min-h-0 w-0 min-w-0 max-w-full flex-1 overflow-x-clip overscroll-contain p-4 md:p-6", mobileOpen ? "overflow-hidden lg:overflow-y-auto" : "overflow-y-auto")}><div className="mx-auto min-w-0 max-w-[1600px] animate-fade-in"><Outlet /></div></main>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{tr("关于 Dosh Console")}</DialogTitle><DialogDescription>{tr("面向 {{v0}} 的 Kubernetes 运维控制台。", { v0: overview.data?.cluster.name || tr("当前 Kubernetes 集群") })}</DialogDescription></DialogHeader>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>{tr("支持集群总览、节点、工作负载、Pod、日志、事件、服务、配置、Secret、存储资源，以及通过 API Discovery 浏览内置资源和 CRD 类型。")}</p>
            <p>{tr("所有写操作均经过会话、CSRF、权限和审计检查。默认只读模式可在 Helm values 中切换。")}</p>
            {systemInfo.data ? (
              <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-md border bg-muted/25 p-3 text-xs">
                <dt className="text-muted-foreground">{tr("版本")}</dt><dd className="min-w-0 break-all font-mono text-foreground">v{systemInfo.data.version}</dd>
                <dt className="text-muted-foreground">{tr("Chart")}</dt><dd className="min-w-0 break-all font-mono text-foreground">{systemInfo.data.chartVersion}</dd>
                <dt className="text-muted-foreground">{tr("Commit")}</dt><dd className="min-w-0 break-all font-mono text-foreground">{systemInfo.data.commit}</dd>
              </dl>
            ) : systemInfo.isError ? <p className="text-xs text-warning">{tr("版本信息暂时不可用。")}</p> : <p className="text-xs text-muted-foreground">{tr("正在读取版本信息…")}</p>}
          </div>
          <div className="flex justify-end"><Button variant="outline" size="sm" asChild><Link to="/system" onClick={() => setHelpOpen(false)}><Info className="h-3.5 w-3.5" />{tr("查看系统信息")}</Link></Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

