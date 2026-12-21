import Link from "next/link";

import RedirectNow from "@/components/RedirectNow";

/**
 * A redirect for a static host: GitHub Pages cannot send HTTP redirects, so
 * the page forwards with a script (keeping the #fragment), falls back to a
 * meta refresh, and always shows a plain link.
 */
export default function RedirectPage({ to }: { to: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-center">
      <meta httpEquiv="refresh" content={`1; url=${to}`} />
      <RedirectNow to={to} />
      <p className="font-mono text-sm text-[#a2a9b5]">
        This page has moved to{" "}
        <Link href={to} className="text-[#c1e591] underline">
          {to}
        </Link>
      </p>
    </main>
  );
}
