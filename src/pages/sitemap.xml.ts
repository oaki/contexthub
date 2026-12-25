// Our own file, so that the address that the search engines know stays the same.
import { pages } from '../data/pages';
import { publishedPosts } from '../lib/posts';
import { absolute, isoDay } from '../lib/seo';

export async function GET() {
  const posts = await publishedPosts();
  const newest = posts.map((p) => isoDay(p.data.updatedDate ?? p.data.pubDate)).sort().at(-1);
  const urls = [
    ...pages.map((p) => ({ ...p, lastmod: p.path === '/blog/' && newest && newest > p.lastmod ? newest : p.lastmod })),
    ...posts.map((p) => ({ path: `/blog/${p.id}/`, lastmod: isoDay(p.data.updatedDate ?? p.data.pubDate) })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${absolute(u.path)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
