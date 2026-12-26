import test from 'node:test';
import assert from 'node:assert/strict';
import { normalise, searchVision, SearchError } from '../src/vision.ts';

const reply = (body: unknown, status = 200) =>
  (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

test('labels, orders and cleans page matches', () => {
  const out = normalise({
    pagesWithMatchingImages: [
      { url: 'https://www.b.com/x', pageTitle: 'Tom &amp; <b>Co</b>', partialMatchingImages: [{ url: 'https://b.com/crop.jpg' }] },
      { url: 'https://a.com/y', fullMatchingImages: [{ url: 'https://a.com/i.jpg' }], partialMatchingImages: [{ url: 'https://a.com/p.jpg' }] },
    ],
  });
  assert.deepEqual(out, [
    { pageUrl: 'https://a.com/y', title: 'a.com', site: 'a.com', kind: 'exact', imageUrl: 'https://a.com/i.jpg' },
    { pageUrl: 'https://www.b.com/x', title: 'Tom & Co', site: 'b.com', kind: 'partial', imageUrl: 'https://b.com/crop.jpg' },
  ]);
});

test('drops links that are not web addresses', () => {
  const out = normalise({ pagesWithMatchingImages: [
    { url: 'javascript:alert(1)' },
    { url: 'https://ok.com/', fullMatchingImages: [{ url: 'data:text/html,x' }] },
  ] });
  assert.equal(out.length, 1);
  assert.equal(out[0].imageUrl, null);
});

test('includes image files that have no page, without repeats', () => {
  const out = normalise({
    fullMatchingImages: [{ url: 'https://a.com/i.jpg' }, { url: 'https://cdn.c.com/i.jpg' }],
    pagesWithMatchingImages: [{ url: 'https://a.com/y', fullMatchingImages: [{ url: 'https://a.com/i.jpg' }] }],
  });
  assert.deepEqual(out.map(m => m.pageUrl), ['https://a.com/y', 'https://cdn.c.com/i.jpg']);
});

test('never passes on names or label guesses', async () => {
  const out = await searchVision({ url: 'https://x.com/i.jpg' }, 'k', reply({ responses: [{ webDetection: {
    webEntities: [{ description: 'Jane Example' }], bestGuessLabels: [{ label: 'Jane Example' }],
    visuallySimilarImages: [{ url: 'https://other.com/jane.jpg' }],
  } }] }));
  assert.deepEqual(out, []);
});

test('sends the key in a header and asks only for web detection', async () => {
  let seen: { url: string; init: RequestInit } | undefined;
  await searchVision({ jpegBase64: '/9j/AA' }, 'secret', (async (url: string, init: RequestInit) => {
    seen = { url, init };
    return new Response('{"responses":[{}]}');
  }) as typeof fetch);
  assert.ok(!seen!.url.includes('secret'));
  assert.equal(new Headers(seen!.init.headers).get('x-goog-api-key'), 'secret');
  assert.deepEqual(JSON.parse(seen!.init.body as string), { requests: [{
    image: { content: '/9j/AA' }, features: [{ type: 'WEB_DETECTION', maxResults: 100 }] }] });
});

test('an error inside a 200 is an error, not "no matches"', async () => {
  await assert.rejects(searchVision({ url: 'https://x.com/i.jpg' }, 'k',
    reply({ responses: [{ error: { code: 7, message: 'cannot access' } }] })), SearchError);
});

test('a rejected key is reported as a key problem', async () => {
  await assert.rejects(searchVision({ url: 'https://x.com/i.jpg' }, 'k',
    reply({ error: { message: 'API key not valid.', details: [{ reason: 'API_KEY_INVALID' }] } }, 400)), /key/i);
});
