/**
 * Turn a blog post (MDX) into Markdown for other platforms.
 *
 * The blog is the full version. Elsewhere, anything that needs React (an
 * interactive or animated component, a video) becomes a placeholder asking for
 * a GIF or video, with a link back to the post.
 */
import { createProcessor } from "@mdx-js/mdx";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkStringify from "remark-stringify";
import { unified } from "unified";

import { absoluteUrl } from "../../src/lib/post-format.ts";

const parser = createProcessor({
  remarkPlugins: [remarkFrontmatter, remarkGfm, remarkMath],
});
const writer = unified()
  .use(remarkStringify, { bullet: "-", emphasis: "*", rule: "-" })
  .use(remarkGfm)
  .use(remarkMath);

// HTML written inline in a post that is only formatting: keep what is inside.
const TRANSPARENT = new Set([
  "a", "abbr", "aside", "b", "blockquote", "center", "details", "div", "em",
  "figcaption", "figure", "i", "kbd", "mark", "p", "section", "small", "span",
  "strong", "sub", "summary", "sup", "u",
]);

const text = (value) => ({ type: "text", value });
const paragraph = (children) => ({ type: "paragraph", children });

const wording = {
  zh: {
    placeholder: (name) => [
      text("【占位】这里在博客上是交互/动画组件 "),
      { type: "inlineCode", value: name },
      text("，请在此处插入 GIF 或视频。"),
    ],
    source: "素材文件：",
    live: "完整的交互版本见博客原文：",
    footer: "本文首发于我的博客，完整版（含公式与交互演示）见：",
  },
  en: {
    placeholder: (name) => [
      text("Placeholder: on the blog this is the interactive/animated component "),
      { type: "inlineCode", value: name },
      text(". Insert a GIF or video here."),
    ],
    source: "Source file: ",
    live: "See the live version in the original post: ",
    footer:
      "First published on my blog. The full version, with the math and interactive pieces, is at: ",
  },
};

function attributeOf(node, name) {
  const found = node.attributes?.find(
    (each) => each.type === "mdxJsxAttribute" && each.name === name,
  );
  if (!found) return undefined;
  if (typeof found.value === "string") return found.value;
  // {"a string"} written as an expression.
  try {
    const parsed = JSON.parse(found.value?.value ?? "");
    return typeof parsed === "string" ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function siteUrl(url) {
  return url.startsWith("/") && !url.startsWith("//") ? absoluteUrl(url) : url;
}

/**
 * @param {string} source Post source, front matter included.
 * @param {{ lang: "en" | "zh", url: string, math: "latex" | "zhihu" }} context
 * @returns {{ markdown: string, placeholders: string[] }}
 */
export function toPlatformMarkdown(source, { lang, url, math }) {
  const words = wording[lang];
  const placeholders = [];
  const link = (href) => ({ type: "link", url: href, children: [text(href)] });

  const convertAll = (nodes, flow) =>
    (nodes ?? []).flatMap((node) => convert(node, flow));

  function placeholder(node, flow) {
    const name = `<${node.name}>`;
    placeholders.push(name);
    const source = attributeOf(node, "src");
    const children = [
      { type: "strong", children: words.placeholder(name) },
      ...(source ? [text(` ${words.source}`), link(siteUrl(source)), text(" ")] : [text(" ")]),
      text(words.live),
      link(url),
    ];
    return flow
      ? [{ type: "blockquote", children: [paragraph(children)] }]
      : children;
  }

  function convert(node, flow) {
    switch (node.type) {
      case "yaml":
      case "mdxjsEsm":
      case "mdxFlowExpression":
      case "mdxTextExpression":
        return [];
      case "mdxJsxFlowElement":
      case "mdxJsxTextElement": {
        const isFlow = node.type === "mdxJsxFlowElement";
        if (node.name === null) return convertAll(node.children, isFlow);
        if (node.name === "Callout") {
          const title = attributeOf(node, "title");
          return [
            {
              type: "blockquote",
              children: [
                ...(title
                  ? [paragraph([{ type: "strong", children: [text(title)] }])]
                  : []),
                ...convertAll(node.children, true),
              ],
            },
          ];
        }
        if (node.name === "img") {
          const image = {
            type: "image",
            url: siteUrl(attributeOf(node, "src") ?? ""),
            alt: attributeOf(node, "alt") ?? "",
          };
          return isFlow ? [paragraph([image])] : [image];
        }
        if (node.name === "br") return isFlow ? [] : [{ type: "break" }];
        if (node.name === "hr") return [{ type: "thematicBreak" }];
        if (node.name === "a") {
          return [
            {
              type: "link",
              url: siteUrl(attributeOf(node, "href") ?? url),
              children: convertAll(node.children, false),
            },
          ];
        }
        if (TRANSPARENT.has(node.name)) return convertAll(node.children, isFlow);
        return placeholder(node, isFlow);
      }
      case "image":
        return [{ ...node, url: siteUrl(node.url) }];
      case "definition":
        return [{ ...node, url: siteUrl(node.url) }];
      case "link":
        // A link to a heading of this page has nowhere to go elsewhere.
        if (node.url.startsWith("#")) return convertAll(node.children, false);
        return [
          { ...node, url: siteUrl(node.url), children: convertAll(node.children, false) },
        ];
      case "inlineMath":
        return math === "zhihu"
          ? [{ type: "html", value: `$$${node.value.replace(/\s*\n\s*/g, " ")}$$` }]
          : [node];
      case "math":
        // Zhihu's Markdown import reads `$$...$$` only on a single line.
        return math === "zhihu"
          ? [{ type: "html", value: `$$${node.value.replace(/\s*\n\s*/g, " ").trim()}$$` }]
          : [node];
      default:
        return node.children
          ? [{ ...node, children: convertAll(node.children, flow) }]
          : [node];
    }
  }

  const tree = parser.parse(source);
  const body = { type: "root", children: convertAll(tree.children, true) };
  body.children.push(
    { type: "thematicBreak" },
    paragraph([text(words.footer), link(url)]),
  );
  return { markdown: writer.stringify(body), placeholders };
}

// --- X thread ---------------------------------------------------------------

const SYMBOLS = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", eta: "η",
  theta: "θ", lambda: "λ", mu: "μ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ",
  phi: "φ", omega: "ω", nabla: "∇", partial: "∂", infty: "∞", times: "×",
  cdot: "·", leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", approx: "≈",
};
const COMPLEX_MATH = "\uE002";
const GENERIC_HEADINGS =
  /^(intro(duction)?|background|overview|motivation|summary|conclusions?|tl;?dr|final thoughts)$/i;

/** One-symbol math reads fine as plain text; anything larger does not. */
function plainMath(value) {
  const plain = value
    .replace(/\\(?:boldsymbol|mathbf|bm|mathrm|mathit|text)\b\s*/g, "")
    .replace(/\\([A-Za-z]+)/g, (match, name) => SYMBOLS[name] ?? match)
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return /[\\^]/.test(plain) || plain.length > 12 ? COMPLEX_MATH : plain;
}

function plainText(node) {
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  if (node.type === "inlineMath") return plainMath(node.value);
  if (node.type === "break") return " ";
  if (node.type === "image" || node.type === "footnoteReference") return "";
  if (node.type.startsWith("mdx") && !node.children) return "";
  return (node.children ?? []).map(plainText).join("");
}

/** X counts a link as 23 characters and a CJK character as 2. */
export function xLength(post) {
  const withoutLinks = post.replace(/https?:\/\/\S+/g, "");
  const links = post.match(/https?:\/\/\S+/g)?.length ?? 0;
  let length = links * 23;
  for (const character of withoutLinks) {
    length += /[\u1100-\u{2FFFF}]/u.test(character) ? 2 : 1;
  }
  return length;
}

function fit(sentences, budget) {
  let result = "";
  for (const sentence of sentences) {
    const next = result ? `${result} ${sentence}` : sentence;
    if (xLength(next) > budget) break;
    result = next;
  }
  if (result || sentences.length === 0) return result;
  // Not even the first sentence fits: cut it at a word.
  const words = sentences[0].split(" ");
  while (words.length > 1 && xLength(`${words.join(" ")}…`) > budget) words.pop();
  return `${words.join(" ").replace(/[,;:]$/, "")}…`;
}

/**
 * Draft a short thread from an English post: the title and summary, one post
 * per section that has prose worth quoting, and the link.
 *
 * @param {string} source English post source.
 * @param {{ title: string, summary?: string, url: string }} context
 * @returns {string[]} Posts, each under 280 characters as X counts them.
 */
export function toXThread(source, { title, summary, url }) {
  const LIMIT = 279;
  const MAX_SECTIONS = 4;
  const sections = [{ heading: "", sentences: [] }];
  for (const node of parser.parse(source).children) {
    if (node.type === "heading") {
      sections.push({ heading: plainText(node).trim(), sentences: [] });
    } else if (node.type === "paragraph") {
      const prose = plainText(node).replace(/\s+/g, " ").trim();
      sections.at(-1).sentences.push(
        ...prose
          .split(/(?<=[.!?])\s+(?=[A-Z"“(])/)
          .filter(
            (sentence) =>
              !sentence.includes(COMPLEX_MATH) &&
              /[.!?]["”)]?$/.test(sentence) &&
              sentence.length >= 40,
          ),
      );
    }
  }

  let usable = sections.filter((section) => section.sentences.length > 0);
  if (usable.length > MAX_SECTIONS) {
    // Keep the opening sections and the last one, where the takeaway usually is.
    usable = [...usable.slice(0, MAX_SECTIONS - 1), usable.at(-1)];
  }
  const total = usable.length + 2;
  const numbered = (index) => {
    const prefix = `${index}/${total} `;
    return { prefix, budget: LIMIT - xLength(prefix) };
  };

  const posts = [];
  const opener = numbered(1);
  const lead = summary?.trim() || usable[0]?.sentences[0] || "";
  const leadBudget = opener.budget - xLength(`${title}\n\n`);
  const leadSentences = lead.split(/(?<=[.!?:])\s+/);
  posts.push(
    `${opener.prefix}${title}${lead ? `\n\n${fit(leadSentences, leadBudget)}` : ""}`,
  );

  usable.forEach((section, index) => {
    const { prefix, budget } = numbered(index + 2);
    const label =
      section.heading && !GENERIC_HEADINGS.test(section.heading)
        ? `${section.heading}: `
        : "";
    posts.push(
      `${prefix}${label}${fit(section.sentences, budget - xLength(label))}`,
    );
  });

  posts.push(`${total}/${total} The full post, with the math and derivations: ${url}`);
  return posts;
}
