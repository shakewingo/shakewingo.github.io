"use client";

import { useSyncExternalStore } from "react";

import LanguageSwitch from "@/components/LanguageSwitch";
import PostList from "@/components/PostList";
import { isLang, type Lang } from "@/lib/post-format";
import type { PostListing } from "@/lib/posts";

// The home page has one URL, so its list switches language in place and
// remembers the choice. A first visit follows the browser language.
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

function rememberLang(lang: Lang) {
  try {
    window.localStorage.setItem(storageKey, lang);
  } catch {
    // The choice still applies for this page view via the event below.
  }
  sessionChoice = lang;
  window.dispatchEvent(new Event(changeEvent));
}

export default function HomePostList({
  listings,
}: {
  listings: Record<Lang, PostListing>;
}) {
  const lang = useSyncExternalStore<Lang>(
    subscribe,
    () => sessionChoice ?? preferredLang(),
    () => "en",
  );
  return (
    <>
      <div className="section-heading">
        <div>
          <h2 id="journal-title">
            Quest Log<span className="heading-dot">.</span>
          </h2>
        </div>
        <LanguageSwitch current={lang} onSelect={rememberLang} />
      </div>
      <PostList lang={lang} listing={listings[lang]} />
    </>
  );
}
