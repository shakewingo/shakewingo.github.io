import { getPostListings } from "@/lib/posts";
import { wiki } from "@/lib/wiki";

/** Everything the home page needs, without sending the wiki to the browser. */
export async function getHomeProps() {
  return {
    listings: await getPostListings(),
    wikiSize: { notes: wiki.nodes.length, relationships: wiki.edges.length },
  };
}
