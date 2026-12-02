import i18n from "i18next";

export const SUPPORTED_LOCALES = ["en", "zh-CN"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = import.meta.env.MODE === "test"
  ? "zh-CN"
  : normalizeLocale(import.meta.env.VITE_DEFAULT_LOCALE) ?? "en";
export const LOCALE_STORAGE_KEY = "dosh-locale";
let activeLocale: Locale = DEFAULT_LOCALE;

function normalizeLocale(value: unknown): Locale | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase().replace("_", "-");
  if (normalized === "zh" || normalized === "zh-cn" || normalized.startsWith("zh-")) return "zh-CN";
  if (normalized === "en" || normalized.startsWith("en-")) return "en";
  return undefined;
}

function storedLocale(): Locale | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return undefined;
  }
}

export function resolveInitialLocale(): Locale {
  return storedLocale() ?? DEFAULT_LOCALE;
}

export function currentLocale(): Locale {
  return activeLocale;
}

export function isSupportedLocale(value: unknown): value is Locale {
  return value === "en" || value === "zh-CN";
}

const documentCopy: Record<Locale, { title: string; description: string }> = {
  en: {
    title: "Dosh · Kubernetes Console",
    description: "Dosh Kubernetes operations console",
  },
  "zh-CN": {
    title: "Dosh · Kubernetes 控制台",
    description: "Dosh Kubernetes 运维控制台",
  },
};

type TranslationCatalog = Record<string, string>;

const localeLoaders: Record<Locale, () => Promise<{ default: TranslationCatalog }>> = {
  en: () => import("@/locales/en.json"),
  "zh-CN": () => import("@/locales/zh.json"),
};

const loadedLocales = new Set<Locale>();
let initPromise: Promise<void> | undefined;

function applyDocumentLocale(locale: Locale) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.title = documentCopy[locale].title;
  document.querySelector('meta[name="description"]')?.setAttribute("content", documentCopy[locale].description);
}

const initialLocale = resolveInitialLocale();
activeLocale = initialLocale;

async function loadLocaleCatalog(locale: Locale): Promise<TranslationCatalog> {
  return (await localeLoaders[locale]()).default;
}

/**
 * Initialize i18n with only the active locale. Keeping translation catalogs
 * out of the synchronous module graph prevents every visitor from downloading
 * both languages before the first screen can render.
 */
export function initI18n(locale: Locale = resolveInitialLocale()): Promise<void> {
  if (!initPromise) {
    activeLocale = locale;
    initPromise = (async () => {
      const translation = await loadLocaleCatalog(locale);
      await i18n.init({
        resources: { [locale]: { translation } },
        lng: locale,
        fallbackLng: false,
        supportedLngs: [...SUPPORTED_LOCALES],
        keySeparator: false,
        nsSeparator: false,
        initImmediate: false,
        interpolation: { escapeValue: false },
        returnNull: false,
      });
      loadedLocales.add(locale);
      applyDocumentLocale(locale);
    })();
  }
  return initPromise;
}

async function ensureLocaleCatalog(locale: Locale) {
  if (loadedLocales.has(locale)) return;
  const translation = await loadLocaleCatalog(locale);
  i18n.addResourceBundle(locale, "translation", translation, true, true);
  loadedLocales.add(locale);
}

let trCacheLocale: Locale | undefined;
let trCacheSize = 0;
const trCache = new Map<string, string>();

function syncCacheLocale() {
  const locale = currentLocale();
  if (locale !== trCacheLocale) {
    trCacheLocale = locale;
    trCache.clear();
    trCacheSize = 0;
  }
}

/**
 * Translate a source message into the active UI locale. Most product copy uses
 * the original Chinese string as a stable key; a smaller set of English source
 * labels is translated into Chinese through the reverse catalog. Any missing
 * key degrades to readable source copy rather than an opaque identifier.
 */
export function tr(key: string, values?: Record<string, unknown>): string {
  if (!initPromise) return key;
  syncCacheLocale();
  if (!values && trCache.has(key)) return trCache.get(key)!;
  const translated = i18n.t(key, values);
  const value = typeof translated === "string" ? translated : key;
  if (!values) {
    if (trCacheSize > 5000) {
      trCache.clear();
      trCacheSize = 0;
    }
    trCache.set(key, value);
    trCacheSize += 1;
  }
  return value;
}

export function persistLocale(locale: Locale) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // The active page still switches; only cross-session persistence is lost.
  }
}

/** Apply a locale without reloading. Primarily used while hydrating preferences. */
export async function applyLocale(locale: Locale) {
  await initI18n();
  await ensureLocaleCatalog(locale);
  activeLocale = locale;
  persistLocale(locale);
  await i18n.changeLanguage(locale);
  applyDocumentLocale(locale);
  trCache.clear();
  trCacheSize = 0;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dosh:locale-changed", { detail: locale }));
  }
}

/**
 * Switch locale and reload once. Many navigation and table descriptors are
 * module-level constants, so a single reload guarantees all of them use the
 * same locale without leaving the page in a mixed-language state.
 */
export async function changeLocale(locale: Locale) {
  if (locale === currentLocale()) return;
  await applyLocale(locale);
  if (typeof window !== "undefined") window.location.reload();
}

export default i18n;
