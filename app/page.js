import HomeClient from "@/components/HomeClient";
import { getNewsList } from "@/lib/server/news";
import { getVideos } from "@/lib/server/video";
import { sortNewest } from "@/lib/site";

// The top stories and videos are read on the server (from the cache, not the
// database on every visit) and sent with the page, so the first photo starts
// loading immediately instead of after the JavaScript has run. Rebuilt at most
// once a minute; the lists keep refreshing in the browser as before.
export const revalidate = 60;

export default async function Page() {
  const [news, videos] = await Promise.all([
    getNewsList({ status: "Approved", sort: "latest", limit: 50 }).catch(() => null),
    getVideos().catch(() => null),
  ]);

  const initialNews = Array.isArray(news) ? sortNewest(news) : undefined;
  const initialVideos = Array.isArray(videos)
    ? [...videos]
        .sort((a, b) => new Date(b.published || b.createdAt) - new Date(a.published || a.createdAt))
        .slice(0, 20)
    : undefined;

  return <HomeClient initialNews={initialNews} initialVideos={initialVideos} />;
}
