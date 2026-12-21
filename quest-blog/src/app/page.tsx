import GameApp from '@/components/GameApp';
import { getPostListings } from '@/lib/posts';

export default async function HomePage() {
  return <GameApp listings={await getPostListings()} />;
}
