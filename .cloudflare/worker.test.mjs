import {test} from 'node:test';
import assert from 'node:assert/strict';
import './build.mjs';
const {default: worker} = await import('./dist/worker.mjs');
const request = (path, options) => new Request(new URL(path, 'https://lucra-sales.example.workers.dev'), options);
const identity = email => ({access: {getIdentity: async () => ({email})}});
const staff = identity('Hasan@lucramarble.com');
const get = (path, ctx = staff, options) => worker.fetch(request(path, options), {}, ctx);

test('Access must verify the approved identity before any UI, asset or stock request', async t => {
  const network = t.mock.method(globalThis, 'fetch', async () => {throw Error('unexpected request')});
  for (const ctx of [{}, identity(null), identity('another@lucramarble.com'), identity('hasan@lucramarble.com.example'), {
    access: {getIdentity: async () => {throw Error('private error')}},
  }]) {
    for (const path of ['/', '/app.js', '/ui/sales-entry.js', '/data/inventory.json', '/ui/sales-workspace.js', '/public/lucra-logo.png']) {
      const result = await get(path + '?email=hasan@lucramarble.com', ctx, {
        headers: {'Cf-Access-Authenticated-User-Email': 'hasan@lucramarble.com', 'Cf-Access-Jwt-Assertion': 'unverified'}
      });
      assert.equal(result.status, 403);
      assert.match(result.headers.get('Cache-Control'), /no-store/);
      assert.equal(await result.text(), 'Sales access required.');
    }
  }
  assert.equal(network.mock.callCount(), 0);
});

test('verified staff receive a complete self-hosted application without a second login', async () => {
  const page = await get('/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  const html = await page.text();
  const app = await (await get('/app.js')).text();
  assert.doesNotMatch(html + app, /supabase|ui\/analytics|salesGate|hasan@/i);
  const session = await (await get('/ui/sales-entry.js')).text();
  assert.match(session, /cdn-cgi\/access\/logout/);
  assert.doesNotMatch(session, /workers\.dev/);
  assert.match(app, /if\(salesUnlocked\)return publicSiteBase;/);
  for (const [, path] of html.matchAll(/<script src="([^"]+)"/g)) {
    assert.doesNotMatch(path, /^https?:/);
    const result = await get('/' + path);
    assert.equal(result.status, 200);
    assert.match(result.headers.get('Content-Type'), /javascript/);
    assert.ok((await result.text()).length > 0);
  }
  assert.equal(await (await get('/', staff, {method: 'HEAD'})).text(), '');
  for (const path of ['/supabase-client.js', '/data/inventory.js', '/.cloudflare/worker.mjs', '/ui/analytics.js', '/api/sync', '/__proto__']) {
    assert.equal((await get(path)).status, 404);
  }
  assert.equal((await get('/data/inventory.json', staff, {method: 'POST'})).status, 405);
});

test('only fixed feeds are read without caller credentials or user-controlled redirects', async t => {
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    sent.push(new Request(url, opts));
    return Response.json({products: []});
  });
  for (const name of ['inventory', 'sync_history', 'sync_status']) {
    const path = '/data/' + name + '.json';
    const response = await get(path + '?code=private', staff, {headers: {Cookie: 'secret', Authorization: 'private'}});
    assert.deepEqual(await response.json(), {products: []});
    const req = sent.at(-1);
    assert.equal(req.url, 'https://inventory.lucramarble.com' + path);
    assert.deepEqual([...req.headers], []);
    assert.equal(req.redirect, 'error');
    assert.equal(req.method, 'GET');
  }
  assert.equal(sent.length, 3);
});

test('bad origin responses never serve a sign-in page or stale stock', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>error</html>'));
  assert.equal((await get('/data/inventory.json')).status, 502);
});
