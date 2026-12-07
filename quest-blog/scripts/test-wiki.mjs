import assert from "node:assert/strict";
import fs from "node:fs/promises";

// Structural validation of the snapshot produced by the llm-wiki repo
// (scripts/export_site.mjs). The publication decision itself is made there,
// from sources/registry.json; this test only guards the artifact's shape and
// makes sure no link to an unpublished source slipped into a note body.

const data = JSON.parse(
  await fs.readFile(new URL("../src/data/llm-wiki.json", import.meta.url), "utf8"),
);

assert.equal(data.schemaVersion, 1);
assert.match(data.commit, /^[a-f0-9]{40}$/);
assert.ok(!Number.isNaN(Date.parse(data.updatedAt)));
assert.deepEqual(data.knowledgeBases, [...new Set(data.knowledgeBases)].sort());
assert.ok(data.knowledgeBases.length > 0);
assert.ok(data.nodes.length > 0);

const published = new Map(
  data.publishedSources.map((s) => [`${s.provider}:${s.pageId ?? s.knowledgeBase}`, s]),
);
assert.equal(published.size, data.publishedSources.length, "duplicate published source");
assert.ok(published.size > 0);

function assertPublicSourceLinks(body, noteId) {
  for (const [raw] of body.matchAll(/https?:\/\/[^\s)>\]]+/g)) {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    const notion = ["notion.so", "notion.site", "notion.com"].some(
      (domain) => host === domain || host.endsWith(`.${domain}`),
    );
    if (notion) {
      const pageId = url.pathname.replace(/\/$/, "").split("/").pop()
        ?.match(/(?:^|-)([a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i)?.[1]
        .replaceAll("-", "").toLowerCase();
      assert.ok(pageId && published.has(`notion:${pageId}`),
        `Unapproved Notion link in ${noteId}: ${raw}`);
    }
    if (host === "yuque.com" || host.endsWith(".yuque.com")) {
      const books = [...published.values()].filter((s) => s.provider === "yuque")
        .map((s) => s.knowledgeBase);
      assert.ok(books.some((book) => url.pathname.startsWith(`/${book}/`)),
        `Unapproved Yuque link in ${noteId}: ${raw}`);
    }
  }
}

const ids = new Set();
for (const node of data.nodes) {
  assert.match(node.id, /^[a-z0-9-]+$/);
  assert.ok(!ids.has(node.id), `Duplicate note ${node.id}`);
  ids.add(node.id);
}
for (const node of data.nodes) {
  assert.ok(node.title.trim());
  assert.ok(node.body.trim());
  assert.ok(node.knowledgeBases.length > 0);
  assert.ok(node.knowledgeBases.every((book) => data.knowledgeBases.includes(book)));
  assertPublicSourceLinks(node.body, node.id);
  assert.ok(!/\]\([^)]*\.md(?:#|\))/.test(node.body));
  assert.ok(node.summary.trim());
  assert.ok(Number.isFinite(node.x) && node.x >= 0 && node.x <= 1200);
  assert.ok(Number.isFinite(node.y) && node.y >= 0 && node.y <= 800);
  for (const prohibited of ["path", "sources", "credentials"])
    assert.ok(!(prohibited in node));
  assert.ok(!node.body.includes("BEGIN GENERATED OBSIDIAN LINKS"));
  for (const link of node.body.matchAll(/\/garden\/#([a-z0-9-]+)/g))
    assert.ok(ids.has(link[1]), `Unknown linked note ${link[1]}`);
}
const edgeKeys = new Set();
for (const e of data.edges) {
  assert.ok(ids.has(e.source) && ids.has(e.target));
  const key = JSON.stringify(e);
  assert.ok(!edgeKeys.has(key));
  edgeKeys.add(key);
}
const md = await fs.readFile(
  new URL("../src/components/GameApp.tsx", import.meta.url),
  "utf8",
);
for (const removed of [
  "MAKE YOURSELF",
  "WANDER A LITTLE",
  "THE WORKSHOP",
  "Field notes",
  "Explore the journal",
  "KNOWLEDGE GARDEN",
])
  assert.ok(!md.includes(removed));
assert.ok(md.includes("LLM-Wiki"));
console.log(
  `Wiki snapshot passed: ${data.nodes.length} non-empty notes, ${data.edges.length} valid relationships, ` +
  `working internal references, approved source scope, no private registry fields.`,
);
