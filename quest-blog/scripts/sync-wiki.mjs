/**
 * Install the public LLM-Wiki snapshot into the site.
 *
 * All filtering happens in the llm-wiki repo (scripts/export_site.mjs, driven
 * by sources/registry.json). This script only copies the artifact, so the site
 * can never drift from the wiki's own publication rule.
 *
 * Usage: npm run sync:wiki -- --repo /path/to/local/llm-wiki
 *        npm run sync:wiki            (clones shakewingo/llm-wiki)
 */
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOT = "generated/site/llm-wiki.json";
const repoArg = process.argv.indexOf("--repo");
let temporary;
const repo = repoArg >= 0
  ? path.resolve(process.argv[repoArg + 1])
  : (temporary = await fs.mkdtemp(path.join(os.tmpdir(), "llm-wiki-")));

try {
  if (temporary) {
    execFileSync("git", ["clone", "--depth", "1",
      "https://github.com/shakewingo/llm-wiki.git", repo], { stdio: "inherit" });
  }
  const data = JSON.parse(await fs.readFile(path.join(repo, SNAPSHOT), "utf8"));
  if (data.schemaVersion !== 1) throw new Error("Unsupported snapshot schema");
  const output = path.join(project, "src/data/llm-wiki.json");
  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.writeFile(`${output}.tmp`, `${JSON.stringify(data, null, 2)}\n`);
  await fs.rename(`${output}.tmp`, output);
  console.log(
    `LLM-Wiki: ${data.nodes.length} notes, ${data.edges.length} relationships, ` +
    `commit ${String(data.commit).slice(0, 7)}. Saved ${output}`,
  );
} finally {
  if (temporary) await fs.rm(temporary, { recursive: true, force: true });
}
