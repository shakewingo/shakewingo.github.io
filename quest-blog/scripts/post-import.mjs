/**
 * Import an Obsidian note as a blog post.
 *
 *   npm run post:import -- <note.md> [--slug my-post] [--lang zh|en]
 *                          [--vault <dir>] [--assets <dir>]... [--force]
 *
 * Writes content/posts/<slug>/<lang>.mdx and copies the note's images to
 * public/images/posts/<slug>/. Works offline. Nothing is written if the
 * result is not valid MDX.
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { compile } from "@mdx-js/mdx";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { parse as parseYaml } from "yaml";

import {
  isLang,
  isValidSlug,
  otherLang,
  postPath,
} from "../src/lib/post-format.ts";
import { parsePost, splitFrontmatter } from "../src/lib/post-frontmatter.ts";
import { fail, parseArgs, postsDirectory, project } from "./lib/cli.mjs";
import { formatFrontmatter, setFrontmatterField } from "./lib/frontmatter.mjs";
import { convertObsidian } from "./lib/obsidian.mjs";

const { positional, options } = parseArgs(process.argv.slice(2), [
  "slug",
  "lang",
  "vault",
  "assets",
]);
if (positional.length !== 1) {
  fail(
    "Usage: npm run post:import -- <note.md> [--slug my-post] [--lang zh|en] [--vault <dir>] [--assets <dir>] [--force]",
  );
}

const notePath = path.resolve(positional[0]);
const noteDirectory = path.dirname(notePath);
const noteName = path.basename(notePath).replace(/\.(md|mdx|markdown)$/i, "");
const source = await fs.readFile(notePath, "utf8").catch(() => {
  fail(`Cannot read ${notePath}`);
});

const split = splitFrontmatter(source);
const properties = (split.yaml && parseYaml(split.yaml)) || {};
const text = (value) =>
  value === null || value === undefined ? "" : String(value).trim();

// --- Front matter -----------------------------------------------------------

let body = split.body;
const heading = /^\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\n|$)/.exec(body);
// The page renders the title itself, so a leading H1 would repeat it.
if (heading) body = body.slice(heading[0].length);

const title = text(properties.title) || heading?.[1] || noteName;

const slug =
  options.slug?.at(-1) ||
  text(properties.slug) ||
  noteName
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
if (!isValidSlug(slug)) {
  fail(
    `Cannot make a URL slug from "${noteName}". Pass --slug my-post-name (lowercase letters, digits, hyphens) or set \`slug\` in the note's properties.`,
  );
}

function detectLang() {
  const han = body.match(/\p{Script=Han}/gu)?.length ?? 0;
  const latin = body.match(/[A-Za-z]+/g)?.length ?? 0;
  return han > latin ? "zh" : "en";
}
const lang = options.lang?.at(-1) || text(properties.lang) || detectLang();
if (!isLang(lang)) fail(`Language must be en or zh, got "${lang}".`);

const today = new Date();
const date =
  (properties.date instanceof Date
    ? properties.date.toISOString().slice(0, 10)
    : text(properties.date).slice(0, 10)) ||
  [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

const tags = (
  Array.isArray(properties.tags)
    ? properties.tags
    : text(properties.tags).split(",")
)
  .map((tag) => text(tag).replace(/^#/, ""))
  .filter(Boolean);

const postFile = path.join(postsDirectory, slug, `${lang}.mdx`);
const siblingFile = path.join(postsDirectory, slug, `${otherLang(lang)}.mdx`);
const exists = (file) =>
  fs.access(file).then(
    () => true,
    () => false,
  );
if ((await exists(postFile)) && !options.force) {
  fail(
    `${path.relative(project, postFile)} already exists. Re-run with --force to overwrite it.`,
  );
}

// --- Images -----------------------------------------------------------------

async function findVault() {
  if (options.vault) return path.resolve(options.vault.at(-1));
  for (let dir = noteDirectory; ; dir = path.dirname(dir)) {
    if (await exists(path.join(dir, ".obsidian"))) return dir;
    if (dir === path.dirname(dir)) return null;
  }
}
const vault = await findVault();
const assetDirectories = (options.assets ?? []).map((dir) => path.resolve(dir));

// Obsidian finds an embed anywhere in the vault by file name alone.
let vaultIndex;
async function filesByName() {
  if (vaultIndex) return vaultIndex;
  vaultIndex = new Map();
  const walk = async (dir) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) {
        const list = vaultIndex.get(entry.name) ?? [];
        vaultIndex.set(entry.name, [...list, full]);
      }
    }
  };
  for (const root of [...assetDirectories, vault ?? noteDirectory]) {
    await walk(root);
  }
  return vaultIndex;
}

async function locate(target) {
  const direct = [
    path.resolve(noteDirectory, target),
    ...assetDirectories.map((dir) => path.join(dir, target)),
    ...(vault ? [path.join(vault, target)] : []),
  ];
  for (const candidate of direct) {
    if (await exists(candidate)) return candidate;
  }
  const matches = (await filesByName()).get(path.basename(target)) ?? [];
  return [...matches].sort((a, b) => a.length - b.length)[0] ?? null;
}

const imageDirectory = path.join(project, "public", "images", "posts", slug);
const copies = new Map(); // source file -> { name, data }

async function publicName(file, data) {
  const parsed = path.parse(file);
  const digest = createHash("sha1").update(data).digest("hex");
  const stem =
    parsed.name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `image-${digest.slice(0, 8)}`;
  const taken = async (name) => {
    for (const copy of copies.values()) {
      if (copy.name === name) return !copy.data.equals(data);
    }
    const current = await fs.readFile(path.join(imageDirectory, name)).catch(() => null);
    return current !== null && !current.equals(data) && !options.force;
  };
  const plain = `${stem}${parsed.ext.toLowerCase()}`;
  return (await taken(plain))
    ? `${stem}-${digest.slice(0, 6)}${parsed.ext.toLowerCase()}`
    : plain;
}

async function importImage(target) {
  const file = await locate(target);
  if (!file) return null;
  if (!copies.has(file)) {
    const data = await fs.readFile(file);
    copies.set(file, { name: await publicName(file, data), data });
  }
  return `/images/posts/${slug}/${copies.get(file).name}`;
}

// The converter is synchronous, so find every local file it will ask for first.
const wanted = new Set();
convertObsidian(body, {
  image: (target) => (wanted.add(target), "/pending"),
  link: () => null,
});
const imagePaths = new Map();
for (const target of wanted) imagePaths.set(target, await importImage(target));

// --- Wiki links -------------------------------------------------------------

const linkTargets = new Map();
const normalize = (name) => name.trim().toLowerCase();
for (const entry of await fs.readdir(postsDirectory, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  for (const each of ["en", "zh"]) {
    const file = path.join(postsDirectory, entry.name, `${each}.mdx`);
    if (!(await exists(file))) continue;
    const post = parsePost(await fs.readFile(file, "utf8")).frontmatter;
    const href = postPath(each, entry.name);
    // Prefer the version in the language being imported.
    if (each === lang || !linkTargets.has(normalize(entry.name))) {
      linkTargets.set(normalize(entry.name), href);
    }
    linkTargets.set(normalize(post.title), href);
  }
}
const wiki = JSON.parse(
  await fs.readFile(path.join(project, "src", "data", "llm-wiki.json"), "utf8"),
);
for (const node of wiki.nodes) {
  for (const name of [node.id, node.title, ...(node.aliases ?? [])]) {
    if (name && !linkTargets.has(normalize(name))) {
      linkTargets.set(normalize(name), `/garden/#${node.id}`);
    }
  }
}

// --- Convert, check, write --------------------------------------------------

const { mdx, warnings, missing } = convertObsidian(body, {
  image: (target) => imagePaths.get(target) ?? null,
  link: (target) =>
    linkTargets.get(normalize(target.replace(/^.*\//, ""))) ?? null,
});

let cover = text(properties.cover).replace(/^!?\[\[|\]\]$/g, "").split("|")[0];
if (cover && !/^(https?:\/\/|\/)/.test(cover)) {
  const imported = await importImage(cover);
  if (!imported) missing.push(`${cover} (cover)`);
  cover = imported ?? "";
}

const hasSibling = await exists(siblingFile);
const frontmatter = {
  title,
  date,
  lang,
  slug,
  translation: hasSibling ? postPath(otherLang(lang), slug) : undefined,
  tags,
  summary: text(properties.summary) || text(properties.description),
  cover,
  // A new import stays a draft until the note says otherwise.
  draft: properties.draft !== false,
};
const output = formatFrontmatter(frontmatter) + "\n" + mdx;

if (missing.length > 0) {
  fail(
    `Cannot find: ${missing.join(", ")}\n\n  Looked next to the note${vault ? `, in the vault (${vault})` : ""}${assetDirectories.length ? " and in --assets" : ""}.\n  Pass --assets <folder> or --vault <folder> if the files live elsewhere. Nothing was written.`,
  );
}

try {
  parsePost(output, { slug, lang });
  await compile(output, {
    remarkPlugins: [remarkFrontmatter, remarkGfm, remarkMath],
  });
} catch (error) {
  const line = error.line ?? error.place?.line ?? error.place?.start?.line;
  const context = line
    ? output
        .split("\n")
        .slice(Math.max(0, line - 3), line + 1)
        .map((each, index) => `    ${Math.max(1, line - 2) + index} | ${each}`)
        .join("\n")
    : "";
  fail(
    `The converted note is not valid MDX: ${error.message}\n${context}\n\n  Usually a stray < or { in the note, or HTML that is not closed. Fix the note and run the import again. Nothing was written.`,
  );
}

await fs.mkdir(path.dirname(postFile), { recursive: true });
await fs.writeFile(postFile, output);
if (copies.size > 0) await fs.mkdir(imageDirectory, { recursive: true });
for (const { name, data } of copies.values()) {
  await fs.writeFile(path.join(imageDirectory, name), data);
}
if (hasSibling) {
  const sibling = await fs.readFile(siblingFile, "utf8");
  await fs.writeFile(
    siblingFile,
    setFrontmatterField(sibling, "translation", postPath(lang, slug)),
  );
}

const relative = (file) => path.relative(project, file);
console.log(`\n✓ ${relative(postFile)}`);
for (const { name } of copies.values()) {
  console.log(`✓ ${relative(path.join(imageDirectory, name))}`);
}
if (hasSibling) {
  console.log(`✓ linked with ${relative(siblingFile)} as translations`);
}
for (const warning of warnings) console.log(`! ${warning}`);
console.log(
  [
    `\nPreview:  npm run dev  →  http://localhost:3000${postPath(lang, slug)}`,
    frontmatter.draft
      ? "Publish:  set `draft: false` in the post once it reads well."
      : "The post is not a draft; it goes live on the next push to master.",
    ...(hasSibling
      ? []
      : [`Translate: in Claude Code run  /translate-post ${slug} ${lang}`]),
  ].join("\n"),
);
