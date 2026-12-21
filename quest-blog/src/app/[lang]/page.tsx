import { notFound } from "next/navigation";

import RedirectPage from "@/components/RedirectPage";
import { LANGS, isLang, postListPath } from "@/lib/post-format";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return {
    alternates: { canonical: postListPath(lang) },
    robots: { index: false, follow: true },
  };
}

// /en/ and /zh/ have no page of their own; send them to that language's posts.
export default async function LangPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <RedirectPage to={postListPath(lang)} />;
}
