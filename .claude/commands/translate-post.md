---
description: Write the other-language version (zh ↔ en) of a blog post and link the two
argument-hint: <slug> [source-lang: en|zh]
---

Translate the blog post `$ARGUMENTS` into its other language.

Posts live in `quest-blog/content/posts/<slug>/en.mdx` and `zh.mdx`. The first
argument is the slug. The second, if given, is the language to translate
**from**. Without it: if only one of the two files exists, that one is the
source; if both exist, stop and ask which one to refresh, because the target
would be overwritten.

### Private notes

An argument of the form `night-side/<slug>` means a private note. Its versions are
the `.md` files in `my-blog/far-side/` of the main checkout whose front matter
has that `slug`. Write the translation next to the source, named after its
title. Keep `translation` empty and copy `public` from the source; there is no
`draft` field. Never write the text, title or slug anywhere outside that
folder, including the glossary, and do not run a translation service. When
done, run `npm run night-side` instead of `npm test`.

## Before writing

1. Read the source post in full.
2. Read `quest-blog/content/glossary.md`. Its terms are binding: use the listed
   translation every time, in the direction you are translating.
3. If the target file already exists, read it too. Keep wording the owner
   edited by hand unless the source changed underneath it.

## What to translate

Translate the prose, in the register the author writes in: a personal
technical blog, first person, plain and direct. Translate the meaning of each
sentence, not its word order. Fix nothing in the source and do not add,
drop, merge or reorder paragraphs, headings, list items or equations. If the
source has an error (a typo in a formula, a wrong claim), translate it as
written and report it at the end instead of correcting one side only.

- **English → Chinese:** Simplified Chinese. Chinese punctuation（，。：；？！（））.
  A space between Chinese text and Latin letters, digits or inline math
  (`学习率 $\alpha$ 太大`), none next to Chinese punctuation. Write each
  paragraph on **one line**: a line break inside a Chinese paragraph renders
  as a stray space.
- **Chinese → English:** natural English, not a gloss. Split a long Chinese
  sentence into two when English needs it.
- Names of people, products, papers, courses, libraries and datasets stay in
  their original form. Abbreviations (OLS, RAG, LoRA) are never translated.

## What must not change

Copy these from the source exactly, character for character:

- Display math (`$$ ... $$` blocks) and inline math (`$...$`). The one
  exception is natural language inside math: translate the words in
  `\text{...}`, and turn an ordinal such as `$ith$` into the target language's
  form (`第 $i$ 个`; back to English: `the $i$th`).
- Code blocks and inline code, including comments in code.
- `import` lines and component usage (`<Callout>`, `<LossSurface ... />`):
  same components, same order, same props. Translate only human-readable
  string props (`title="..."`, `caption="..."`, `alt="..."`) and the text
  between an opening and closing tag.
- Image paths, link URLs and heading levels. Translate image alt text and
  link text. Link to the same-language version of another post on this blog
  when it exists (`/zh/posts/<slug>/` from a Chinese post).

## Front matter

Keep the same fields in the same order as the source.

| Field | In the translation |
| --- | --- |
| `title`, `summary` | Translated |
| `lang` | The target language (`en` or `zh`) |
| `translation` | The site path of the **source**: `/<source-lang>/posts/<slug>/` |
| `date`, `slug`, `tags`, `cover` | Identical to the source |
| `draft` | `true`, unless the owner asked to publish it now. A published source with a draft translation is fine: the site shows the source with a "not translated yet" note |

Then set `translation` in the **source** file to `/<target-lang>/posts/<slug>/`,
changing only that line. Both files must point at each other.

## Glossary

For every technical term you had to choose a translation for that is not in
`quest-blog/content/glossary.md`, add a row under the fitting heading (or a new
heading). One row per term, English first. Do not rewrite existing rows; if one
looks wrong, say so in your report and let the owner decide.

## Check your work

Run from `quest-blog/`:

```sh
npm test
```

It fails if the two versions differ in display math, code blocks, components
or heading count, if the `translation` links are not mutual, or if either file
is not valid MDX. Fix the translation, not the test. Then read the translated
file once top to bottom as a reader of that language would.

## Report

Tell the owner: the file you wrote, whether it is a draft, the glossary rows
you added, anything in the source that looked like an error, and any sentence
where you were unsure of the meaning (quote it with your reading). Do not
commit or push unless asked.
