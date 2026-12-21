import { ArrowLeft, Clock3, Orbit } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import LanguageSwitch from "@/components/LanguageSwitch";
import { formatPostDate, ui } from "@/lib/i18n";
import {
  LANG_TAGS,
  postListPath,
  postPath,
  type Lang,
} from "@/lib/post-format";
import type { Post, PostVersion } from "@/lib/posts";

type PostLayoutProps = {
  children: ReactNode;
  post: Post;
  /** The version being shown. */
  version: PostVersion;
  /** The language of the URL; differs from the version on a fallback page. */
  requestedLang: Lang;
};

export default function PostLayout({
  children,
  post,
  version,
  requestedLang,
}: PostLayoutProps) {
  const lang = version.lang;
  const text = ui[lang];
  const isFallback = requestedLang !== lang;
  const hrefs: Partial<Record<Lang, string>> = {};
  for (const available of Object.keys(post.versions) as Lang[]) {
    hrefs[available] = postPath(available, post.slug);
  }

  return (
    <div
      id="article-top"
      lang={LANG_TAGS[lang]}
      className="article-shell min-h-screen bg-[#10131b] px-5 py-7 font-sans text-[#e8eee4] md:px-8 md:py-10"
    >
      <div className="mx-auto max-w-3xl">
        <header className="mb-16 flex flex-wrap items-center justify-between gap-x-5 gap-y-4 border-b border-white/10 pb-6">
          <Link
            href="/"
            lang="en"
            className="inline-flex items-center gap-3 font-mono text-sm font-semibold tracking-wide text-[#dce8d5] transition-colors hover:text-[#c1e591]"
          >
            <Orbit size={21} className="text-[#c1e591]" aria-hidden="true" />{" "}
            Ying Yao
          </Link>
          <div className="flex items-center gap-5">
            <LanguageSwitch current={lang} hrefs={hrefs} />
            <Link
              href={postListPath(lang)}
              lang="en"
              className="inline-flex items-center gap-2 font-mono text-xs text-[#b9c7b6] transition-colors hover:text-[#c1e591]"
            >
              <ArrowLeft size={15} aria-hidden="true" /> Quest Log
            </Link>
          </div>
        </header>

        <main>
          {isFallback && (
            <p
              className="translation-note"
              lang={LANG_TAGS[requestedLang]}
              role="note"
            >
              {ui[requestedLang].fallbackNote}
            </p>
          )}
          <article>
            <header className="article-header mb-12 border-b border-white/10 pb-10">
              <p
                className="mb-5 font-mono text-xs uppercase tracking-[0.18em] text-[#c1e591]"
                lang="en"
              >
                Quest Log
                {version.draft && (
                  <span className="draft-badge ml-3">{text.draft}</span>
                )}
              </p>
              <h1 className="mb-6 text-4xl font-semibold leading-[1.15] tracking-tight text-[#f1f4e9] md:text-5xl">
                {version.title}
              </h1>
              {version.summary && (
                <p className="mb-7 text-lg leading-relaxed text-[#b9c7b6]">
                  {version.summary}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-[#a3b19f]">
                <span lang="en">Ying Yao</span>
                <time dateTime={version.date}>
                  {formatPostDate(version.date, lang)}
                </time>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 size={13} aria-hidden="true" />{" "}
                  {text.minutes(version.readingMinutes)}
                </span>
              </div>
              {version.tags.length > 0 && (
                <ul className="post-tags" aria-label="Tags">
                  {version.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
              {version.cover && (
                // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimizer
                <img className="post-cover" src={version.cover} alt="" />
              )}
            </header>

            <div className="article-prose prose prose-invert max-w-none prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-[#e8eee4] prose-p:leading-[1.9] prose-p:text-[#c4cec0] prose-a:text-[#c1e591] prose-a:decoration-[#c1e591]/40 prose-a:underline-offset-4 prose-strong:text-[#edf2e9] prose-li:text-[#c4cec0] [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_p:has(.katex)]:overflow-x-auto [&_p:has(.katex)]:overflow-y-hidden md:prose-lg">
              {children}
            </div>
          </article>
        </main>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-8 font-mono text-xs text-[#a3b19f]">
          <Link
            href={postListPath(lang)}
            className="inline-flex items-center gap-2 text-[#c1e591] hover:underline"
          >
            <ArrowLeft size={14} aria-hidden="true" /> {text.backToList}
          </Link>
          <span lang="en">Have fun.</span>
        </footer>
      </div>
    </div>
  );
}
