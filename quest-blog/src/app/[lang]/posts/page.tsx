import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Orbit } from "lucide-react";

import LanguageSwitch from "@/components/LanguageSwitch";
import PostList from "@/components/PostList";
import { ui } from "@/lib/i18n";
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
    title: ui[lang].listTitle,
    description: ui[lang].listDescription,
    alternates: { canonical: postListPath(lang), languages },
  };
}

export default async function PostListPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const listings = await getPostListings();
  const hrefs = { en: postListPath("en"), zh: postListPath("zh") };

  return (
    <div className="planet-blog post-index-page" lang={LANG_TAGS[lang]}>
      <main className="page-width section">
        <Link href="/" className="wordmark post-index-home" lang="en">
          <Orbit size={21} aria-hidden="true" /> Ying Yao
        </Link>
        <div className="section-heading">
          <div>
            <h1 lang="en">
              Quest Log<span className="heading-dot">.</span>
            </h1>
            <p>{ui[lang].listDescription}</p>
          </div>
          <LanguageSwitch current={lang} hrefs={hrefs} />
        </div>
        <PostList lang={lang} listing={listings[lang]} />
      </main>
    </div>
  );
}
