/**
 * Module-level in-memory data cache.
 *
 * Data stored here survives React's unmount/remount cycles that happen when
 * navigating between Next.js pages. As long as the browser tab stays open,
 * cached data is available instantly on every revisit — no re-fetch needed.
 *
 * Usage:
 *   import { getCached, setCached, clearCached } from "@/lib/dataCache";
 *
 *   const hit = getCached<MyType>("my-key");
 *   if (hit) { useHit(); return; }
 *   // ... fetch, then:
 *   setCached("my-key", result);
 *
 * refresh() in a hook should call clearCached(key) then bump the tick state.
 */

interface CacheEntry<T> {
  data: T;
  fetchedAt: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CACHE: Record<string, CacheEntry<any>> = {};

export function getCached<T>(key: string): CacheEntry<T> | null {
  return CACHE[key] ?? null;
}

export function setCached<T>(key: string, data: T, fetchedAt?: string): void {
  CACHE[key] = { data, fetchedAt: fetchedAt ?? new Date().toISOString() };
}

export function clearCached(key: string): void {
  delete CACHE[key];
}

export function clearAll(): void {
  for (const key of Object.keys(CACHE)) delete CACHE[key];
}
