const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../ui/container-core.js');
const selection = require('../ui/container-selection.js');

function record(folderId, extra = {}) {
  return {
    folderId, pcs:20,
    lines:[{ pcs:20, sqm:100, widthCm:175, heightCm:250 }],
    ...extra,
  };
}

test('previews additional bundles without changing the original draft or dropping an adjustment', () => {
  const id = 'drive-river';
  const lots = core.indexLots([record('river'),record('new')]);
  const state = core.restoreDraft();
  state.containers.push({ type:'40',limit:23000,securing:150 });
  state.destination = 'Izmir';
  state.lots = [{ id,qty:1,adjustments:[{ slot:1,source:1,slabs:6 }] }];
  state.placements = [{ lotId:id,number:1,source:1,container:0 }];
  const original = structuredClone(state);
  assert.equal(selection.remaining(state,id,lots.get(id)),1);

  const result = selection.preview(state,lots,new Map([[id,1],['drive-new',1]]));
  assert.deepEqual(state,original);
  assert.deepEqual(result.state.containers,original.containers);
  assert.equal(result.state.destination,original.destination);
  assert.deepEqual(result.state.lots[0].adjustments,original.lots[0].adjustments);
  assert.equal(result.shipment.selected.get(id)[0].slabs,6);
  assert.equal(result.totals.bundles,2);
  assert.equal(result.totals.slabs,20);
  assert.equal(result.packed,2);
});

test('caps new quantities at remaining stock and distinguishes missing data from packed bundles', () => {
  const lots = core.indexLots([
    record('known'),record('reserved',{ reserved:true }),
    record('missing',{ pcs:10,lines:[] }),record('unlisted',{ pcs:null,lines:[] }),
  ]);
  const result = selection.preview(core.restoreDraft(),lots,new Map([
    ['drive-known',99],['drive-reserved',1],['drive-missing',1],['drive-unlisted',1],
  ]));
  assert.equal(result.totals.bundles,3);
  assert.equal(result.totals.slabs,30);
  assert.equal(result.packed,2);
  assert.equal(result.totals.missingArea,1);
  assert.equal(result.totals.missingWeight,1);
  assert.equal(result.shipment.unplaced[0].reason,'Slab length unavailable');
  assert.deepEqual(result.state.lots.map(lot=>lot.id),['drive-known','drive-missing']);
});

test('treats equipment-only and destination-only drafts as existing plans', () => {
  const state = core.restoreDraft();
  assert.equal(selection.hasDraft(state),false);
  state.containers[0].securing = 0;
  assert.equal(selection.hasDraft(state),true);
  state.containers[0].securing = null;
  state.destination = 'Izmir';
  assert.equal(selection.hasDraft(state),true);
});
