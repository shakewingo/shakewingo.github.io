import type { Lang } from "@/lib/post-format";

/** Interface text for the post pages and the post list. */
export const ui = {
  en: {
    name: "English",
    short: "EN",
    switchLabel: "Post language",
    listTitle: "Quest Log",
    listDescription: "Notes on AI, machine learning and building things.",
    backToList: "Back to Quest Log",
    readArticle: "Read article",
    minutes: (minutes: number) => `${minutes} min read`,
    draft: "Draft",
    empty: "No posts in English yet.",
    notTranslated: "Not available in English yet",
    fallbackNote:
      "This post hasn’t been translated into English yet. Below is the Chinese original.",
    untranslated: (count: number) =>
      count === 1
        ? "One more post is only in Chinese for now:"
        : `${count} more posts are only in Chinese for now:`,
  },
  zh: {
    name: "中文",
    short: "中文",
    switchLabel: "文章语言",
    listTitle: "Quest Log",
    listDescription: "关于 AI、机器学习和动手做东西的笔记。",
    backToList: "返回文章列表",
    readArticle: "阅读全文",
    minutes: (minutes: number) => `约 ${minutes} 分钟`,
    draft: "草稿",
    empty: "还没有中文文章。",
    notTranslated: "暂无中文版",
    fallbackNote: "这篇文章暂时还没有中文版，下面是英文原文。",
    untranslated: (count: number) => `另有 ${count} 篇文章暂时只有英文版：`,
  },
} satisfies Record<Lang, unknown>;

export function formatPostDate(date: string, lang: Lang, short = false) {
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-US", {
    month: short && lang === "en" ? "short" : "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
