/**
 * Turn the body of an Obsidian note into MDX the blog can compile.
 *
 * Text-level on purpose: an Obsidian note is not valid MDX (wiki links,
 * embeds, callouts, bare braces), so it cannot be parsed as MDX first. Code
 * and math are set aside before any rewriting and restored untouched.
 */

const IMAGE_EXTENSIONS = new Set([
  "png", "jpg", "jpeg", "gif", "webp", "svg", "avif", "bmp",
]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);

const OPEN = "\uE000";
const CLOSE = "\uE001";
const QUOTE_PREFIX = /^[ \t]*(?:>[ \t]?)+/;
const FENCE = /^([ \t]*(?:>[ \t]?)*)(`{3,}|~{3,})/;

function extension(name) {
  return (/\.([A-Za-z0-9]+)$/.exec(name)?.[1] ?? "").toLowerCase();
}

function isRemote(url) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(url);
}

/** A JSX attribute value: a plain string where that is safe. */
function attribute(value) {
  return /["\\{}<>\n]/.test(value)
    ? `{${JSON.stringify(value)}}`
    : `"${value}"`;
}

/** Walk lines, reporting which ones sit inside a fenced code block. */
function withFenceState(lines, visit) {
  let fence = null;
  lines.forEach((line, index) => {
    const match = FENCE.exec(line);
    if (fence) {
      visit(line, index, true);
      if (
        match &&
        match[2][0] === fence[0] &&
        match[2].length >= fence.length &&
        line.slice(match[0].length).trim() === ""
      ) {
        fence = null;
      }
      return;
    }
    if (match) {
      fence = match[2];
      visit(line, index, true);
      return;
    }
    visit(line, index, false);
  });
}

/**
 * @param {string} body Note body without front matter.
 * @param {{
 *   image: (target: string) => string | null,
 *   link: (target: string) => string | null,
 * }} resolve `image` returns the site path for an embedded file, `link` the
 *   site path for a wiki link target; either returns null when unknown.
 * @returns {{ mdx: string, warnings: string[], missing: string[] }}
 */
export function convertObsidian(body, resolve) {
  const warnings = [];
  const missing = [];
  const stash = [];
  const keep = (text) => `${OPEN}${stash.push(text) - 1}${CLOSE}`;

  const wikiLabel = (inner) => {
    const [target, alias] = inner.split("|").map((part) => part.trim());
    return alias || target.replace(/^.*\//, "").replace(/#\^?/g, " › ");
  };

  // 1. Callouts: `> [!tip] Title` plus the quoted lines under it.
  function callouts(lines) {
    const out = [];
    const inFence = [];
    withFenceState(lines, (_line, index, fenced) => (inFence[index] = fenced));
    for (let index = 0; index < lines.length; index += 1) {
      const start =
        !inFence[index] &&
        /^>[ \t]?\[!([A-Za-z-]+)\][+-]?[ \t]*(.*)$/.exec(lines[index]);
      if (!start) {
        out.push(lines[index]);
        continue;
      }
      const inner = [];
      while (index + 1 < lines.length && lines[index + 1].startsWith(">")) {
        index += 1;
        inner.push(lines[index].replace(/^>[ \t]?/, ""));
      }
      const title = start[2]
        .replace(/\[\[([^\]\n]+?)\]\]/g, (_match, link) => wikiLabel(link))
        .trim();
      const tag =
        `<Callout type="${start[1].toLowerCase()}"` +
        (title ? ` title=${attribute(title)}` : "");
      if (inner.join("").trim() === "") {
        out.push("", keep(`${tag} />`), "");
      } else {
        out.push("", keep(`${tag}>`), "", ...callouts(inner), "", keep("</Callout>"), "");
      }
    }
    return out;
  }
  let lines = callouts(body.replace(/\r\n?/g, "\n").split("\n"));

  // 2. Fenced code blocks are kept verbatim.
  const kept = [];
  let block = null;
  withFenceState(lines, (line, _index, fenced) => {
    if (fenced) {
      (block ??= []).push(line);
      return;
    }
    if (block) kept.push(keep(block.join("\n")));
    block = null;
    kept.push(line);
  });
  if (block) kept.push(keep(block.join("\n")));
  let text = kept.join("\n");

  // 3. Obsidian and HTML comments never reach the blog.
  text = text.replace(/%%[\s\S]*?%%/g, "").replace(/<!--[\s\S]*?-->/g, "");

  // 4. Display math. remark-math reads `$$x$$` on one line as inline math, so
  //    every block is rewritten with `$$` on lines of their own.
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_match, inner, offset, whole) => {
    const lineStart = whole.lastIndexOf("\n", offset - 1) + 1;
    const before = whole.slice(lineStart, offset);
    const quote = QUOTE_PREFIX.exec(before)?.[0] ?? "";
    const marker = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/.exec(before.slice(quote.length))?.[0] ?? "";
    const indent = /^[ \t]*/.exec(before.slice(quote.length))?.[0] ?? "";
    const prefix = quote + (marker ? " ".repeat(marker.length) : indent);
    const startsLine = before.slice(quote.length).trim() === "";

    const mathLines = inner
      .split("\n")
      .map((line) => (quote ? line.replace(QUOTE_PREFIX, "") : line).trim());
    while (mathLines.length && mathLines[0] === "") mathLines.shift();
    while (mathLines.length && mathLines.at(-1) === "") mathLines.pop();

    const lineEnd = whole.indexOf("\n", offset + _match.length);
    const after = whole.slice(
      offset + _match.length,
      lineEnd === -1 ? whole.length : lineEnd,
    );
    const blank = `\n${prefix.trimEnd()}\n${prefix}`;
    return (
      (startsLine ? "" : blank) +
      keep(["$$", ...mathLines, "$$"].join(`\n${prefix}`)) +
      (after.trim() === "" ? "" : blank)
    );
  });

  // 5. Inline code, then inline math, are kept verbatim.
  text = text.replace(/(`+)(?:[^`\n]|[^`\n][^\n]*?[^`\n])\1(?!`)/g, keep);
  text = text.replace(
    /(?<![\\$])\$(?![\s$])(?:\\.|[^$\\\n]|\n(?![ \t]*\n))+?(?<![\s\\])\$(?!\d)/g,
    keep,
  );

  // 6. Embeds: `![[file.png]]`, `![[file.png|alt|300]]`, `![[clip.mp4]]`.
  const media = (target, alt, width) => {
    const kind = extension(target);
    if (!IMAGE_EXTENSIONS.has(kind) && !VIDEO_EXTENSIONS.has(kind)) return null;
    const src = resolve.image(target);
    if (!src) {
      missing.push(target);
      return keep(`**[missing file: ${target}]**`);
    }
    if (VIDEO_EXTENSIONS.has(kind)) {
      return keep(`<video controls playsInline src=${attribute(src)} />`);
    }
    if (width) {
      return keep(
        `<img src=${attribute(src)} alt=${attribute(alt)} width=${attribute(width)} />`,
      );
    }
    return keep(`![${alt.replace(/[[\]]/g, "")}](${src})`);
  };

  text = text.replace(/!\[\[([^\]\n]+?)\]\]/g, (match, inner) => {
    const [target, ...options] = inner.split("|").map((part) => part.trim());
    const size = options.find((option) => /^\d+(?:x\d+)?$/.test(option));
    const alt = options.find((option) => option !== size) ?? "";
    const embedded = media(target, alt, size?.split("x")[0]);
    if (embedded) return embedded;
    warnings.push(
      `Note embed ${match} is not supported; left as text. Paste the content in, or link to it.`,
    );
    return wikiLabel(inner);
  });

  // 7. Markdown images that point at local files.
  text = text.replace(
    /!\[([^\]\n]*)\]\(\s*(<[^>\n]+>|[^)\s]+)(?:\s+"[^"\n]*")?\s*\)/g,
    (match, alt, rawUrl) => {
      const url = rawUrl.replace(/^<|>$/g, "");
      if (isRemote(url)) return match;
      let target = url;
      try {
        target = decodeURIComponent(url);
      } catch {
        // Not percent-encoded; use it as written.
      }
      return media(target, alt, undefined) ?? match;
    },
  );

  // 8. Wiki links become links where the target is on the site, else text.
  text = text.replace(/\[\[([^\]\n]+?)\]\]/g, (_match, inner) => {
    const label = wikiLabel(inner);
    const target = inner.split("|")[0].split("#")[0].trim();
    if (!target) return label; // [[#Heading]] in the same note
    const href = resolve.link(target);
    if (href) return `[${label}](${href})`;
    warnings.push(`Wiki link [[${inner}]] has no page on the blog; kept as plain text.`);
    return label;
  });

  // 9. Remaining Obsidian syntax, and characters MDX would read as JSX.
  text = text
    .replace(/==(?=\S)([^=\n]+?)(?<=\S)==/g, "<mark>$1</mark>")
    .replace(/[ \t]+\^[A-Za-z0-9-]+[ \t]*$/gm, "")
    .replace(/<((?:https?|mailto):[^>\s]+)>/g, "[$1]($1)")
    .replace(/<(br|hr)\s*>/gi, "<$1 />")
    .replace(/<img\b([^>]*?)\s*(?<!\/)>/gi, "<img$1 />")
    .replace(/(?<!\\)([{}])/g, "\\$1")
    .replace(/(?<!\\)<(?![A-Za-z/])/g, "\\<");

  text = text.replace(/\n{3,}/g, "\n\n").trim();

  // Restore everything that was set aside (callouts can hold other pieces).
  const restore = new RegExp(`${OPEN}(\\d+)${CLOSE}`, "g");
  while (restore.test(text)) {
    text = text.replace(restore, (_match, index) => stash[Number(index)]);
  }
  return { mdx: `${text}\n`, warnings, missing };
}
