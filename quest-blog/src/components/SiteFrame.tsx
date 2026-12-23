import Link from "next/link";
import type { ReactNode } from "react";

export const outbound = { target: "_blank", rel: "noopener noreferrer" };

/** Header, footer and colors shared by every page except LLM-Wiki. */
export default function SiteFrame({
  side = "day",
  children,
}: {
  side?: "day" | "night";
  children: ReactNode;
}) {
  return (
    <div className="site" data-side={side} id="top">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-top">
        <div className="shell">
          <Link href="/" className="site-mark">
            <span aria-hidden="true">yy</span>
            Ying Yao
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/#quests">Quest Log</Link>
            <Link href="/#about">About</Link>
            <Link href="/#inventory">Inventory</Link>
            <a href="https://github.com/shakewingo" {...outbound}>
              GitHub
            </a>
          </nav>
        </div>
      </header>
      {children}
      <footer className="site-foot">
        <div className="shell">
          <h2>
            Have fun<i>!</i>
          </h2>
          <div className="site-channels">
            <a
              className="text-link"
              href="https://github.com/shakewingo"
              {...outbound}
            >
              GitHub
            </a>
            <a
              className="text-link"
              href="https://www.youtube.com/@shakewingo3216"
              {...outbound}
            >
              YouTube
            </a>
            <a
              className="text-link"
              href="https://space.bilibili.com/3493135200029088"
              {...outbound}
            >
              Bilibili
            </a>
          </div>
          <p className="meta">© {new Date().getFullYear()} Ying Yao</p>
        </div>
      </footer>
    </div>
  );
}
