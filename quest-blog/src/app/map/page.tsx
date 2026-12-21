import GameApp from "@/components/GameApp";
import { getPostListings } from "@/lib/posts";

export const metadata = {
  title: "Explore",
  description: "Notes, projects, and a little about Ying Yao.",
};

export default async function MapPage() {
  return <GameApp listings={await getPostListings()} />;
}
