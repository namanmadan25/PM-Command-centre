"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  AppSettings,
  loadSettings,
  saveSettings,
  resetSettings,
  DEFAULT_SETTINGS,
} from "@/lib/appSettings";

export interface UseAppSettingsResult {
  settings:    AppSettings;
  isDirty:     boolean;
  isSyncing:   boolean;   // true while save is in-flight to server
  save:        () => void;
  reset:       (section?: keyof AppSettings) => void;
  update:      <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
}

/**
 * React hook for reading/writing AppSettings.
 *
 * Storage strategy:
 *  1. On mount: immediately load from localStorage (instant, avoids flash).
 *  2. Then fetch from /api/settings — server JSON file wins if present.
 *     This means localhost and network always share the same settings.
 *  3. save() → POST /api/settings AND update localStorage (cache).
 *  4. Broadcasts storage event so other tabs sync.
 *
 * settings.json lives in the project root next to package.json.
 */
export function useAppSettings(): UseAppSettingsResult {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isDirty,  setIsDirty]  = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const loaded = useRef(false);

  // On mount: load localStorage immediately, then hydrate from server
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;

    // 1. Instant load from localStorage cache
    const cached = loadSettings();
    setSettings(cached);

    // 2. Fetch from server (shared settings.json)
    fetch("/api/settings")
      .then(r => r.json())
      .then((res: { ok: boolean; settings: Partial<AppSettings> | null }) => {
        if (res.ok && res.settings) {
          // Server wins — merge over defaults (same deep-merge as loadSettings)
          const merged: AppSettings = { ...DEFAULT_SETTINGS, ...res.settings };
          setSettings(merged);
          // Update localStorage cache so next load is instant
          saveSettings(merged);
        }
        // If server returns null, stick with localStorage/defaults
      })
      .catch(() => {
        // Server unreachable — stay with localStorage/defaults (offline fallback)
      });
  }, []);

  // Cross-tab sync (for multiple browser tabs on same origin)
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key !== "pvz2-pm-settings-v1") return;
      setSettings(loadSettings());
      setIsDirty(false);
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const update = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setIsDirty(true);
  }, []);

  const save = useCallback(() => {
    setSettings(prev => {
      // 1. Update localStorage cache immediately
      saveSettings(prev);

      // 2. Persist to server (shared settings.json)
      setIsSyncing(true);
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prev),
      })
        .then(r => r.json())
        .then(res => { if (!res.ok) console.error("[settings] server save failed:", res.error); })
        .catch(e => console.warn("[settings] server save failed:", e))
        .finally(() => setIsSyncing(false));

      return prev;
    });
    setIsDirty(false);
  }, []);

  const reset = useCallback((section?: keyof AppSettings) => {
    if (section) {
      setSettings(prev => ({ ...prev, [section]: DEFAULT_SETTINGS[section] }));
      setIsDirty(true);
    } else {
      const fresh = resetSettings();
      setSettings(fresh);
      setIsDirty(false);
      // Also clear server settings
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fresh),
      }).catch(() => {});
    }
  }, []);

  return { settings, isDirty, isSyncing, save, reset, update };
}
