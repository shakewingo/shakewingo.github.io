import fs from "node:fs/promises";
import path from "node:path";

import {
  DEFAULT_LANG,
  LANGS,
  isValidSlug,
  otherLang,
  postPath,
  type Lang,
  type PostFrontmatter,
} from "@/lib/post-format";
import { parsePost } from "@/lib/post-frontmatter";
import { readingDetailsFromSource } from "@/lib/reading";

export type PostVersion = PostFrontmatter & {
  summary: string;
  readingMinutes: number;
};

export type Post = {
  slug: string;
  versions: Partial<Record<Lang, PostVersion>>;
};

export type PostListing = {
  /** Posts written in this language, newest first. */
  posts: PostVersion[];
  /** Posts that exist only in the other language, newest first. */
  untranslated: PostVersion[];
};

export const postsDirectory = path.join(process.cwd(), "content", "posts");

// Drafts render under `next dev` so they can be previewed, never in a build.
const includeDrafts = process.env.NODE_ENV !== "production";

async function readVersion(
  slug: string,
  lang: Lang,
): Promise<PostVersion | undefined> {
  let source: string;
  try {
    source = await fs.readFile(
      path.join(postsDirectory, slug, `${lang}.mdx`),
      "utf8",
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  const { frontmatter } = parsePost(source, { slug, lang });
  if (frontmatter.draft && !includeDrafts) return undefined;
  const reading = readingDetailsFromSource(source);
  return {
    ...frontmatter,
    summary: frontmatter.summary ?? reading.summary,
    readingMinutes: reading.readingMinutes,
  };
}

function newestFirst(a: PostVersion, b: PostVersion) {
  return b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);
}

export async function getPosts(): Promise<Post[]> {
  const entries = await fs.readdir(postsDirectory, { withFileTypes: true });
  const posts = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(async (entry): Promise<Post | undefined> => {
        const slug = entry.name;
        if (!isValidSlug(slug)) {
          throw new Error(`content/posts/${slug}: invalid post folder name.`);
        }
        const versions: Post["versions"] = {};
        for (const lang of LANGS) {
          const version = await readVersion(slug, lang);
          if (version) versions[lang] = version;
        }
        // A published pair must point at each other, so neither page ships
        // without its language switch target.
        for (const lang of LANGS) {
          const version = versions[lang];
          const sibling = versions[otherLang(lang)];
          if (version && sibling && !sibling.draft && !version.translation) {
            throw new Error(
              `content/posts/${slug}/${lang}.mdx: set \`translation: ${postPath(otherLang(lang), slug)}\`.`,
            );
          }
        }
        return Object.keys(versions).length > 0 ? { slug, versions } : undefined;
      }),
  );
  return posts.filter((post): post is Post => post !== undefined);
}

export async function getPost(slug: string): Promise<Post | undefined> {
  return (await getPosts()).find((post) => post.slug === slug);
}

/** The version to show for a language: its own, or else the other one. */
export function versionFor(post: Post, lang: Lang): PostVersion {
  const version = post.versions[lang] ?? post.versions[otherLang(lang)];
  if (!version) throw new Error(`Post ${post.slug} has no versions.`);
  return version;
}

/** The language `x-default` and pre-bilingual URLs point at. */
export function defaultLangOf(post: Post): Lang {
  return post.versions[DEFAULT_LANG] ? DEFAULT_LANG : otherLang(DEFAULT_LANG);
}

export async function getPostListings(): Promise<Record<Lang, PostListing>> {
  const posts = await getPosts();
  const listing = (lang: Lang): PostListing => ({
    posts: posts
      .flatMap((post) => post.versions[lang] ?? [])
      .sort(newestFirst),
    untranslated: posts
      .flatMap((post) =>
        post.versions[lang] ? [] : (post.versions[otherLang(lang)] ?? []),
      )
      .sort(newestFirst),
  });
  return { en: listing("en"), zh: listing("zh") };
}
