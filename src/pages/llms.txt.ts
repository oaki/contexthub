import { agesShort, games } from '../data/games';
import { publishedPosts } from '../lib/posts';
import { absolute, SITE_NAME } from '../lib/seo';

export async function GET() {
  const posts = await publishedPosts();
  const body = `# ${SITE_NAME}

> Free maths, memory and pinball games for children that run in the browser. No account, no adverts, nothing to install.

## Games

${games.map((g) => `- [${g.name}](${g.url}): free, ages ${agesShort(g)}. ${g.practises}.`).join('\n')}

## Blog

- [All articles](${absolute('/blog/')})
${posts.map((p) => `- [${p.data.title}](${absolute(`/blog/${p.id}/`)}): ${p.data.description}`).join('\n')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
