import path from "node:path";
import { fileURLToPath } from "node:url";

export const project = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
export const postsDirectory = path.join(project, "content", "posts");

/**
 * Split argv into positional arguments and `--flag [value]` options.
 * `valued` lists the flags that take a value; they may repeat.
 */
export function parseArgs(argv, valued) {
  const positional = [];
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const [name, inline] = arg.slice(2).split(/=(.*)/s);
    if (!valued.includes(name)) {
      options[name] = true;
      continue;
    }
    const value = inline ?? argv[(index += 1)];
    if (value === undefined) fail(`--${name} needs a value.`);
    (options[name] ??= []).push(value);
  }
  return { positional, options };
}

export function fail(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}
