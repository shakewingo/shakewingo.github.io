import Link from "next/link";

import SiteFrame from "@/components/SiteFrame";

export default function NotFound() {
  return (
    <SiteFrame>
      <main className="section shell lost" id="main">
        <h1>
          A little off the map<i>.</i>
        </h1>
        <p className="second">
          There’s no page at this address. The planet has everything else.
        </p>
        <Link href="/" className="button">
          Back to the planet
        </Link>
      </main>
    </SiteFrame>
  );
}
