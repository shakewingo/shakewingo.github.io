import type { Metadata } from "next";

import NightSide from "@/components/NightSide";

export const metadata: Metadata = {
  title: "The Night Side",
  description: "The side of the planet that faces away.",
  robots: { index: false, follow: false },
};

export default function NightSidePage() {
  return <NightSide />;
}
