import { Check, Languages } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { changeLocale, currentLocale, tr, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const languages: Array<{ value: Locale; label: string; detail: string }> = [
  { value: "en", label: "English", detail: "English" },
  { value: "zh-CN", label: "中文（简体）", detail: "Chinese (Simplified)" },
];

export function LanguageSwitcher({ className, outlined = false }: { className?: string; outlined?: boolean }) {
  const active = currentLocale();
  const activeLabel = languages.find((language) => language.value === active)?.label ?? active;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={outlined ? "outline" : "ghost"}
          size="icon"
          className={cn("shrink-0", className)}
          aria-label={`${tr("切换语言")} (${activeLabel})`}
          title={tr("切换语言")}
        >
          <Languages className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 max-w-[calc(100vw-1rem)]">
        <DropdownMenuLabel>{tr("语言")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {languages.map((language) => {
          const selected = language.value === active;
          return (
            <DropdownMenuItem
              key={language.value}
              onSelect={() => void changeLocale(language.value)}
              className="min-w-0"
              aria-label={`${language.label}${selected ? ` (${tr("已选择")})` : ""}`}
            >
              <span className="grid h-4 w-4 shrink-0 place-items-center text-primary">{selected ? <Check className="h-4 w-4" /> : null}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{language.label}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{language.detail}</span>
              </span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
