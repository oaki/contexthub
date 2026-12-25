import rss from '@astrojs/rss';
import { publishedPosts } from '../lib/posts';
import { SITE } from '../lib/seo';

export async function GET() {
  return rss({
    title: 'ContextHub blog',
    description: "Children's games, counting and memory, and how we build them.",
    site: SITE,
    items: (await publishedPosts()).map((p) => ({ title: p.data.title, description: p.data.description, pubDate: p.data.pubDate, link: `/blog/${p.id}/` })),
    customData: '<language>en-gb</language>',
  });
}
