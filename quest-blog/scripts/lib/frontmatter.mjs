import { stringify } from "yaml";

function scalar(value) {
  return stringify(value, { lineWidth: 0 }).trim();
}

/** Write front matter in the template's field order. */
export function formatFrontmatter(frontmatter) {
  const { title, date, lang, slug, translation, tags, summary, cover, draft } =
    frontmatter;
  return [
    "---",
    `title: ${scalar(title)}`,
    `date: ${date}`,
    `lang: ${lang}`,
    `slug: ${slug}`,
    `translation:${translation ? ` ${translation}` : ""}`,
    `tags: [${(tags ?? []).map(scalar).join(", ")}]`,
    `summary:${summary ? ` ${scalar(summary)}` : ""}`,
    `cover:${cover ? ` ${cover}` : ""}`,
    `draft: ${draft ? "true" : "false"}`,
    "---",
    "",
  ].join("\n");
}

/** Set one field in a post's front matter, leaving every other line as is. */
export function setFrontmatterField(source, field, value) {
  const end = source.indexOf("\n---", 3);
  if (!source.startsWith("---") || end === -1) {
    throw new Error("Post has no front matter.");
  }
  const head = source.slice(0, end);
  const line = `${field}: ${value}`;
  const pattern = new RegExp(`^${field}:.*$`, "m");
  return (
    (pattern.test(head) ? head.replace(pattern, line) : `${head}\n${line}`) +
    source.slice(end)
  );
}
