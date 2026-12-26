import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { Quota } from '../src/quota.ts';
import { createApp } from '../src/app.ts';
import { SearchError } from '../src/vision.ts';
// @ts-ignore plain browser module
import { toCsv, groupBySite } from '../public/results.js';

const file = () => join(mkdtempSync(join(tmpdir(), 'quota-')), 'usage.json');

async function withApp(opts: Parameters<typeof createApp>[0], run: (base: string) => Promise<void>) {
  const server = createApp(opts).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  try { await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`); }
  finally { server.closeAllConnections(); server.close(); }
}
const post = (base: string, body: string, type = 'application/json') =>
  fetch(base + '/api/search', { method: 'POST', headers: { 'content-type': type }, body });

test('cap survives a restart and resets the next day', () => {
  const f = file(), day1 = new Date('2026-01-01T10:00Z'), day2 = new Date('2026-01-02T00:01Z');
  assert.equal(new Quota(f, 1).take(day1), true);
  const restarted = new Quota(f, 1);
  assert.equal(restarted.take(day1), false);
  assert.equal(restarted.remaining(day2), 1);
  assert.equal(restarted.take(day2), true);
});

test('search returns matches, then stops at the cap', async () => {
  let calls = 0;
  await withApp({ quota: new Quota(file(), 1), search: async () => { calls++; return []; } }, async base => {
    const ok = await post(base, '{"url":"https://x.com/a.jpg"}');
    assert.deepEqual(await ok.json(), { demo: false, remaining: 0, matches: [] });
    assert.equal((await post(base, '{"url":"https://x.com/a.jpg"}')).status, 429);
    assert.equal(calls, 1);
  });
});

test('bad input is refused without spending a search', async () => {
  const quota = new Quota(file(), 5);
  await withApp({ quota, search: async () => [] }, async base => {
    for (const body of ['{', 'null', '{}', '{"url":"file:///etc/passwd"}', '{"url":"gs://b/o"}', '{"image":"aGVsbG8="}'])
      assert.equal((await post(base, body)).status, 400, body);
    assert.equal((await post(base, '{"url":"https://x.com/a.jpg"}', 'text/plain')).status, 415);
    assert.equal((await post(base, JSON.stringify({ image: '/9j/' + 'A'.repeat(9e6) }))).status, 413);
    assert.equal(quota.remaining(), 5);
  });
});

test('provider failures reach the user; unexpected ones stay generic', async () => {
  for (const [err, status, text] of [
    [new SearchError('Google could not open that image.', 502), 502, /could not open/],
    [new Error('secret detail'), 500, /^((?!secret).)*$/],
  ] as const) await withApp({ quota: new Quota(file(), 5), search: async () => { throw err; } }, async base => {
    const res = await post(base, '{"url":"https://x.com/a.jpg"}');
    assert.equal(res.status, status);
    assert.match(((await res.json()) as { error: string }).error, text);
  });
});

test('demo mode returns samples marked as demo', async () => {
  await withApp({ quota: new Quota(file(), 5) }, async base => {
    const out = await (await post(base, '{"image":"/9j/AAAA"}')).json() as { demo: boolean; matches: unknown[] };
    assert.equal(out.demo, true);
    assert.ok(out.matches.length > 0);
  });
});

test('serves the page but nothing outside public', async () => {
  await withApp({ quota: new Quota(file(), 5) }, async base => {
    const page = await fetch(base + '/');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy')!, /script-src 'self'/);
    for (const p of ['/..%2fpackage.json', '/%2e%2e/package.json', '/.env', '/%'])
      assert.equal((await fetch(base + p)).status, 404, p);
  });
});

test('csv quotes values and neutralises formulas', () => {
  const csv = toCsv([{ site: 'a.com', kind: 'exact', title: '=HYPERLINK("x")', pageUrl: 'https://a.com', imageUrl: null }]);
  assert.equal(csv.split('\r\n')[1], '"a.com","Exact","\'=HYPERLINK(""x"")","https://a.com",""');
});

test('groups by site in order of appearance', () => {
  const g = groupBySite([{ site: 'a' }, { site: 'b' }, { site: 'a' }]);
  assert.deepEqual(g.map((x: { site: string; matches: unknown[] }) => [x.site, x.matches.length]), [['a', 2], ['b', 1]]);
});
