import { normalizeText } from '@/lib/text';
import type { TranslationResult } from '@/types/vocab';

const STORAGE_KEY = 'palabras_translation_cache_v1';
const MAX_ENTRIES = 500;

interface CacheEntry {
  key: string;
  response: TranslationResult;
  cachedAt: string;
}

function readCache(): Record<string, CacheEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CacheEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCache(cache: Record<string, CacheEntry>): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Object.values(cache);
    if (entries.length > MAX_ENTRIES) {
      entries.sort(
        (a, b) =>
          new Date(b.cachedAt).getTime() - new Date(a.cachedAt).getTime(),
      );
      const trimmed: Record<string, CacheEntry> = {};
      for (const entry of entries.slice(0, MAX_ENTRIES)) {
        trimmed[entry.key] = entry;
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedTranslation(text: string): TranslationResult | null {
  const key = normalizeText(text);
  if (!key) return null;
  const cache = readCache();
  return cache[key]?.response ?? null;
}

export function setCachedTranslation(
  text: string,
  response: TranslationResult,
): void {
  const key = normalizeText(text);
  if (!key) return;
  const cache = readCache();
  cache[key] = {
    key,
    response,
    cachedAt: new Date().toISOString(),
  };
  writeCache(cache);
}

export function clearTranslationCache(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
