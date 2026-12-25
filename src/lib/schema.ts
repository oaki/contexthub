import type { Game } from '../data/games';
import { absolute, AUTHOR, EMAIL, isoDay, SITE_NAME } from './seo';

const ORGANIZATION = absolute('/#organization');
const WEBSITE = absolute('/#website');

const organization = {
  '@type': 'Organization', '@id': ORGANIZATION, name: SITE_NAME, url: absolute('/'), logo: absolute('/favicon.svg'), email: EMAIL,
};

const breadcrumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(path) })),
});

export function homeJsonLd(games: Game[], faq: { q: string; a: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      { '@type': 'WebSite', '@id': WEBSITE, name: SITE_NAME, url: absolute('/'), inLanguage: 'en-GB', publisher: { '@id': ORGANIZATION } },
      {
        '@type': 'ItemList',
        itemListElement: games.map((g, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'VideoGame', name: g.name, url: g.url, description: g.about, typicalAgeRange: g.ageRange,
            gamePlatform: 'Web browser', inLanguage: 'en-GB', isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
          },
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  };
}

export function articleJsonLd(post: { title: string; description: string; pubDate: Date; updatedDate?: Date; id: string }): object {
  const url = absolute(`/blog/${post.id}/`);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'BlogPosting', headline: post.title, description: post.description, inLanguage: 'en-GB',
        datePublished: isoDay(post.pubDate), dateModified: isoDay(post.updatedDate ?? post.pubDate),
        author: { '@type': 'Person', name: AUTHOR, url: 'https://bincik.sk/' }, publisher: { '@id': ORGANIZATION },
        image: absolute('/og-image.png'), url, mainEntityOfPage: url,
      },
      breadcrumbs([[SITE_NAME, '/'], ['Blog', '/blog/'], [post.title, `/blog/${post.id}/`]]),
    ],
  };
}
