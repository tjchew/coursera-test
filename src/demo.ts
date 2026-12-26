import type { Match } from './vision.ts';

const page = (site: string, path: string, title: string, kind: Match['kind'], image: string): Match => ({
  pageUrl: `https://${site}/${path}`, title, site, kind, imageUrl: `/demo/${image}.svg`,
});

/** Invented results for trying the page without an API key. */
export const demoMatches: Match[] = [
  page('homes.example.com', 'listing/2041', 'Corner house with garden, three bedrooms', 'exact', 'full'),
  page('homes.example.com', 'agents/featured', 'Featured homes this month', 'exact', 'full'),
  page('rentals.example.net', 'ad/88120', 'Whole house for rent, move in now', 'exact', 'full'),
  page('blog.example.org', 'garden-ideas', 'Ten small garden ideas', 'partial', 'crop'),
  page('pins.example.com', 'board/exteriors', 'House exteriors board', 'partial', 'crop'),
];
