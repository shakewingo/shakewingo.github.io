import GameApp from "@/components/GameApp";
import { getHomeProps } from "@/lib/home";

export const metadata = {
  title: "Explore",
  description: "Notes, projects, and a little about Ying Yao.",
};

export default async function MapPage() {
  return <GameApp {...await getHomeProps()} />;
}
