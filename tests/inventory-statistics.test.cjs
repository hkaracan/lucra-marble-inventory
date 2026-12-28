const assert = require('node:assert/strict');
const test = require('node:test');
const inventoryStatistics = require('../ui/inventory-statistics.js');

test('snapshot includes reserved stock and deduplicates slab photos across bundles', () => {
  const totals = inventoryStatistics([
    { sqm: 9.5, images: [{ fileId: 'one' }, { fileId: 'two' }], extraImages: [{ fileId: 'cover' }] },
    { reserved: true, sqm: 10.5, images: [{ fileId: 'two' }, { fileId: 'three' }] },
    { sqm: null, images: [{ fileId: '' }] },
  ]);

  assert.deepEqual(totals, { bundles: 3, available: 2, photos: 3, area: 20, missingArea: 1 });
});

test('filtered normalized lots exclude extra media and count each slab photo once', () => {
  const lots = [
    { sqm: 12.25, images: [{ fileId: 'one', type: 'slab' }, { fileId: 'detail', type: 'extra' }] },
    { sqm: null, images: [{ fileId: ' one ', type: 'slab' }, { fileId: 'two', type: 'slab' }] },
  ];
  assert.deepEqual(inventoryStatistics(lots), { bundles: 2, available: 2, photos: 2, area: 12.25, missingArea: 1 });
  assert.equal(inventoryStatistics(lots.slice(0, 1)).photos, 1);
});

test('snapshot distinguishes completely missing area from a measured zero', () => {
  assert.equal(inventoryStatistics([{ sqm: null }]).area, null);
  assert.equal(inventoryStatistics([{ sqm: 0 }]).area, 0);
});
