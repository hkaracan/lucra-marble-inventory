// Build a single Worker module. Never publish a directory of unguarded static assets.
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Script} from 'node:vm';

const local = path => new URL(path, import.meta.url);
const read = path => readFileSync(local(path), 'utf8');
function replaceOnce(source, pattern, value) {
  const hits = [...source.matchAll(new RegExp(pattern.source, 'gm'))];
  if (hits.length !== 1) throw Error('Expected one matching entry in the catalogue for ' + pattern);
  return source.replace(hits[0][0], () => value);
}

// Specialize the catalogue at build time. Changes to the authentication or
// sharing code must pass these checks before they can be deployed.
let html = read('../index.html');
html = replaceOnce(html, /<dialog id="salesGate"[^>]*>[\s\S]*?<\/dialog>/, '');
html = html.replace(/^[ \t]*<script src="[^"]*(?:supabase|ui\/analytics)[^"]*"><\/script>\s*$/gm, '');
html = replaceOnce(html, /<title>.*<\/title>/, '<title>Sales dashboard | Lucra Marble</title>');
let app = read('../app.js');
app = replaceOnce(app, /^const supabaseClient=.*\nconst authorizedSalesEmail=.*\nconst salesAuthRedirectUrl=.*\n/, '');
app = replaceOnce(app, /^const salesGate=.*signOutSalesButton=.*;$/, "const signOutSalesButton = document.querySelector('#signOutSales');");
app = replaceOnce(app, /^let salesUnlocked=false;[\s\S]*?(?=^compareSelectedButton\.addEventListener)/, read('sales-session.js'));
app = replaceOnce(app, /^const isGithubPages = .*;$/, 'const isGithubPages = true;');
app = replaceOnce(app, /^function basePageUrl\(\).*$/, 'function basePageUrl(){return publicSiteBase}');
if (/supabase|salesGate|authorizedSalesEmail|ui\/analytics|signInWithOtp|hasan@/i.test(html + app)) {
  throw Error('Unexpected previous authentication or analytics dependency in sales build');
}
new Script(app);

const files = {};
function add(path, type, content) {
  files['/' + path] = [type, gzipSync(content, {level: 9}).toString('base64')];
}
add('index.html', 'text/html; charset=utf-8', html);
add('app.js', 'text/javascript; charset=utf-8', app);
const manifest = JSON.parse(read('../site.webmanifest'));
manifest.name = 'Lucra Marble Sales';
manifest.short_name = 'Lucra Sales';
add('site.webmanifest', 'application/manifest+json', JSON.stringify(manifest));

const paths = new Set([
  'ui/inventory-pdf.js', 'ui/qr-labels-core.js', 'ui/qr-label-assets.js',
  'ui/vendor/qrcode.js', 'ui/vendor/jspdf.umd.min.js',
  ...manifest.icons.map(icon => icon.src)
]);
for (const [, path] of html.matchAll(/(?:src|href)="([^"?#]+)(?:\?[^"]*)?"/g)) {
  if (/^https:/.test(path) || path === 'app.js' || path === 'site.webmanifest') continue;
  paths.add(path);
}
for (const path of paths) {
  if (!/^(?:styles\.css|ui\/(?:vendor\/)?[\w.-]+\.(?:css|js)|public\/[\w-]+\.png)$/.test(path)) {
    throw Error('Review asset before inclusion: ' + path);
  }
  const type = path.endsWith('.png') ? 'image/png' : path.endsWith('.css') ? 'text/css' : 'text/javascript';
  add(path, type, readFileSync(local('../' + path)));
}

// Permit only the existing catalogue image handlers, no arbitrary inline JS.
const imageHandlers = [...app.matchAll(/ on(?:load|error)="([^"]+)"/g)].map(([, code]) =>
  "'sha256-" + createHash('sha256').update(code).digest('base64') + "'");
const csp = [
  "default-src 'self'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
  "script-src 'self'", "script-src-attr 'unsafe-hashes' " + imageHandlers.join(' '),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com", "img-src 'self' data: blob: https:",
  "form-action 'self'", "connect-src 'self'",
].join('; ');
const source = read('worker.mjs') +
  '\nconst csp = ' + JSON.stringify(csp) + ';\nconst files = ' + JSON.stringify(files, null, 2) + ';\n';
mkdirSync(local('dist/'), {recursive: true});
writeFileSync(local('dist/worker.mjs'), source);
console.log('Packaged', Object.keys(files).length, 'sales assets into', Buffer.byteLength(source), 'bytes.');
