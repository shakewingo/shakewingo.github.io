import Link from "next/link";
import type { MouseEvent } from "react";

export type Side = "day" | "night";

const sides = [
  {
    side: "day",
    label: "Day side",
    href: "/",
    icon: "M3 3h3v3H3zM4 0h1v2H4zM4 7h1v2H4zM0 4h2v1H0zM7 4h2v1H7zM1 1h1v1H1zM7 1h1v1H7zM1 7h1v1H1zM7 7h1v1H7z",
  },
  {
    side: "night",
    label: "Night side",
    href: "/night-side/",
    icon: "M2 0h3v1h-3zM1 1h3v1h-3zM0 2h3v3h-3zM0 5h4v1h-4zM8 5h1v1h-1zM1 6h8v1h-8zM2 7h6v1h-6zM3 8h3v1h-3z",
  },
] as const;

/** Two halves of one control, in the same place on both sides of the planet. */
export default function SideSwitch({
  side: current,
  onTurn,
}: {
  side: Side;
  /** Turns the planet, then navigates. */
  onTurn: (side: Side, href: string) => void;
}) {
  return (
    <nav className="side-switch" aria-label="Side of the planet">
      {sides.map(({ side, label, href, icon }) => (
        <Link
          key={side}
          href={href}
          aria-current={side === current ? "page" : undefined}
          onClick={(event: MouseEvent) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            if (side !== current) onTurn(side, href);
          }}
        >
          <svg
            viewBox="0 0 9 9"
            fill="currentColor"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path d={icon} />
          </svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
