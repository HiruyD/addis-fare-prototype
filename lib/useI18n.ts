"use client";

/**
 * Active UI language, persisted in localStorage and synced across tabs.
 * Read with `useLang()` / `useT()`; change with `setLang()`.
 * The server snapshot is English, so prerendered HTML is English and the
 * stored language applies right after hydration.
 */
import { useSyncExternalStore } from "react";
import { DICTS, LANGS, type Dict, type Lang } from "@/lib/i18n";

const STORAGE_KEY = "addis-fare:lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;

function read(): Lang {
  if (current) return current;
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    current = LANGS.includes(v as Lang) ? (v as Lang) : "en";
  } catch {
    current = "en";
  }
  return current;
}

function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY) return;
  current = LANGS.includes(e.newValue as Lang) ? (e.newValue as Lang) : "en";
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Private mode / quota: keep the in-memory choice for this tab.
  }
  listeners.forEach((l) => l());
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => "en" as const);
}

export function useT(): Dict {
  return DICTS[useLang()];
}
