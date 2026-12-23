"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import LanguageSwitch from "@/components/LanguageSwitch";
import Planet, { usePlanetTurn } from "@/components/Planet";
import PostRow from "@/components/PostRow";
import SideSwitch, { type Side } from "@/components/SideSwitch";
import SiteFrame from "@/components/SiteFrame";
import sealedEntries from "@/data/night-side.json";
import { formatDate, formatMinutes } from "@/lib/i18n";
import {
  unseal,
  type NightSideEntry,
  type NightSideVersion,
  type SealedNightSide,
} from "@/lib/night-side";
import { moonCover } from "@/lib/pixel-art";
import { LANG_TAGS, otherLang, type Lang } from "@/lib/post-format";
import { rememberLang, usePostLang } from "@/lib/use-post-lang";

// Entries are addressed by number so that a URL never gives away a title.
const entryHash = (index: number) => `#entry-${index + 1}`;

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function useHash() {
  return useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash,
    () => "",
  );
}

/** The version in the chosen language, or else the one that exists. */
function pickVersion(entry: NightSideEntry, lang: Lang) {
  const shown = entry.versions[lang] ? lang : otherLang(lang);
  return { lang: shown, version: entry.versions[shown] as NightSideVersion };
}

export default function NightSide() {
  const router = useRouter();
  const [turn, startTurn] = usePlanetTurn(1);
  const [side, setSide] = useState<Side>("night");
  // Kept in memory only: a reload or a closed tab locks everything again.
  const [entries, setEntries] = useState<NightSideEntry[] | null>(null);
  const hash = useHash();
  const lang = usePostLang();
  const open = entries?.find((_, index) => entryHash(index) === hash);

  function lock() {
    setEntries(null);
    if (window.location.hash) window.location.hash = "";
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (open) {
    return (
      <SiteFrame side="night">
        <Entry entry={open} preferred={lang} onLock={lock} />
      </SiteFrame>
    );
  }
  return (
    <SiteFrame side={side}>
      <main id="main">
        <div className="hero shell">
          <div>
            <p className="hero-hello">You’ve turned the planet around</p>
            <h1>
              The night
              <br />
              <b>
                side.<span aria-hidden="true">_</span>
              </b>
            </h1>
            <p className="hero-text">
              Diaries and loose thoughts, written after dark and kept behind a
              passphrase.
            </p>
            {!entries && <Gate onOpen={setEntries} />}
          </div>
          <div className="scene">
            <Planet turn={turn} />
            <SideSwitch
              side={side}
              onTurn={(next, href) => {
                setSide(next);
                startTurn(0, () => router.push(href));
              }}
            />
          </div>
        </div>
        {entries && (
          <EntryList entries={entries} preferred={lang} onLock={lock} />
        )}
      </main>
    </SiteFrame>
  );
}

function Gate({ onOpen }: { onOpen: (entries: NightSideEntry[]) => void }) {
  const [status, setStatus] = useState<"idle" | "opening" | "wrong" | "failed">(
    "idle",
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const passphrase = String(
      new FormData(event.currentTarget).get("passphrase") ?? "",
    );
    setStatus("opening");
    try {
      const entries = await unseal(passphrase, sealedEntries as SealedNightSide);
      if (entries) onOpen(entries);
      else setStatus("wrong");
    } catch {
      // Web Crypto is missing on plain http and in very old browsers.
      setStatus("failed");
    }
  }

  return (
    <form className="gate" onSubmit={submit}>
      <label htmlFor="passphrase">Passphrase</label>
      <div>
        <input
          id="passphrase"
          name="passphrase"
          type="password"
          autoComplete="current-password"
          required
          aria-describedby="gate-message"
          aria-invalid={status === "wrong"}
        />
        <button className="button" type="submit" disabled={status === "opening"}>
          {status === "opening" ? "Unlocking" : "Unlock"}
        </button>
      </div>
      <p id="gate-message" role="status">
        {status === "wrong" &&
          "That passphrase doesn’t match. Check it and try again."}
        {status === "failed" &&
          "This browser can’t unlock the page here. Open it over https in an up-to-date browser."}
      </p>
    </form>
  );
}

function EntryList({
  entries,
  preferred,
  onLock,
}: {
  entries: NightSideEntry[];
  preferred: Lang;
  onLock: () => void;
}) {
  // The list opens below the planet, so bring it into view.
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView();
  }, []);
  // Numbered oldest first, listed newest first.
  const newestFirst = entries.map((entry, index) => ({ entry, index })).reverse();
  return (
    <section
      className="section section-first shell"
      aria-labelledby="entries-title"
    >
      <div className="section-head">
        <h2 id="entries-title" ref={title} tabIndex={-1}>
          Entries<i>.</i>
        </h2>
        <div className="section-tools">
          <button type="button" className="text-link" onClick={onLock}>
            Lock
          </button>
          <LanguageSwitch current={preferred} onSelect={rememberLang} />
        </div>
      </div>
      <div className="post-list">
        {newestFirst.map(({ entry, index }) => {
          const { lang, version } = pickVersion(entry, preferred);
          return (
            <a
              className="row row-post"
              href={entryHash(index)}
              key={entry.slug}
              onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}
            >
              <PostRow
                lang={lang}
                title={version.title}
                summary={version.summary}
                date={version.date}
                readingMinutes={version.readingMinutes}
                art={moonCover(index)}
              />
            </a>
          );
        })}
        {entries.length === 0 && <p className="list-note">No entries yet.</p>}
      </div>
    </section>
  );
}

function Entry({
  entry,
  preferred,
  onLock,
}: {
  entry: NightSideEntry;
  preferred: Lang;
  onLock: () => void;
}) {
  const { lang, version } = pickVersion(entry, preferred);
  return (
    <main className="reader" id="main">
      <div className="reader-bar">
        <a className="text-link" href="#entries">
          All entries
        </a>
        <div className="section-tools">
          <button type="button" className="text-link" onClick={onLock}>
            Lock
          </button>
          {Object.keys(entry.versions).length > 1 && (
            <LanguageSwitch current={lang} onSelect={rememberLang} />
          )}
        </div>
      </div>
      <article lang={LANG_TAGS[lang]}>
        <header>
          <h1>{version.title}</h1>
          <div className="meta" lang="en">
            <time dateTime={version.date}>{formatDate(version.date)}</time>
            <span>{formatMinutes(version.readingMinutes)}</span>
          </div>
        </header>
        <div className="article-prose prose prose-invert max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
            skipHtml
          >
            {version.markdown}
          </ReactMarkdown>
        </div>
      </article>
    </main>
  );
}
