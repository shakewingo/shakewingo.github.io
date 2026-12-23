# Ying Yao · A personal planet

A personal blog with a pixel planet, a real writing journal, a career timeline, and a two-project workshop. Built with Next.js, React, MDX, and KaTeX; statically exported for the existing GitHub Pages workflow.

## Run locally

Requires Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The home page and `/map/` both open the blog directly.

## Check and export

```sh
npm run lint
npm test
npm run build
```

`npm test` checks MDX metadata exclusion, reading-time estimates, English/Chinese summary truncation, every post's front matter and translation links, and the Obsidian import and platform export. Node 22 may print an experimental type-stripping warning. The production build also checks TypeScript and exports the site to `out/`.

```sh
python3 -m http.server 3000 --directory out
```

The repository's existing `.github/workflows/deploy.yml` publishes `quest-blog/out` when changes are pushed to `master`. Local edits and builds do not publish anything by themselves.

## Write a post

Posts are bilingual. Each one is a folder, `content/posts/<slug>/`, holding `en.mdx`, `zh.mdx` or both, and is served at `/en/posts/<slug>/` and `/zh/posts/<slug>/`. A language without a version of its own shows the other one with a short note. The full workflow, from an Obsidian draft to the blog, WeChat, Zhihu and X, is in [docs/WRITING.md](docs/WRITING.md) (Chinese).

```sh
npm run post:import -- "/path/to/vault/note.md"   # Obsidian note -> content/posts/<slug>/<lang>.mdx
npm run post:export -- <slug> <en|zh>             # -> exports/<slug>/<lang>/{wechat,zhihu,x}.md (git-ignored)
```

- `templates/post.mdx` is the post template; `templates/obsidian-post.md` is the same front matter for Obsidian's templates folder.
- Front matter is YAML: `title`, `date`, `lang`, `slug`, `translation`, `tags`, `summary`, `cover`, `draft`. A draft renders under `npm run dev` only.
- `/translate-post <slug>` in Claude Code (`../.claude/commands/translate-post.md`) writes the other-language version and keeps terms consistent with `content/glossary.md`.
- Images go in `public/images/posts/<slug>/`, shared by both languages. `<Callout>` is available in every post; other components are imported in the MDX.
- `/quests/<slug>/`, the address posts had before the blog was bilingual, forwards to the new one (`src/app/quests/[slug]/page.tsx`).

Posts are sorted newest first. If `summary` is omitted, the first two prose paragraphs supply the card summary. Reading time is generated from prose at 220 English words or 400 CJK characters per minute (minimum one minute); front matter, code blocks, and math notation are excluded. It is a prose reading estimate, not a promise about time needed to study the equations.

## The Night Side

`/night-side/` holds private writing. The notes stay in the git-ignored `my-blog/far-side/`; `npm run night-side` encrypts them (PBKDF2-SHA-256, AES-256-GCM) into `src/data/night-side.json`, the only file that is committed, and the browser decrypts it after the reader enters the passphrase. A note marked `public: true` becomes an ordinary post instead. See [docs/WRITING.md](docs/WRITING.md) (Chinese).

## Content and design

- `src/components/GameApp.tsx`: landing page, real career history, and projects.
- `src/components/SiteFrame.tsx`: header, footer and the day / night colors.
- `src/lib/pixel-art.ts`: pixel covers; a post without its own gets one seeded by its slug.
- `src/app/globals.css`: the pixel-planet visual system: six text sizes (16px minimum), colors, responsive styles.
- `src/lib/reading.ts`: MDX AST-based summary and reading-time extraction.
- `src/components/PostLayout.tsx`: the reading page, including the language switch and scrollable formulas.
- `src/lib/posts.ts`, `src/lib/post-format.ts`: post loading, languages and URLs.
- `src/app/icon.svg`: a code-native pixel planet favicon.

Rally's description was checked against its [public repository](https://github.com/shakewingo/Rally). The video loads from YouTube only after the visitor chooses play; the independent YouTube link is also available. Video focus returns to the play button after closing. Escape closes the inline player while focus is in the parent page (keys inside YouTube's iframe are controlled by YouTube).

The personal section is based on `source/resume_en.pdf`. The full PDF and its contact information are not copied to the public website. The research link points to the [author's arXiv preprint](https://arxiv.org/abs/2604.03768).

## LLM-Wiki

The `/garden/` page connects notes from the owner’s LLM wiki. It supports search, knowledge-base/type filters, Graph/List views, zoom, panning, connection focus, and linked note reading. Relations retain their direction and type. Example: `/garden/#paged-attention`.

Route A is implemented with a build-time snapshot: **91 notes and 266 relationships** from commit `a12ab41`. Visibility is decided upstream, in the wiki repo. A note is published only when every source it cites is tracked in `sources/registry.json` with scope `core` or `reference`; records with an explicit `publish: false`, or scope `excluded`, `unreviewed`, `project-evidence` or `container`, never reach the site. Notes combining published sources are included, edges survive only when both notes qualify. This site keeps no source list of its own, so its contents cannot drift from the wiki’s rule.

The wiki's own daily job (`scripts/sync_site.sh` there) commits a new snapshot here when the wiki changes, and that push deploys the site. Edits in a local vault appear once they are pushed to the wiki's `main`.

To update the checked-in snapshot from a local checkout of the wiki:

```sh
cd /path/to/llm-wiki && node scripts/export_site.mjs
npm run sync:wiki -- --repo /absolute/path/to/llm-wiki
npm test
npm run build
```

The export runs in the wiki repo (`scripts/export_site.mjs`) and writes `generated/site/llm-wiki.json`; `sync:wiki` copies that file into `src/data/`. The registry itself is not shipped to the browser — the snapshot carries only structural metadata about which sources are published. Links to published notes work within the site; references to unpublished notes remain plain text within the note’s prose. Yuque/Notion URLs pointing at an unpublished source stop the export. Frontmatter, generated Obsidian blocks, workspace settings, sync reports, and Git history are omitted.

Builds use the checked-in snapshot without credentials or network access to the wiki. GitHub/Yuque/Notion visibility settings are not changed. Source links use their provider’s visibility settings; the registry’s `public` flag (provider-level sharing) is not treated as the owner’s publication authorization — scope and the explicit `publish` veto are.

See [implementation and publication notes](docs/knowledge-graph-plan.md).
