// Post languages, URLs and front matter fields, shared by the site and the
// command-line scripts (scripts/post-*.mjs). No imports: this file also ends up
// in the browser bundle, and Node runs it directly with type stripping.

export const SITE_URL = "https://shakewingo.github.io";

export const LANGS = ["en", "zh"] as const;
export type Lang = (typeof LANGS)[number];

/** Language used for x-default and for redirects from pre-bilingual URLs. */
export const DEFAULT_LANG: Lang = "en";

/** BCP 47 tags for the `lang` attribute and `hreflang`. */
export const LANG_TAGS: Record<Lang, string> = { en: "en", zh: "zh-Hans" };

export type PostFrontmatter = {
  title: string;
  date: string;
  lang: Lang;
  slug: string;
  /** Site path of the other-language version, e.g. `/zh/posts/my-post/`. */
  translation?: string;
  tags: string[];
  summary?: string;
  /** Site path of the cover image, e.g. `/images/posts/my-post/cover.png`. */
  cover?: string;
  draft: boolean;
};

export function isLang(value: unknown): value is Lang {
  return LANGS.includes(value as Lang);
}

export function otherLang(lang: Lang): Lang {
  return lang === "en" ? "zh" : "en";
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function postPath(lang: Lang, slug: string): string {
  return `/${lang}/posts/${slug}/`;
}

export function postListPath(lang: Lang): string {
  return `/${lang}/posts/`;
}

export function absoluteUrl(sitePath: string): string {
  return new URL(sitePath, SITE_URL).toString();
}
