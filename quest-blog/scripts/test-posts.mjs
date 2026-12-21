import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { compile, createProcessor } from "@mdx-js/mdx";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import { LANGS, otherLang, postPath } from "../src/lib/post-format.ts";
import { parsePost, splitFrontmatter } from "../src/lib/post-frontmatter.ts";
import { postsDirectory, project } from "./lib/cli.mjs";
import { toPlatformMarkdown, toXThread, xLength } from "./lib/export.mjs";
import { formatFrontmatter, setFrontmatterField } from "./lib/frontmatter.mjs";
import { convertObsidian } from "./lib/obsidian.mjs";

const remarkPlugins = [remarkFrontmatter, remarkGfm, remarkMath];
const parser = createProcessor({ remarkPlugins });

function collect(source) {
  const found = { math: [], code: [], components: [], headings: 0 };
  const walk = (node) => {
    if (node.type === "math") found.math.push(node.value);
    if (node.type === "code") found.code.push(node.value);
    if (node.type === "heading") found.headings += 1;
    if (node.type.startsWith("mdxJsx")) found.components.push(node.name);
    node.children?.forEach(walk);
  };
  walk(parser.parse(source));
  return found;
}

// --- Every post: valid front matter, compiles, translations line up ---------

let postCount = 0;
for (const entry of await fs.readdir(postsDirectory, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const versions = {};
  for (const lang of LANGS) {
    const file = path.join(postsDirectory, entry.name, `${lang}.mdx`);
    const source = await fs.readFile(file, "utf8").catch(() => null);
    if (source === null) continue;
    const { frontmatter } = parsePost(source, { slug: entry.name, lang });
    await compile(source, { remarkPlugins });
    versions[lang] = { source, frontmatter };
    postCount += 1;
  }
  assert.ok(Object.keys(versions).length > 0, `${entry.name}: no en.mdx or zh.mdx`);

  for (const lang of LANGS) {
    const version = versions[lang];
    const sibling = versions[otherLang(lang)];
    if (!version) continue;
    const where = `content/posts/${entry.name}/${lang}.mdx`;
    if (!sibling) {
      assert.equal(
        version.frontmatter.translation,
        undefined,
        `${where}: \`translation\` points at a version that does not exist`,
      );
      continue;
    }
    assert.equal(
      version.frontmatter.translation,
      postPath(otherLang(lang), entry.name),
      `${where}: \`translation\` must link to the other language`,
    );
    for (const field of ["date", "tags", "cover"]) {
      assert.deepEqual(
        version.frontmatter[field],
        sibling.frontmatter[field],
        `${where}: \`${field}\` differs between the two languages`,
      );
    }
    if (lang === "en") {
      // A translation changes prose only.
      const a = collect(version.source);
      const b = collect(sibling.source);
      assert.deepEqual(a.math, b.math, `${entry.name}: display math differs between languages`);
      assert.deepEqual(a.code, b.code, `${entry.name}: code blocks differ between languages`);
      assert.deepEqual(a.components, b.components, `${entry.name}: components differ between languages`);
      assert.equal(a.headings, b.headings, `${entry.name}: heading count differs between languages`);
    }
  }
}

// --- Front matter ------------------------------------------------------------

const frontmatter = {
  title: 'A "quoted": title',
  date: "2026-12-21",
  lang: "en",
  slug: "a-post",
  translation: "/zh/posts/a-post/",
  tags: ["llm", "kaggle"],
  summary: "One line: with a colon.",
  cover: "/images/posts/a-post/cover.png",
  draft: true,
};
const formatted = formatFrontmatter(frontmatter);
assert.deepEqual(parsePost(`${formatted}\nBody.\n`).frontmatter, frontmatter);
assert.equal(
  parsePost(setFrontmatterField(`${formatted}\nBody.\n`, "draft", "false")).frontmatter.draft,
  false,
);
assert.throws(() => parsePost("No front matter."), /missing YAML front matter/);
assert.throws(
  () => parsePost(formatted.replace("lang: en", "lang: fr")),
  /`lang` must be one of/,
);
assert.throws(
  () => parsePost(formatted.replace("/zh/posts/a-post/", "/zh/posts/other/")),
  /`translation` must be/,
);
assert.throws(
  () => parsePost(formatted, { slug: "a-post", lang: "zh" }),
  /does not match the file name/,
);

// The template must itself be a valid post.
const template = await fs.readFile(path.join(project, "templates/post.mdx"), "utf8");
assert.equal(parsePost(template).frontmatter.draft, true);
await compile(template, { remarkPlugins });

// --- Import: the Obsidian fixture note ---------------------------------------

const note = await fs.readFile(
  path.join(project, "scripts/fixtures/vault/notes/注意力机制笔记.md"),
  "utf8",
);
const asked = [];
const imported = convertObsidian(splitFrontmatter(note).body, {
  image: (target) => {
    asked.push(target);
    return target === "demo.mp4" ? "/images/posts/t/demo.mp4" : `/images/posts/t/${asked.length}.png`;
  },
  link: (target) => ({ "paged-attention": "/garden/#paged-attention" })[target] ?? null,
});
const mdx = imported.mdx;
await compile(mdx, { remarkPlugins });
assert.deepEqual(asked, [
  "Pasted image 20261220.png",
  "损失曲线.png",
  "demo.mp4",
  "local diagram.png",
]);
assert.deepEqual(imported.missing, []);
assert.equal(imported.warnings.length, 2, "one unknown wiki link each");
for (const expected of [
  "![](/images/posts/t/1.png)",
  '<img src="/images/posts/t/2.png" alt="训练损失曲线" width="400" />',
  "![本地图](/images/posts/t/4.png)",
  "![远程图](https://example.com/remote.png)",
  '<video controls playsInline src="/images/posts/t/demo.mp4" />',
  '<Callout type="tip" title={"记住 {这个} 结论"}>',
  '<Callout type="warning">',
  "> 普通引用保持不变。",
  "[PagedAttention 笔记](/garden/#paged-attention)",
  "不存在的笔记 › 某一节",
  "当 x \\< 10 且集合 \\{a, b\\} 非空时，<mark>这句话高亮</mark>",
  "[https://example.com/a?b=1](https://example.com/a?b=1)",
  "换行<br />结束。\n",
  'const a = { b: "<not jsx>" }; // [[not a link]] $not math$ ==no==',
  "`{x} <y> [[z]] $w$`",
  "$\\mathrm{softmax}(z)_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}}$",
  "价格是 $5 不是公式",
  "scores = q @ k.T / math.sqrt(d_k)  # {dict} <tag>",
]) {
  assert.ok(mdx.includes(expected), `Import lost: ${expected}\n\n${mdx}`);
}
for (const gone of ["只给自己看", "html 注释", "^block-id", "[[", "==这句话"]) {
  assert.ok(
    !mdx.replace(/```[\s\S]*?```|`[^`\n]+`/g, "").includes(gone),
    `Import kept: ${gone}`,
  );
}
assert.deepEqual(collect(mdx).math, [
  "\\mathrm{Attention}(Q,K,V)=\\mathrm{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V",
  "\\begin{aligned}\na &= b + c \\\\\n&= d\n\\end{aligned}",
]);
assert.deepEqual(collect(mdx).components, ["img", "video", "Callout", "Callout", "mark", "br"]);
assert.deepEqual(
  convertObsidian("- item $$x$$ tail\n> quote\n> $$\n> y\n> $$\n", { image: () => null, link: () => null }).mdx,
  "- item \n\n  $$\n  x\n  $$\n\n   tail\n> quote\n> $$\n> y\n> $$\n",
);

// --- Export -------------------------------------------------------------------

const post = `---
title: A post
---

import Demo from '@/components/Demo'

## Heading

Inline $\\alpha$ and a [site link](/garden/#x), an [anchor](#heading) and ![pic](/images/posts/a/pic.png).

$$
a = b
+ c
$$

<Demo steps={3} />

<video controls src="/images/posts/a/clip.mp4" />

<Callout type="tip" title="Remember">

Callout body with <mark>marked</mark> text.

</Callout>

<img src="/images/posts/a/wide.png" alt="Wide" width="400" />

{/* a comment */}

| a | b |
| - | - |
| 1 | 2 |
`;
const url = "https://shakewingo.github.io/en/posts/a/";
const wechat = toPlatformMarkdown(post, { lang: "en", url, math: "latex" });
assert.deepEqual(wechat.placeholders, ["<Demo>", "<video>"]);
for (const expected of [
  "Inline $\\alpha$ and a [site link](https://shakewingo.github.io/garden/#x), an anchor and ![pic](https://shakewingo.github.io/images/posts/a/pic.png).",
  "$$\na = b\n+ c\n$$",
  "> **Placeholder: on the blog this is the interactive/animated component `<Demo>`. Insert a GIF or video here.** See the live version in the original post: <https://shakewingo.github.io/en/posts/a/>",
  "Source file: <https://shakewingo.github.io/images/posts/a/clip.mp4>",
  "> **Remember**\n>\n> Callout body with marked text.",
  "![Wide](https://shakewingo.github.io/images/posts/a/wide.png)",
  "| a | b |",
  "is at: <https://shakewingo.github.io/en/posts/a/>",
]) {
  assert.ok(wechat.markdown.includes(expected), `WeChat export lost: ${expected}\n\n${wechat.markdown}`);
}
for (const gone of ["title: A post", "import Demo", "a comment", "<Demo steps", "<video controls", "<Callout", "<img", "<mark", "](/"]) {
  assert.ok(!wechat.markdown.includes(gone), `WeChat export kept: ${gone}`);
}

const zhihu = toPlatformMarkdown(post, { lang: "zh", url, math: "zhihu" });
assert.ok(zhihu.markdown.includes("Inline $$\\alpha$$ and"));
assert.ok(zhihu.markdown.includes("\n\n$$a = b + c$$\n\n"));
assert.ok(zhihu.markdown.includes("**【占位】这里在博客上是交互/动画组件 `<Demo>`，请在此处插入 GIF 或视频。**"));
assert.ok(!/(?<!\$)\$(?!\$)/.test(zhihu.markdown), "Zhihu export has single-dollar math");

assert.equal(xLength("a".repeat(10)), 10);
assert.equal(xLength("中文"), 4);
assert.equal(xLength(`see ${"https://example.com/".padEnd(80, "x")}`), 27);
const long = `${"This sentence is here to fill the section with ordinary prose. ".repeat(12)}`;
const thread = toXThread(
  `## Intro\n\n${long}\n\n## Method\n\nWe use $\\frac{a}{b}$ here, which is skipped. ${long}\n\n## A\n\n${long}\n\n## B\n\n${long}\n\n## Results\n\nThe learning rate $\\alpha$ matters more than anything else here. ${long}\n`,
  { title: "A post", summary: `${"Summary sentence number one. ".repeat(20)}`, url },
);
assert.equal(thread.length, 6);
thread.forEach((each, index) => {
  assert.ok(each.startsWith(`${index + 1}/6 `));
  assert.ok(xLength(each) < 280, `Thread post ${index + 1} is too long`);
  assert.ok(each.length > 40);
});
assert.ok(thread[0].startsWith("1/6 A post\n\nSummary sentence number one."));
assert.ok(thread[2].startsWith("3/6 Method: This sentence"));
assert.ok(thread[4].startsWith("5/6 Results: The learning rate α matters"));
assert.ok(thread[5].endsWith(url));

console.log(
  `Post checks passed: ${postCount} post files (front matter, MDX, translation links, matching math/code/components), Obsidian import, WeChat/Zhihu/X export.`,
);
