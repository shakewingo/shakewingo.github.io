import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";

import { seal, unseal } from "../src/lib/night-side.ts";
import { project } from "./lib/cli.mjs";
import { groupNotes, readNote } from "./lib/night-side.mjs";

const note = (fields, body = "正文 secret-word") =>
  `---\ntitle: Title\ndate: 2026-01-02\nlang: zh\nslug: a-note\nsummary: Short\n${fields}\n---\n\n${body}\n`;

// Reading notes
const zh = readNote(note(""), "zh.md");
assert.equal(zh.isPublic, false, "Notes are private unless they say otherwise");
assert.equal(zh.version.markdown, "正文 secret-word");
assert.equal(readNote(note("public: true"), "zh.md").isPublic, true);
assert.throws(() => readNote(note("public: maybe"), "n.md"), /n\.md: `public`/);
assert.throws(() => readNote(note("", "![[a.png]]"), "n.md"), /images/);
assert.throws(() => readNote("no front matter", "n.md"), /^Error: n\.md/);
assert.equal(
  readNote(note("", "a %%hidden%% [[Note|shown]] [[Plain]]"), "n.md").version
    .markdown,
  "a  shown Plain",
);

// Pairing languages
const en = { ...zh, lang: "en" };
const older = {
  ...zh,
  slug: "z-older",
  version: { ...zh.version, date: "2025-01-01" },
};
const entries = groupNotes([zh, en, older]);
assert.deepEqual(
  entries.map((entry) => entry.slug),
  ["z-older", "a-note"],
);
assert.deepEqual(Object.keys(entries[1].versions), ["zh", "en"]);
assert.throws(() => groupNotes([zh, zh]), /share slug/);

// Locking
const sealed = await seal("correct horse battery", entries);
assert.deepEqual(await unseal(" correct horse battery\n", sealed), entries);
assert.equal(await unseal("wrong horse battery", sealed), null);
assert.ok(!JSON.stringify(sealed).includes("secret-word"));
const again = await seal("correct horse battery", entries);
assert.notEqual(again.data, sealed.data, "Every lock uses a fresh salt and IV");
const tampered = { ...sealed, data: `AAAA${sealed.data.slice(4)}` };
assert.equal(await unseal("correct horse battery", tampered), null);
assert.equal(
  (await seal("x", [])).data.length,
  (await seal("x", entries)).data.length,
  "Size must not reveal how much is written",
);

// The checked-in file carries ciphertext and nothing else.
const shipped = JSON.parse(
  await fs.readFile(path.join(project, "src/data/night-side.json"), "utf8"),
);
assert.deepEqual(Object.keys(shipped).sort(), [
  "data",
  "iterations",
  "iv",
  "salt",
  "version",
]);
assert.ok(shipped.iterations >= 600_000);
assert.match(shipped.data, /^[A-Za-z0-9+/]+=*$/);

console.log("Night Side checks passed: notes, language pairs, encryption.");
