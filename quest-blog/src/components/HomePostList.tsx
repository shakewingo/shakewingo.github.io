"use client";

import LanguageSwitch from "@/components/LanguageSwitch";
import PostList from "@/components/PostList";
import type { Lang } from "@/lib/post-format";
import type { PostListing } from "@/lib/posts";
import { rememberLang, usePostLang } from "@/lib/use-post-lang";

export default function HomePostList({
  listings,
}: {
  listings: Record<Lang, PostListing>;
}) {
  const lang = usePostLang();
  return (
    <>
      <div className="section-head">
        <h2 id="journal-title">
          Quest Log<i>.</i>
        </h2>
        <LanguageSwitch current={lang} onSelect={rememberLang} />
      </div>
      <PostList lang={lang} listing={listings[lang]} />
    </>
  );
}
