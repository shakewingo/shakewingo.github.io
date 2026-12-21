import { notFound } from "next/navigation";

import RedirectPage from "@/components/RedirectPage";
import { postPath } from "@/lib/post-format";
import { defaultLangOf, getPost } from "@/lib/posts";

// Posts published at /quests/<slug>/ before the blog became bilingual. Their
// old URLs forward to the language they were written in. Posts added since
// then never had a /quests/ URL, so do not add them here.
const legacySlugs = ["gd-vs-ols"];

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return legacySlugs.map((slug) => ({ slug }));
}

async function target(params: PageProps["params"]) {
  const { slug } = await params;
  const post = legacySlugs.includes(slug) ? await getPost(slug) : undefined;
  if (!post) notFound();
  return postPath(defaultLangOf(post), post.slug);
}

export async function generateMetadata({ params }: PageProps) {
  return {
    alternates: { canonical: await target(params) },
    robots: { index: false, follow: true },
  };
}

export default async function LegacyQuestPage({ params }: PageProps) {
  return <RedirectPage to={await target(params)} />;
}
