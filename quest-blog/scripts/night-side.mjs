/**
 * Lock the private notes into the site.
 *
 *   npm run night-side [-- --from <dir>]
 *
 * Reads every .md file in my-blog/far-side/ (git-ignored), encrypts the ones
 * marked `public: false` into src/data/night-side.json, and imports the ones
 * marked `public: true` as ordinary posts. The passphrase is the first line of
 * my-blog/far-side/.passphrase.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

import { seal, unseal } from "../src/lib/night-side.ts";
import { fail, parseArgs, postsDirectory, project } from "./lib/cli.mjs";
import { groupNotes, readNote } from "./lib/night-side.mjs";
import { setFrontmatterField } from "./lib/frontmatter.mjs";

const MIN_PASSPHRASE = 16;
const output = path.join(project, "src", "data", "night-side.json");
const { options } = parseArgs(process.argv.slice(2), ["from"]);

function defaultDirectory() {
  // The vault is untracked, so only the main checkout has it, not worktrees.
  const list = execFileSync("git", ["worktree", "list", "--porcelain"], {
    cwd: project,
    encoding: "utf8",
  });
  const main = list.split("\n")[0].replace(/^worktree /, "");
  return path.join(main, "my-blog", "far-side");
}

const directory = path.resolve(options.from?.[0] ?? defaultDirectory());
if (!existsSync(directory)) fail(`No such folder: ${directory}`);

// This repo is public: refuse to work from a folder that git could pick up.
const git = (...args) =>
  spawnSync("git", ["-C", directory, ...args], { encoding: "utf8" });
if (
  git("rev-parse", "--is-inside-work-tree").stdout.trim() === "true" &&
  git("check-ignore", "-q", ".passphrase").status !== 0
) {
  fail(`${directory} is not git-ignored. Ignore it before keeping notes there.`);
}

const passphrase = (
  await fs.readFile(path.join(directory, ".passphrase"), "utf8").catch(() => "")
)
  .split("\n")[0]
  .trim();
if (passphrase.length < MIN_PASSPHRASE) {
  fail(
    `Put a passphrase of at least ${MIN_PASSPHRASE} characters in ${path.join(directory, ".passphrase")}. Anyone can download the locked file and guess offline.`,
  );
}

const files = (await fs.readdir(directory))
  .filter((name) => name.endsWith(".md") && !name.startsWith("."))
  .sort();
const notes = [];
for (const name of files) {
  const source = await fs.readFile(path.join(directory, name), "utf8");
  try {
    notes.push({ name, ...readNote(source, name) });
  } catch (error) {
    fail(error.message);
  }
}

let entries;
try {
  entries = groupNotes(notes.filter((note) => !note.isPublic));
} catch (error) {
  fail(error.message);
}

for (const note of notes.filter((each) => each.isPublic)) {
  const post = path.join(postsDirectory, note.slug, `${note.lang}.mdx`);
  if (existsSync(post)) {
    console.log(`Already public, left as is: ${path.relative(project, post)}`);
    continue;
  }
  const result = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      path.join(project, "scripts", "post-import.mjs"),
      path.join(directory, note.name),
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0) fail(`Could not publish ${note.name}.`);
  const imported = await fs.readFile(post, "utf8");
  await fs.writeFile(post, setFrontmatterField(imported, "draft", "false"));
}

const current = await fs
  .readFile(output, "utf8")
  .then((text) => unseal(passphrase, JSON.parse(text)))
  .catch(() => null);
if (JSON.stringify(current) === JSON.stringify(entries)) {
  console.log("The Night Side is up to date.");
} else {
  const sealed = await seal(passphrase, entries);
  await fs.writeFile(output, `${JSON.stringify(sealed, null, 2)}\n`);
  console.log(
    `Locked ${entries.length} ${entries.length === 1 ? "entry" : "entries"} into ${path.relative(project, output)}.`,
  );
}
for (const entry of entries) {
  console.log(`  ${entry.slug} (${Object.keys(entry.versions).join(", ")})`);
}
