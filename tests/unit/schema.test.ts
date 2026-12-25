import { expect, test } from 'vitest';
import { faq } from '../../src/data/faq';
import { games } from '../../src/data/games';
import { articleJsonLd, homeJsonLd } from '../../src/lib/schema';

const graph = (o: object) => (o as { '@graph': any[] })['@graph'];
const types = (nodes: any[], type: string) => nodes.filter((n) => n['@type'] === type);

test('the home page describes four free games', () => {
  const list = types(graph(homeJsonLd(games, faq)), 'ItemList')[0];
  const items = list.itemListElement.map((e: any) => e.item);
  expect(items.map((g: any) => g['@type'])).toEqual(Array(4).fill('VideoGame'));
  expect(items.map((g: any) => g.url)).toEqual(games.map((g) => g.url));
  expect(items.map((g: any) => g.typicalAgeRange)).toEqual(['4-8', '4-8', '4-8', '10-']);
  expect(items.every((g: any) => g.isAccessibleForFree && g.offers.price === '0' && g.offers.priceCurrency === 'GBP')).toBe(true);
});
test('the questions match the visible ones', () => {
  const page = types(graph(homeJsonLd(games, faq)), 'FAQPage')[0];
  expect(page.mainEntity).toHaveLength(faq.length);
  expect(page.mainEntity.map((q: any) => q.acceptedAnswer.text)).toEqual(faq.map((f) => f.a));
});
test('an article has dates, author and breadcrumbs', () => {
  const nodes = graph(articleJsonLd({ title: 'T', description: 'D', pubDate: new Date('2026-12-25'), id: 'x' }));
  const post = types(nodes, 'BlogPosting')[0];
  expect(post).toMatchObject({ headline: 'T', datePublished: '2026-12-25', dateModified: '2026-12-25', mainEntityOfPage: 'https://contexthub.uk/blog/x/' });
  expect(post.author.name).toBeTruthy();
  expect(types(nodes, 'BreadcrumbList')).toHaveLength(1);
});
