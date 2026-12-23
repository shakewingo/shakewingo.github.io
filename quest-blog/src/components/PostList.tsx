import Link from "next/link";

import PostRow from "@/components/PostRow";
import { langNames } from "@/lib/i18n";
import { postCover } from "@/lib/pixel-art";
import { LANG_TAGS, otherLang, postPath, type Lang } from "@/lib/post-format";
import type { PostListing } from "@/lib/posts";

/** The posts in one language. Renders on the server and the client. */
export default function PostList({
  lang,
  listing,
}: {
  lang: Lang;
  listing: PostListing;
}) {
  const count = listing.untranslated.length;
  return (
    <div className="post-list">
      {listing.posts.map((post) => (
        <Link
          className="row row-post"
          href={postPath(lang, post.slug)}
          key={post.slug}
        >
          <PostRow
            lang={lang}
            title={post.title}
            summary={post.summary}
            date={post.date}
            readingMinutes={post.readingMinutes}
            isDraft={post.draft}
            art={postCover(post.slug)}
          />
        </Link>
      ))}
      {listing.posts.length === 0 && (
        <p className="list-note">No posts in {langNames[lang]} yet.</p>
      )}
      {count > 0 && (
        <div className="list-note">
          <p>
            Only in {langNames[otherLang(lang)]} for now:
          </p>
          <ul>
            {listing.untranslated.map((post) => (
              <li key={post.slug}>
                <Link
                  className="text-link"
                  href={postPath(post.lang, post.slug)}
                  lang={LANG_TAGS[post.lang]}
                  hrefLang={LANG_TAGS[post.lang]}
                >
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
