/**
 * Server-side settings reader.
 * API routes use this to read settings.json (written by /api/settings POST).
 * Falls back to DEFAULT_SETTINGS if the file doesn't exist or a field is missing.
 */
import { readFile } from "fs/promises";
import { join } from "path";
import { DEFAULT_SETTINGS } from "./appSettings";
import type { AppSettings } from "./appSettings";

const SETTINGS_PATH = join(process.cwd(), "settings.json");

export async function getServerSettings(): Promise<AppSettings> {
  try {
    const raw = await readFile(SETTINGS_PATH, "utf-8");
    const saved = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      // Deep-merge nested objects so missing keys fall back to defaults
      gameSettings: { ...DEFAULT_SETTINGS.gameSettings, ...(saved.gameSettings ?? {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
