// Reading a post's YAML front matter. Used at build time (src/lib/posts.ts)
// and by the command-line scripts; Node runs it directly with type stripping,
// hence the explicit .ts import.
import { parse as parseYaml } from "yaml";

import {
  LANGS,
  isLang,
  isValidSlug,
  otherLang,
  postPath,
  type Lang,
  type PostFrontmatter,
} from "./post-format.ts";

/** Split a Markdown/MDX source into its YAML front matter and body. */
export function splitFrontmatter(source: string): {
  yaml: string | null;
  body: string;
} {
  const match = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(
    source.replace(/^\uFEFF/, ""),
  );
  if (!match) return { yaml: null, body: source.replace(/^\uFEFF/, "") };
  return { yaml: match[1], body: source.slice(source.indexOf(match[0]) + match[0].length) };
}

function optionalString(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim();
  return text || undefined;
}

function dateString(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return optionalString(value);
}

/**
 * Read and check the front matter of a blog post. `expected` is the slug and
 * language implied by the file's path (`content/posts/<slug>/<lang>.mdx`).
 * Throws one error listing every problem found.
 */
export function parsePost(
  source: string,
  expected?: { slug: string; lang: Lang },
): { frontmatter: PostFrontmatter; body: string } {
  const where = expected
    ? `content/posts/${expected.slug}/${expected.lang}.mdx`
    : "post";
  const { yaml, body } = splitFrontmatter(source);
  if (yaml === null) {
    throw new Error(`${where}: missing YAML front matter (--- ... ---).`);
  }

  const parsed: unknown = parseYaml(yaml);
  const data = (
    parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}
  ) as Record<string, unknown>;
  const problems: string[] = [];

  const title = optionalString(data.title);
  if (!title) problems.push("`title` is required");

  const date = dateString(data.date);
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    problems.push("`date` must be YYYY-MM-DD");
  }

  const lang = data.lang;
  if (!isLang(lang)) {
    problems.push(`\`lang\` must be one of ${LANGS.join(", ")}`);
  } else if (expected && lang !== expected.lang) {
    problems.push(`\`lang: ${lang}\` does not match the file name`);
  }

  const slug = optionalString(data.slug);
  if (!slug || !isValidSlug(slug)) {
    problems.push("`slug` must be lowercase letters, digits and hyphens");
  } else if (expected && slug !== expected.slug) {
    problems.push(`\`slug: ${slug}\` does not match the folder name`);
  }

  const translation = optionalString(data.translation);
  if (translation && isLang(lang) && slug) {
    const target = postPath(otherLang(lang), slug);
    if (translation !== target) {
      problems.push(`\`translation\` must be ${target} or empty`);
    }
  }

  let tags: string[] = [];
  if (Array.isArray(data.tags)) {
    tags = data.tags.map((tag) => String(tag).trim()).filter(Boolean);
  } else if (optionalString(data.tags)) {
    tags = String(data.tags)
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  const cover = optionalString(data.cover);
  if (cover && !/^(\/|https?:\/\/)/.test(cover)) {
    problems.push("`cover` must be a site path starting with / or a full URL");
  }

  if (
    data.draft !== undefined &&
    data.draft !== null &&
    typeof data.draft !== "boolean"
  ) {
    problems.push("`draft` must be true or false");
  }

  if (problems.length > 0) {
    throw new Error(`${where}: ${problems.join("; ")}.`);
  }

  return {
    frontmatter: {
      title: title as string,
      date: date as string,
      lang: lang as Lang,
      slug: slug as string,
      translation,
      tags,
      summary: optionalString(data.summary),
      cover,
      draft: data.draft === true,
    },
    body,
  };
}
