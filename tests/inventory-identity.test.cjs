const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(src.match(/function bluettaBlock\(product\)\{[\s\S]*?\n\}/)[0], context);
vm.runInContext(src.slice(src.indexOf('function slugifyBundle('), src.indexOf('function productBlockLabel(')) +
  src.slice(src.indexOf('function canonicalCollectionKeys('), src.indexOf('function readSharedCollection(')), context);

test('Bluetta Iceberg labels use the block after the folder order and keep bundle details', () => {
  for (const [folderName,blockNumber,code] of [
    ['01 - 7446','7446','7446'], ['03 - M7626','M7626','M7626'],
    ['Z01 - 7446','7446','7446'], ['Z04 - K2015','K2015','K2015'],
    ['Z33 - M6984 (1-2. Bandıl)','M6984','M6984 (1-2. Bandıl)'],
    ['17 - 9018 3CM','9018','9018 3CM'], ['34 - 7197 LF','7197','7197 LF'],
    ['38 - 5062 (3-4-5. Bandıl)','5062','5062 (3-4-5. Bandıl)'],
    ['45 – m6984 (4-5. Bandıl)','M6984','M6984 (4-5. Bandıl)']
  ]) {
    const lot=Object.freeze({groupName:'BLUETTA ICEBERG',folderName,name:'01',folderId:'original'});
    const label=context.bluettaBlock(lot);
    assert.deepEqual({...label},{name:'Bluetta Iceberg',blockNumber,code});
    assert.equal(context.productKey({...lot,...label}),context.productKey(lot));
  }
  assert.equal(context.bluettaBlock({groupName:'Another stone',folderName:'01 - 7446'}),null);
  assert.equal(context.bluettaBlock({groupName:'Bluetta Iceberg',folderName:'K2015 - 7446'}),null);
  assert.equal(context.bluettaBlock({groupName:'Bluetta Iceberg',folderName:'01 - Details'}),null);
});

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
