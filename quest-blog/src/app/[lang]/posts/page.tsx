import type { Metadata } from "next";
import { notFound } from "next/navigation";

import LanguageSwitch from "@/components/LanguageSwitch";
import PostList from "@/components/PostList";
import SiteFrame from "@/components/SiteFrame";
import { langNames } from "@/lib/i18n";
import {
  DEFAULT_LANG,
  LANGS,
  LANG_TAGS,
  isLang,
  postListPath,
} from "@/lib/post-format";
import { getPostListings } from "@/lib/posts";

type PageProps = { params: Promise<{ lang: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const languages: Record<string, string> = {
    "x-default": postListPath(DEFAULT_LANG),
  };
  for (const each of LANGS) languages[LANG_TAGS[each]] = postListPath(each);
  return {
    title: lang === "en" ? "Quest Log" : `Quest Log in ${langNames[lang]}`,
    description: "Notes on AI, machine learning and building things.",
    alternates: { canonical: postListPath(lang), languages },
  };
}

export default async function PostListPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const listings = await getPostListings();
  const hrefs = { en: postListPath("en"), zh: postListPath("zh") };

  return (
    <SiteFrame>
      <main className="section section-first shell" id="main">
        <div className="section-head">
          <h1>
            Quest Log<i>.</i>
          </h1>
          <LanguageSwitch current={lang} hrefs={hrefs} />
        </div>
        <PostList lang={lang} listing={listings[lang]} />
      </main>
    </SiteFrame>
  );
}
