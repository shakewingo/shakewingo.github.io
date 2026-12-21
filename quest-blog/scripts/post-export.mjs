/**
 * Export a blog post as Markdown for other platforms.
 *
 *   npm run post:export -- <slug> <lang> [--target wechat|zhihu|x]...
 *
 * Writes exports/<slug>/<lang>/{wechat,zhihu,x}.md (git-ignored). All targets
 * by default. Works offline.
 */
import fs from "node:fs/promises";
import path from "node:path";

import { absoluteUrl, isLang, postPath } from "../src/lib/post-format.ts";
import { parsePost } from "../src/lib/post-frontmatter.ts";
import { fail, parseArgs, postsDirectory, project } from "./lib/cli.mjs";
import { toPlatformMarkdown, toXThread, xLength } from "./lib/export.mjs";

const TARGETS = ["wechat", "zhihu", "x"];
const { positional, options } = parseArgs(process.argv.slice(2), ["target"]);
const [slug, lang] = positional;
if (positional.length !== 2 || !isLang(lang)) {
  fail("Usage: npm run post:export -- <slug> <en|zh> [--target wechat|zhihu|x]");
}
const targets = (options.target ?? TARGETS).flatMap((each) => each.split(","));
for (const target of targets) {
  if (!TARGETS.includes(target)) {
    fail(`Unknown target "${target}". Use ${TARGETS.join(", ")}.`);
  }
}

async function readPost(language) {
  const file = path.join(postsDirectory, slug, `${language}.mdx`);
  const source = await fs.readFile(file, "utf8").catch(() => null);
  if (source === null) return null;
  return {
    source,
    ...parsePost(source, { slug, lang: language }).frontmatter,
    url: absoluteUrl(postPath(language, slug)),
  };
}

const post = await readPost(lang);
if (!post) fail(`No post at content/posts/${slug}/${lang}.mdx`);

const directory = path.join(project, "exports", slug, lang);
await fs.mkdir(directory, { recursive: true });
const written = [];
const notes = [];
const write = async (name, content) => {
  const file = path.join(directory, name);
  await fs.writeFile(file, content);
  written.push(path.relative(project, file));
};

for (const target of targets) {
  if (target === "x") {
    // The thread is written in English whatever the post's language.
    const english = lang === "en" ? post : await readPost("en");
    if (!english) {
      notes.push(
        `x: skipped. The thread is drafted from the English version, which does not exist yet. Run /translate-post ${slug} zh first.`,
      );
      continue;
    }
    const posts = toXThread(english.source, english);
    const tooLong = posts.filter((each) => xLength(each) >= 280);
    if (tooLong.length > 0) fail(`x: a drafted post is 280 characters or more.`);
    await write(
      "x.md",
      [
        `# X thread draft: ${english.title}`,
        "",
        `${posts.length} posts, drafted from the English version by picking sentences from each section. Rewrite freely before posting. Counts are as X counts them (a link is 23).`,
        "",
        ...posts.flatMap((each, index) => [
          `## Post ${index + 1} of ${posts.length} (${xLength(each)}/280)`,
          "",
          each,
          "",
        ]),
      ].join("\n"),
    );
    continue;
  }

  const { markdown, placeholders } = toPlatformMarkdown(post.source, {
    lang,
    url: post.url,
    math: target === "zhihu" ? "zhihu" : "latex",
  });
  await write(`${target}.md`, markdown);
  if (placeholders.length > 0) {
    notes.push(
      `${target}: ${placeholders.length} placeholder(s) to replace with a GIF or video: ${placeholders.join(", ")}`,
    );
  }
}

console.log(`\n${post.title}\n${post.url}\n`);
for (const file of written) console.log(`✓ ${file}`);
for (const note of notes) console.log(`! ${note}`);
if (post.draft) {
  console.log("! This post is a draft: the link above will not work until it is published.");
}
console.log(
  [
    "",
    "Fields to fill in by hand on each platform:",
    `  Title:    ${post.title}`,
    `  Summary:  ${post.summary ?? "(none in front matter)"}`,
    `  Tags:     ${post.tags.join(", ") || "(none)"}`,
    `  Cover:    ${post.cover ? absoluteUrl(post.cover) : "(none)"}`,
    `  Original: ${post.url}`,
    "",
    "See docs/WRITING.md for what to do with each file.",
  ].join("\n"),
);
// Asking for a target by name and not getting it is a failure.
if (options.target && written.length < targets.length) process.exitCode = 1;
