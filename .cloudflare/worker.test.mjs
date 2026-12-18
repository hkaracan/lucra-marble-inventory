import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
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

test('the private host never proxies stock or receives stock query parameters', async t => {
  const network = t.mock.method(globalThis, 'fetch', async () => { throw Error('unexpected request'); });
  for (const name of ['inventory', 'sync_history', 'sync_status']) {
    assert.equal((await get('/data/' + name + '.json')).status, 404);
  }
  const policy = (await get('/')).headers.get('Content-Security-Policy');
  assert.match(policy, /connect-src 'self' https:\/\/inventory\.lucramarble\.com\/data\/(?:;|$)/);
  assert.equal(network.mock.callCount(), 0);
});

test('sales reads only the three public JSON feeds without credentials, referrers or redirects', async () => {
  const js = await (await get('/app.js')).text();
  const base = js.match(/const publicSiteBase = [^;]+;/)[0];
  const load = js.slice(js.indexOf('async function fetchPublishedSnapshot()'), js.indexOf('function fetchPublishedScriptSnapshot()'));
  const sent = [];
  const read = runInNewContext(base + load + 'fetchPublishedSnapshot', {fetch: async (url, options) => {
    sent.push({url, options});
    return Response.json({products: []});
  }});
  assert.deepEqual((await read()).data, {products: []});
  assert.deepEqual(sent.map(({url}) => url.split('?')[0]), ['inventory', 'sync_history', 'sync_status']
    .map(name => 'https://inventory.lucramarble.com/data/' + name + '.json'));
  for (const {url,options} of sent) {
    assert.match(url, /\?ts=\d+$/);
    assert.deepEqual({...options}, {cache:'no-store', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer'});
  }
  const unavailable = runInNewContext(base + load + 'fetchPublishedSnapshot', {fetch: async () => new Response('', {status:502})});
  await assert.rejects(unavailable(), /No published inventory/);
});
