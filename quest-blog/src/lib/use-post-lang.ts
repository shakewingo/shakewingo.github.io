"use client";

import { useSyncExternalStore } from "react";

import { isLang, type Lang } from "@/lib/post-format";

// Pages with one URL for both languages switch in place and remember the
// choice. A first visit follows the browser language.
const storageKey = "post-lang";
const changeEvent = "post-lang-change";
// Keeps a choice for this page view when storage is unavailable.
let sessionChoice: Lang | undefined;

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

function preferredLang(): Lang {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (isLang(saved)) return saved;
  } catch {
    // Storage can be blocked; fall through to the browser language.
  }
  return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function rememberLang(lang: Lang) {
  try {
    window.localStorage.setItem(storageKey, lang);
  } catch {
    // The choice still applies for this page view via the event below.
  }
  sessionChoice = lang;
  window.dispatchEvent(new Event(changeEvent));
}

export function usePostLang(): Lang {
  return useSyncExternalStore<Lang>(
    subscribe,
    () => sessionChoice ?? preferredLang(),
    () => "en",
  );
}
