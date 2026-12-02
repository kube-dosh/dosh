import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";
import { applyLocale, initI18n } from "@/lib/i18n";

configure({ asyncUtilTimeout: 10000 });

// Existing component and integration tests assert the Chinese source copy.
// The product default remains English; only the test environment opts into zh-CN.
window.localStorage.setItem("dosh-locale", "zh-CN");
await initI18n("zh-CN");
await applyLocale("zh-CN");

// jsdom exposes scrollTo but throws "Not implemented" when components call it.
Object.defineProperty(window, "scrollTo", {
  configurable: true,
  writable: true,
  value: () => undefined,
});

Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
  configurable: true,
  writable: true,
  value: () => undefined,
});

Object.defineProperty(window, "matchMedia", {
  configurable: true,
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

// CodeMirror measures ranges during layout. jsdom does not implement the
// geometry APIs, so return empty geometry instead of throwing on every update.
Object.defineProperty(Range.prototype, "getClientRects", {
  configurable: true,
  value: () => [],
});

Object.defineProperty(Range.prototype, "getBoundingClientRect", {
  configurable: true,
  value: () => ({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    toJSON: () => ({}),
  }),
});
