const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(src.slice(src.indexOf('function slugifyBundle('), src.indexOf('function productBlockLabel(')) +
  src.slice(src.indexOf('function canonicalCollectionKeys('), src.indexOf('function readSharedCollection(')), context);

test('mixed shared-list IDs keep first occurrence, requested order and unknown lots', () => {
  const products = context.assignBundleKeys([
    {folderId:'new', stableFolderId:'old'}, {folderId:'second'},
  ]);
  const shared = ['drive-second','drive-new','drive-missing','drive-old'];
  assert.deepEqual([...context.canonicalCollectionKeys(shared, products)],
    ['drive-second','drive-old','drive-missing']);
});

test('a current folder alias cannot shadow a stable key or resolve to two lots', () => {
  const products = context.assignBundleKeys([
    {folderId:'current', stableFolderId:'first'}, {folderId:'other', stableFolderId:'current'},
    {folderId:'duplicate', stableFolderId:'a'}, {folderId:'duplicate', stableFolderId:'b'},
  ]);
  assert.deepEqual([...context.canonicalCollectionKeys(['drive-current','drive-duplicate'], products)],
    ['drive-current','drive-duplicate']);
});
