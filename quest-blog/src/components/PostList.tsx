import Link from "next/link";
import { ArrowRight, BookOpen, Clock3 } from "lucide-react";

import { formatPostDate, ui } from "@/lib/i18n";
import { LANG_TAGS, postPath, type Lang } from "@/lib/post-format";
import type { PostListing } from "@/lib/posts";

/** The post cards for one language. Renders on the server and the client. */
export default function PostList({
  lang,
  listing,
}: {
  lang: Lang;
  listing: PostListing;
}) {
  const text = ui[lang];
  return (
    <div className="post-list" lang={LANG_TAGS[lang]}>
      {listing.posts.map((post, index) => (
        <Link
          className="post-card"
          href={`${postPath(lang, post.slug)}#article-top`}
          key={post.slug}
        >
          <span className="post-index" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="post-body">
            <div className="post-meta">
              <time dateTime={post.date}>
                {formatPostDate(post.date, lang, true)}
              </time>
              <span>·</span>
              <span>
                <Clock3 size={13} /> {text.minutes(post.readingMinutes)}
              </span>
              {post.draft && <span className="draft-badge">{text.draft}</span>}
            </div>
            <h3>{post.title}</h3>
            <p>{post.summary}</p>
            <span className="read-link">
              {text.readArticle} <ArrowRight size={15} />
            </span>
          </div>
          <div className="post-symbol" aria-hidden="true">
            {post.slug === "gd-vs-ols" ? <span>∇</span> : <BookOpen size={45} />}
          </div>
        </Link>
      ))}
      {listing.posts.length === 0 && (
        <p className="empty-journal">{text.empty}</p>
      )}
      {listing.untranslated.length > 0 && (
        <p className="untranslated-posts">
          {text.untranslated(listing.untranslated.length)}{" "}
          {listing.untranslated.map((post, index) => (
            <span key={post.slug}>
              {index > 0 && " · "}
              <Link
                href={postPath(post.lang, post.slug)}
                lang={LANG_TAGS[post.lang]}
                hrefLang={LANG_TAGS[post.lang]}
              >
                {post.title}
              </Link>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
