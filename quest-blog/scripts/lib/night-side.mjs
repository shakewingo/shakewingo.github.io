import { parse as parseYaml } from "yaml";

import { LANGS } from "../../src/lib/post-format.ts";
import { parsePost, splitFrontmatter } from "../../src/lib/post-frontmatter.ts";
import { readingDetailsFromSource } from "../../src/lib/reading.ts";

/** Read one private note. Throws with the file name when it cannot be locked. */
export function readNote(source, name) {
  let post;
  try {
    post = parsePost(source);
  } catch (error) {
    throw new Error(error.message.replace(/^post:/, `${name}:`));
  }
  const { frontmatter } = post;
  const { yaml } = splitFrontmatter(source);
  const isPublic = parseYaml(yaml).public ?? false;
  if (typeof isPublic !== "boolean") {
    throw new Error(`${name}: \`public\` must be true or false.`);
  }
  const markdown = post.body
    .replace(/%%[\s\S]*?%%/g, "")
    .replace(/(?<!!)\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, "$1")
    .trim();
  // A local image would have to be a public file, which defeats the lock.
  if (!isPublic && /!\[\[|!\[[^\]]*\]\((?!https?:)/.test(markdown)) {
    throw new Error(`${name}: images cannot be locked yet. Remove them first.`);
  }
  return {
    slug: frontmatter.slug,
    lang: frontmatter.lang,
    isPublic,
    version: {
      title: frontmatter.title,
      date: frontmatter.date,
      summary: frontmatter.summary,
      readingMinutes: readingDetailsFromSource(markdown).readingMinutes,
      markdown,
    },
  };
}

/** Pair language versions by slug, oldest first so entry numbers stay put. */
export function groupNotes(notes) {
  const bySlug = new Map();
  for (const { slug, lang, version } of notes) {
    const entry = bySlug.get(slug) ?? { slug, versions: {} };
    if (entry.versions[lang]) {
      throw new Error(`Two notes share slug \`${slug}\` and lang \`${lang}\`.`);
    }
    entry.versions[lang] = version;
    bySlug.set(slug, entry);
  }
  const dateOf = (entry) =>
    LANGS.map((lang) => entry.versions[lang]?.date ?? "9999").sort()[0];
  return [...bySlug.values()].sort(
    (a, b) =>
      dateOf(a).localeCompare(dateOf(b)) || a.slug.localeCompare(b.slug),
  );
}
