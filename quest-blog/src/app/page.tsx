import GameApp from "@/components/GameApp";
import { getHomeProps } from "@/lib/home";

export default async function HomePage() {
  return <GameApp {...await getHomeProps()} />;
}
