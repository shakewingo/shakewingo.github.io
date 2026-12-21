import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";

import PostLayout from "@/components/PostLayout";
import {
  LANGS,
  LANG_TAGS,
  isLang,
  postPath,
  type Lang,
} from "@/lib/post-format";
import { defaultLangOf, getPost, getPosts, versionFor } from "@/lib/posts";

type PageProps = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;

// Every post gets a page in both languages. One without a version of its own
// shows the other language with a note instead of a 404.
export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.flatMap((post) =>
    LANGS.map((lang) => ({ lang, slug: post.slug })),
  );
}

async function loadPost(params: PageProps["params"]) {
  const { lang, slug } = await params;
  const post = isLang(lang) ? await getPost(slug) : undefined;
  if (!post || !isLang(lang)) notFound();
  return { post, requestedLang: lang, version: versionFor(post, lang) };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { post, version } = await loadPost(params);
  const languages: Record<string, string> = {};
  for (const lang of Object.keys(post.versions) as Lang[]) {
    languages[LANG_TAGS[lang]] = postPath(lang, post.slug);
  }
  languages["x-default"] = postPath(defaultLangOf(post), post.slug);
  // A fallback page's canonical is the version it actually shows.
  const canonical = postPath(version.lang, post.slug);

  return {
    title: version.title,
    description: version.summary,
    alternates: { canonical, languages },
    openGraph: {
      type: "article",
      title: version.title,
      description: version.summary,
      url: canonical,
      locale: version.lang === "zh" ? "zh_CN" : "en_US",
      publishedTime: version.date,
      authors: ["Ying Yao"],
      tags: version.tags,
      images: version.cover ? [version.cover] : undefined,
    },
  };
}

export default async function PostPage({ params }: PageProps) {
  const { post, requestedLang, version } = await loadPost(params);
  const { default: Content } = (await import(
    `@content/posts/${post.slug}/${version.lang}.mdx`
  )) as { default: ComponentType };

  return (
    <PostLayout post={post} version={version} requestedLang={requestedLang}>
      <Content />
    </PostLayout>
  );
}
