import { useEffect, useRef } from "react";
import { api } from "@/api/client";
import { mergeServerResourcePreferences, resourcePreferencesSnapshot, useResourcePreferencesRevision } from "@/lib/resource-preferences";
import { currentLocale, isSupportedLocale } from "@/lib/i18n";

function comparableSnapshot(locale: string = currentLocale()) {
  return JSON.stringify({ ...resourcePreferencesSnapshot(), locale, updatedAt: undefined });
}

export function useResourcePreferencesSync(enabled: boolean) {
  const revision = useResourcePreferencesRevision();
  const loaded = useRef(false);
  const lastSaved = useRef("");
  const saveTimer = useRef<number | null>(null);
  const saveRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    const cancelPendingSave = () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
      saveRequest.current?.abort();
      saveRequest.current = null;
    };
    window.addEventListener("pagehide", cancelPendingSave);
    return () => {
      window.removeEventListener("pagehide", cancelPendingSave);
      cancelPendingSave();
    };
  }, []);

  useEffect(() => {
    if (!enabled || loaded.current) return;
    let active = true;
    void api.preferences().then((preferences) => {
      if (!active) return;
      mergeServerResourcePreferences(preferences);
      loaded.current = true;
      // Compare against the server value so a locale selected before reload is
      // written back even when the other preference fields are unchanged.
      lastSaved.current = comparableSnapshot(isSupportedLocale(preferences.locale) ? preferences.locale : "");
    }).catch(() => {
      if (!active) return;
      loaded.current = true;
      lastSaved.current = comparableSnapshot();
    });
    return () => { active = false; };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !loaded.current) return;
    const current = comparableSnapshot();
    if (current === lastSaved.current) return;
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      const controller = new AbortController();
      saveRequest.current = controller;
      void api.savePreferences(resourcePreferencesSnapshot(), { signal: controller.signal }).then(() => {
        lastSaved.current = current;
      }).catch(() => {
        // Cross-device sync is best effort; localStorage remains the fallback.
      }).finally(() => {
        if (saveRequest.current === controller) saveRequest.current = null;
      });
    }, 900);
    return () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    };
  }, [enabled, revision]);
}
