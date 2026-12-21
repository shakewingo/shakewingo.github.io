import type { ReactNode } from "react";

const tones: Record<string, string> = {
  note: "note",
  info: "note",
  abstract: "note",
  summary: "note",
  tldr: "note",
  todo: "note",
  quote: "note",
  cite: "note",
  example: "note",
  tip: "tip",
  hint: "tip",
  important: "tip",
  success: "tip",
  check: "tip",
  done: "tip",
  question: "tip",
  help: "tip",
  faq: "tip",
  warning: "warning",
  caution: "warning",
  attention: "warning",
  danger: "danger",
  error: "danger",
  failure: "danger",
  fail: "danger",
  missing: "danger",
  bug: "danger",
};

/** An Obsidian-style callout. `post:import` writes these from `> [!type]`. */
export default function Callout({
  type = "note",
  title,
  children,
}: {
  type?: string;
  title?: string;
  children?: ReactNode;
}) {
  const kind = type.toLowerCase();
  return (
    <aside className={`callout callout-${tones[kind] ?? "note"}`}>
      <p className="callout-title">{title || kind}</p>
      {children}
    </aside>
  );
}
