import Link from "next/link";
import type { ReactNode } from "react";

import LanguageSwitch from "@/components/LanguageSwitch";
import SiteFrame from "@/components/SiteFrame";
import { formatDate, formatMinutes, langNames } from "@/lib/i18n";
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
  const hrefs: Partial<Record<Lang, string>> = {};
  for (const available of Object.keys(post.versions) as Lang[]) {
    hrefs[available] = postPath(available, post.slug);
  }

  return (
    <SiteFrame>
      <main className="reader" id="main">
        <div className="reader-bar">
          <Link className="text-link" href={postListPath(lang)}>
            All posts
          </Link>
          <LanguageSwitch current={lang} hrefs={hrefs} />
        </div>
        {requestedLang !== lang && (
          <p className="reader-note" role="note">
            This post isn’t available in {langNames[requestedLang]} yet. Below
            is the {langNames[lang]} original.
          </p>
        )}
        <article lang={LANG_TAGS[lang]}>
          <header>
            <h1>{version.title}</h1>
            {version.summary && (
              <p className="reader-summary">{version.summary}</p>
            )}
            <div className="meta" lang="en">
              <time dateTime={version.date}>{formatDate(version.date)}</time>
              <span>{formatMinutes(version.readingMinutes)}</span>
              {version.draft && <span className="draft">Draft</span>}
              {version.tags.length > 0 && (
                <span>{version.tags.join(", ")}</span>
              )}
            </div>
            {version.cover && (
              // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimizer
              <img className="reader-cover" src={version.cover} alt="" />
            )}
          </header>
          <div className="article-prose prose prose-invert max-w-none">
            {children}
          </div>
        </article>
      </main>
    </SiteFrame>
  );
}
