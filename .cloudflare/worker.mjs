// No Workers Static Assets binding. Only a direct, Access-authenticated
// invocation supplies ctx.access. The build adds the UI and CSP constants.
const staffEmail = 'hasan@lucramarble.com';
const feeds = new Set(['/data/inventory.json', '/data/sync_history.json', '/data/sync_status.json']);
const headers = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

async function permitted(ctx) {
  try {
    const identity = await ctx.access?.getIdentity();
    return typeof identity?.email === 'string' && identity.email.toLowerCase() === staffEmail;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env, ctx) {
    const head = request.method === 'HEAD';
    function reply(status, body, type = 'text/plain; charset=utf-8', extra = {}) {
      return new Response(head ? null : body, {
        status, headers: {...headers, 'Content-Type': type, ...extra},
      });
    }
    if (!await permitted(ctx)) return reply(403, 'Sales access required.');
    if (!head && request.method !== 'GET') {
      return reply(405, 'Read only.', undefined, {Allow: 'GET, HEAD'});
    }

    const {pathname} = new URL(request.url);
    if (feeds.has(pathname)) {
      // Never forward Access cookies, identity headers or caller query strings.
      try {
        const source = new URL(pathname, 'https://inventory.lucramarble.com');
        const result = await fetch(source, {method: request.method, redirect: 'error', cache: 'no-store'});
        if (result.status === 200 && /^application\/json\b/i.test(result.headers.get('Content-Type') || '')) {
          return reply(200, result.body, 'application/json');
        }
      } catch { /* Treat an unavailable publication as an error, never a local snapshot. */ }
      return reply(502, 'The published inventory is temporarily unavailable.');
    }

    const key = pathname === '/' ? '/index.html' : pathname;
    if (!Object.hasOwn(files, key)) return reply(404, 'Not found.');
    const [type, encoded] = files[key];
    const policy = type.startsWith('text/html') ? {'Content-Security-Policy': csp} : {};
    if (head) return reply(200, null, type, policy);
    const compressed = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const body = new Response(compressed).body.pipeThrough(new DecompressionStream('gzip'));
    return reply(200, body, type, policy);
  },
};
