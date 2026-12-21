import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  articleProse,
  estimateReadingMinutes,
  readingDetailsFromSource,
} from "../src/lib/reading.ts";

const mdx = `import Layout from './Layout'

export const metadata = {
  title: 'PRIVATE METADATA',

  description: 'THIS MUST NEVER BECOME AN EXCERPT',
}

export default ({ children }) => (
  <Layout>

    {children}
  </Layout>
)

# A visible heading

A **real** first paragraph with [a link](https://example.com) and \`inline code\`.

Second paragraph. {"invisible expression"}

Third paragraph stays outside the summary.

\`\`\`js
const hiddenCode = 'ignore this block';
\`\`\`

$$
\\theta = \\frac{1}{2}
$$
`;
const details = readingDetailsFromSource(mdx);
assert.equal(
  details.summary,
  "A real first paragraph with a link and inline code. Second paragraph.",
);
assert.equal(details.readingMinutes, 1);
const prose = articleProse(mdx);
assert.ok(prose.includes("A visible heading"));
assert.ok(prose.includes("Third paragraph stays outside the summary."));
for (const excluded of [
  "PRIVATE",
  "EXCERPT",
  "Layout",
  "children",
  "invisible expression",
  "hiddenCode",
  "theta",
]) {
  assert.ok(
    !prose.includes(excluded),
    `Unexpected authoring syntax in prose: ${excluded}`,
  );
}

const mixedOpening = `English ${"中文".repeat(220)}`;
assert.equal(
  readingDetailsFromSource(mixedOpening).summary,
  `${Array.from(mixedOpening).slice(0, 320).join("")}…`,
);
assert.equal(
  readingDetailsFromSource("中".repeat(400)).summary,
  `${"中".repeat(320)}…`,
);
assert.equal(
  readingDetailsFromSource(`${"a ".repeat(158)}lengthyword ends here`).summary,
  `${"a ".repeat(158).trim()}…`,
);
assert.equal(estimateReadingMinutes("word ".repeat(440)), 2);
assert.equal(estimateReadingMinutes("中".repeat(800)), 2);
assert.equal(estimateReadingMinutes("word ".repeat(220) + "中".repeat(400)), 2);
assert.equal(estimateReadingMinutes(""), 1);

const frontmatterOnly = readingDetailsFromSource(
  "---\ntitle: HIDDEN TITLE\nsummary: HIDDEN SUMMARY\n---\n\nVisible opening.\n",
);
assert.equal(frontmatterOnly.summary, "Visible opening.");

for (const lang of ["en", "zh"]) {
  const article = await readFile(
    new URL(`../content/posts/gd-vs-ols/${lang}.mdx`, import.meta.url),
    "utf8",
  );
  const fromFile = readingDetailsFromSource(article);
  assert.ok(!articleProse(article).includes("draft:"));
  assert.equal(
    fromFile.readingMinutes,
    estimateReadingMinutes(articleProse(article)),
  );
  if (lang === "en") {
    assert.ok(
      fromFile.summary.startsWith("Gradient descent is a popular method"),
    );
    assert.equal(fromFile.readingMinutes, 3);
  }
}
console.log(
  "Reading regressions passed: multiline metadata/layout, visible body, mixed-language truncation, word counts, YAML front matter, both language versions of the article.",
);
