import { createServer, type IncomingMessage } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { demoMatches } from './demo.ts';
import type { Quota } from './quota.ts';
import { SearchError, webUrl, type ImageInput, type Match } from './vision.ts';

const PUBLIC = join(import.meta.dirname, '..', 'public');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};
const MAX_BODY = 8 * 1024 * 1024;

const HEADERS = {
  'content-security-policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' blob: data: https: http:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
};

type Options = {
  quota: Quota;
  /** Leave out to run in demo mode. */
  search?: (input: ImageInput) => Promise<Match[]>;
};

async function readInput(req: IncomingMessage): Promise<ImageInput> {
  // Requiring JSON also stops other websites from posting here through a visitor's browser.
  if (!req.headers['content-type']?.startsWith('application/json')) throw new SearchError('Send the image as JSON.', 415);

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= MAX_BODY) chunks.push(chunk);
  }
  if (size > MAX_BODY) throw new SearchError('That image is too large.', 413);

  let body: any;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new SearchError('The request could not be read.', 400);
  }
  const url = webUrl(body?.url);
  if (url) return { url: url.href };
  if (body?.url) throw new SearchError('Enter an image address that starts with https:// or http://.', 400);
  if (typeof body?.image === 'string' && /^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(body.image)) return { jpegBase64: body.image };
  throw new SearchError('Choose an image to search with.', 400);
}

export function createApp({ quota, search }: Options) {
  const demo = !search;

  return createServer(async (req, res) => {
    const json = (status: number, body: unknown) => {
      res.writeHead(status, { ...HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify(body));
    };

    try {
      const path = (req.url ?? '/').split('?')[0];

      if (path === '/api/status' && req.method === 'GET')
        return json(200, { demo, remaining: quota.remaining(), limit: quota.limit });

      if (path === '/api/search' && req.method === 'POST') {
        const input = await readInput(req);
        if (demo) return json(200, { demo, remaining: quota.remaining(), matches: demoMatches });
        // Counted before the call, because a failed search may still be billed.
        if (!quota.take())
          throw new SearchError(`Today's ${quota.limit} searches are used up. The count resets at midnight UTC.`, 429);
        const matches = await search(input);
        return json(200, { demo, remaining: quota.remaining(), matches });
      }

      // Plain names only, so no request can climb out of the public folder.
      const file = path === '/' ? '/index.html' : path;
      if ((req.method === 'GET' || req.method === 'HEAD') && /^(\/[a-z0-9-]+)+\.[a-z]+$/.test(file)) {
        const data = await readFile(join(PUBLIC, file)).catch(() => null);
        if (data) {
          res.writeHead(200, { ...HEADERS, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
          return res.end(data);
        }
      }
      json(404, { error: 'Not found.' });
    } catch (err) {
      if (err instanceof SearchError) return json(err.status, { error: err.message });
      console.error(err);
      json(500, { error: 'Something went wrong on the server. Try again.' });
    }
  });
}
