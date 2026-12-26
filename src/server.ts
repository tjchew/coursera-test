import { join } from 'node:path';
import { createApp } from './app.ts';
import { Quota } from './quota.ts';
import { searchVision } from './vision.ts';

const key = process.env.GOOGLE_VISION_API_KEY?.trim();
const limit = Number(process.env.DAILY_SEARCH_LIMIT || 30);
if (!Number.isInteger(limit) || limit < 0) throw new Error('DAILY_SEARCH_LIMIT must be a whole number, 0 or more.');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

const quota = new Quota(join(import.meta.dirname, '..', 'data', 'usage.json'), limit);
createApp({ quota, search: key ? input => searchVision(input, key) : undefined }).listen(port, host, () => {
  console.log(`Image copy finder: http://${host}:${port} ${key ? `(${limit} searches a day)` : '(demo mode, no API key set)'}`);
});
