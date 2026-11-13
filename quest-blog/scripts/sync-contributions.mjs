// Refresh the open-source contributions snapshot from the GitHub profile
// repository, whose weekly workflow regenerates contributions.json.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const source =
  "https://raw.githubusercontent.com/shakewingo/shakewingo/main/contributions.json";
const target = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src/data/contributions.json",
);

const response = await fetch(source);
if (!response.ok) throw new Error(`${source}: HTTP ${response.status}`);
const data = await response.json();
if (!Array.isArray(data.items)) throw new Error(`${source}: missing items`);
await fs.writeFile(target, `${JSON.stringify(data, null, 2)}\n`);
console.log(`contributions: ${data.items.length} items, updated ${data.updated}`);
