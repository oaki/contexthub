import { getCollection } from 'astro:content';
import { games, type Game } from '../data/games';

/** Published articles, newest first. Drafts are never built. */
export async function publishedPosts() {
  const posts = await getCollection('blog', (post) => !post.data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}

export const gameOf = (id?: Game['id']): Game | undefined => games.find((g) => g.id === id);
export const colourOf = (id?: Game['id']): string => gameOf(id)?.colour ?? 'ink';
