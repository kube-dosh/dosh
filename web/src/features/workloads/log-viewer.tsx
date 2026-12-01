import { tr } from "@/lib/i18n";
import { useEffect, useMemo, useRef, useState } from "react";
import { CircleStop, Clock3, History, Loader2, Play, RotateCw, Search, Trash2 } from "lucide-react";
import { streamLogs } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { createLogSanitizer } from "@/features/workloads/log-sanitizer";
import { createLogStreamParser, type LogStreamFrame } from "@/features/workloads/log-stream";
import { cn } from "@/lib/utils";

const maxLogBytes = 1_500_000;

export function LogViewer({ namespace, name, containers }: { namespace: string; name: string; containers: { name: string; ready: boolean; init?: boolean }[] }) {
  const [container, setContainer] = useState(containers[0]?.name || "");
  const [follow, setFollow] = useState(true);
  const [tailLines, setTailLines] = useState(300);
  const [timestamps, setTimestamps] = useState(false);
  const [sinceSeconds, setSinceSeconds] = useState(0);
  const [previous, setPrevious] = useState(false);
  const [filter, setFilter] = useState("");
  const [logs, setLogs] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [generation, setGeneration] = useState(0);
  const outputRef = useRef<HTMLPreElement>(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    if (!container) return;
    const controller = new AbortController();
    let active = true;
    setLogs("");
    setError("");
    setLoading(true);
    stickToBottom.current = true;
    const run = async () => {
      try {
        const reader = await streamLogs(namespace, name, { container, tailLines, follow: follow && !previous, previous, timestamps, sinceSeconds, signal: controller.signal });
        const decoder = new TextDecoder();
        const sanitizer = createLogSanitizer();
        const parser = createLogStreamParser();
        let terminalError = "";
        let ended = false;
        const handleFrames = (frames: LogStreamFrame[]) => {
          for (const frame of frames) {
            if (frame.type === "log") {
              const chunk = sanitizer.push(frame.data);
              if (chunk) setLogs((current) => (current + chunk).slice(-maxLogBytes));
            } else if (frame.type === "error") {
              terminalError = frame.requestId ? tr("{{v0}}（请求 ID：{{v1}}）", { v0: frame.message, v1: frame.requestId }) : frame.message;
              return;
            } else if (frame.type === "end") {
              ended = true;
              return;
            }
          }
        };
        while (active) {
          const { value, done } = await reader.read();
          if (done) {
            const trailing = decoder.decode();
            if (trailing) handleFrames(parser.push(trailing));
            handleFrames(parser.flush());
            break;
          }
          handleFrames(parser.push(decoder.decode(value, { stream: true })));
          if (terminalError || ended) {
            await reader.cancel();
            break;
          }
        }
        if (active && !controller.signal.aborted) {
          if (terminalError) setError(terminalError);
          else if (!ended) setError(tr("日志流意外中断（未收到结束帧）"));
        }
      } catch (streamError) {
        if (!controller.signal.aborted) setError(streamError instanceof Error ? streamError.message : tr("日志流中断"));
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => { active = false; controller.abort(); };
  }, [container, follow, generation, name, namespace, previous, sinceSeconds, tailLines, timestamps]);

  const visibleLogs = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return logs;
    return logs.split("\n").filter((line) => line.toLowerCase().includes(needle)).join("\n");
  }, [filter, logs]);

  useEffect(() => {
    if (stickToBottom.current && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="overflow-hidden rounded-lg border bg-slate-950">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2.5">
        <Select value={container} onValueChange={setContainer}>
          <SelectTrigger className="h-8 w-52 border-slate-700 bg-slate-900 text-xs text-slate-200"><SelectValue placeholder={tr("选择容器")} /></SelectTrigger>
          <SelectContent>{containers.map((item) => <SelectItem key={item.name} value={item.name}>{item.init ? tr("Init ·") + " " : ""}{item.name}{item.ready ? ` ${tr("· Ready")}` : ""}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={String(tailLines)} onValueChange={(value) => setTailLines(Number(value))}>
          <SelectTrigger className="h-8 w-32 border-slate-700 bg-slate-900 text-xs text-slate-200"><SelectValue /></SelectTrigger>
          <SelectContent>{[100, 300, 1000, 3000].map((value) => <SelectItem key={value} value={String(value)}>{tr("最近")} {value} {tr("行")}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={String(sinceSeconds)} onValueChange={(value) => setSinceSeconds(Number(value))}>
          <SelectTrigger className="h-8 w-32 border-slate-700 bg-slate-900 text-xs text-slate-200" aria-label={tr("日志时间范围")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="0">{tr("全部时间")}</SelectItem>
            <SelectItem value="300">{tr("最近 5 分钟")}</SelectItem>
            <SelectItem value="900">{tr("最近 15 分钟")}</SelectItem>
            <SelectItem value="3600">{tr("最近 1 小时")}</SelectItem>
            <SelectItem value="21600">{tr("最近 6 小时")}</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" className="h-8 text-xs text-slate-300 hover:bg-slate-800 hover:text-white" onClick={() => { setPrevious(false); setFollow((value) => !value); }}>
          {follow ? <CircleStop className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}{follow ? tr("停止跟随") : tr("跟随日志")}
        </Button>
        <Button variant="ghost" size="sm" aria-pressed={previous} className={cn("h-8 text-xs text-slate-300 hover:bg-slate-800 hover:text-white", previous && "bg-slate-800 text-white")} title={tr("读取上一次容器实例的日志，适用于 CrashLoopBackOff 排查")} onClick={() => { setFollow(false); setPrevious((value) => !value); }}>
          <History className="h-3.5 w-3.5" />{previous ? tr("读取当前实例") : tr("上一次实例")}
        </Button>
        <Button variant="ghost" size="sm" aria-pressed={timestamps} className={cn("h-8 text-xs text-slate-300 hover:bg-slate-800 hover:text-white", timestamps && "bg-slate-800 text-white")} onClick={() => setTimestamps((value) => !value)}>
          <Clock3 className="h-3.5 w-3.5" />{timestamps ? tr("隐藏时间戳") : tr("显示时间戳")}
        </Button>
        <Button variant="ghost" size="sm" className="h-8 text-xs text-slate-300 hover:bg-slate-800 hover:text-white" onClick={() => setGeneration((value) => value + 1)}><RotateCw className="h-3.5 w-3.5" />{tr("重新加载")}</Button>
        <Button variant="ghost" size="sm" className="h-8 text-xs text-slate-300 hover:bg-slate-800 hover:text-white" onClick={() => setLogs("")}><Trash2 className="h-3.5 w-3.5" />{tr("清屏")}</Button>
        <div className="relative min-w-44 flex-1 sm:max-w-64">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <Input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={tr("筛选当前日志窗口")} aria-label={tr("筛选当前日志窗口")} className="h-8 border-slate-700 bg-slate-900 pl-8 text-xs text-slate-200 placeholder:text-slate-500" />
        </div>
        <span role="status" aria-live="polite" className={cn("ml-auto flex items-center gap-1.5 text-[11px]", error ? "text-red-400" : loading ? "text-amber-300" : "text-emerald-400")}>
          <span className={cn("h-1.5 w-1.5 rounded-full", error ? "bg-red-400" : loading ? "animate-pulse bg-amber-300" : "bg-emerald-400")} />
          {error ? error : loading ? (follow ? tr("正在跟随") : tr("正在读取")) : follow ? tr("流已结束") : tr("静态日志")}
        </span>
        {loading ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : null}
      </div>
      <pre
        ref={outputRef}
        className="h-[58vh] min-h-96 overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-5 text-slate-200 scrollbar-thin"
        onScroll={(event) => {
          const element = event.currentTarget;
          stickToBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
        }}
      >{visibleLogs || (loading ? tr("正在连接日志流…") : filter ? tr("当前日志窗口没有匹配内容") : tr("暂无日志输出"))}</pre>
      <div className="border-t border-slate-800 bg-slate-900 px-3 py-2 text-[11px] text-slate-400">
        {previous ? tr("正在查看上一次容器实例日志 · ") : ""}
        {filter ? tr("筛选结果 {{v0}} 行 · ", { v0: visibleLogs.split("\n").filter(Boolean).length }) : ""}
        {sinceSeconds ? tr("时间范围 {{v0}} · ", { v0: sinceSeconds < 3600 ? `${sinceSeconds / 60} 分钟` : `${sinceSeconds / 3600} 小时` }) : ""}{tr("日志仅用于当前会话查看，不会写入浏览器持久存储。")}
      </div>
    </div>
  );
}
