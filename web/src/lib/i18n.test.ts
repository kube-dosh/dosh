import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/locales/en.json";
import zh from "@/locales/zh.json";
import { applyLocale, currentLocale, tr } from "@/lib/i18n";

function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(file) : [file];
  });
}

describe("i18n", () => {
  afterEach(async () => {
    await applyLocale("zh-CN");
  });

  it("uses Chinese source strings as stable translation keys", () => {
    expect(tr("工作负载")).toBe("工作负载");
    expect(tr("{{v0}} 个 Pod 未就绪：{{v1}}", { v0: 2, v1: "web" })).toBe("2 个 Pod 未就绪：web");
  });

  it("switches English statically and with interpolation", async () => {
    await applyLocale("en");
    expect(currentLocale()).toBe("en");
    expect(tr("工作负载")).toBe("Workloads");
    expect(tr("Labels")).toBe("Labels");
    expect(tr("{{v0}} 个 Pod 未就绪：{{v1}}", { v0: 2, v1: "web" })).toBe("2 Pods are not ready: web");
  });

  it("translates English source labels for the Chinese UI", () => {
    expect(tr("Labels")).toBe("标签");
    expect(tr("Owner References")).toBe("属主引用");
    expect(tr("Preferred version")).toBe("首选版本");
  });

  it("ships an English message for every migrated source string", () => {
    expect(Object.keys(en)).toHaveLength(3061);
    expect(Object.values(en).every((value) => typeof value === "string" && value.trim().length > 0)).toBe(true);
  });

  it("has no untranslated source keys", () => {
    const src = path.resolve(process.cwd(), "src");
    const missing = new Set<string>();
    for (const file of sourceFiles(src).filter((candidate) => /\.(ts|tsx)$/.test(candidate) && !candidate.endsWith("i18n.ts") && !candidate.endsWith("i18n.test.ts"))) {
      const source = fs.readFileSync(file, "utf8");
      for (const match of source.matchAll(/\btr\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g)) {
        const key = match[2].replace(/\\(["'\\])/g, "$1").replace(/\\n/g, "\n").replace(/\\r/g, "\r").replace(/\\u001b/g, "\u001b");
        if (!(key in en) && !(key in zh)) missing.add(key);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
