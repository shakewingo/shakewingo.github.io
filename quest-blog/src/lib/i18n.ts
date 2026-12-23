import type { Lang } from "@/lib/post-format";

/** The interface is in English; only the articles come in two languages. */
export const langLabels: Record<Lang, string> = { en: "EN", zh: "中文" };
export const langNames: Record<Lang, string> = { en: "English", zh: "Chinese" };

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export const formatMinutes = (minutes: number) => `${minutes} min read`;
