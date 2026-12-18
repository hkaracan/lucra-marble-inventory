const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../ui/container-core.js');
const vm = require('node:vm');
const fs = require('node:fs');

function display() {
  const window = { LucraContainerCore: core };
  vm.runInNewContext(fs.readFileSync(require.resolve('../ui/container-display.js'), 'utf8'), { window });
  return window.LucraContainerDisplay;
}

const records = core.indexLots(['A', 'I', 'Q'].map(folderId => ({
  folderId, code: folderId, name: 'Stone ' + folderId, pcs: 20,
  lines: [{ pcs: 20, widthCm: 175, heightCm: 310, sqm: 108.5 }],
})));

test('a new bundle respects the chosen container and stays there on reload', () => {
  const state = { containers: [core.standard(), core.standard()], lots: [{ id: 'drive-A', qty: 1 }] };
  core.rememberPlacements(state, core.planShipment(state, records).plans);
  state.lots[0].qty = 2;
  const shipment = core.planAfterBundleChange(state, records, {
    entering: ['drive-A:2'], preferred: { lotId: 'drive-A', first: 2, container: 1 },
  });
  assert.deepEqual(shipment.plans.map(plan => plan.units.map(u => u.number)), [[1], [2]]);
  core.rememberPlacements(state, shipment.plans);
  const restored = core.planSavedShipment(core.restoreDraft(JSON.stringify(state)), records);
  assert.deepEqual(restored.plans.map(plan => plan.units.map(u => u.number)), [[1], [2]]);
});

test('new equipment preserves type, limit and securing for both manual and overflow choices', () => {
  const config = { type: '40', limit: 3500, securing: 200 };
  const state = { containers: [config], lots: [{ id: 'drive-A', qty: 2 }] };
  const shipment = core.planShipment(state, records);
  assert.equal(shipment.waiting.length, 1);
  assert.match(display().fitDecision(shipment, records), /Add another 40 ft/);
  const next = core.nextContainerConfig(state);
  assert.notEqual(next, config);
  assert.deepEqual(next, config);
  state.containers.push(next, core.standard());
  assert.deepEqual(core.nextContainerConfig(state, 0), config);
  assert.deepEqual(core.planShipment(state, records).plans.map(p => p.units.length), [1, 1, 0]);
});

test('mixed equipment includes all floor areas in the aggregate', () => {
  const state = { containers: [{type:'40'}, core.standard()], lots: [{ id: 'drive-A', qty: 1 }] };
  const { plans } = core.planShipment(state, records);
  const usage = core.spaceUsage(plans);
  assert.equal(usage.bundleSpaces, 0);
  assert.ok(Math.abs(usage.fill - 3100 * 420 / ((5900 + 12032) * 2352)) < 1e-10);
});

test('partial straight rows start at the closed end, and quick-add notices omit the inspector', () => {
  const { plans: [plan] } = core.planShipment({ containers: [{ type: '40' }], lots: [{ id: 'drive-A', qty: 1 }] }, records);
  const [unit] = plan.layout.placed;
  assert.equal(unit.x, core.packing.clearanceMm);
  assert.equal(unit.y, core.packing.clearanceMm);
  const view = display();
  const main = view.floorDiagram(plan.spec, plan.layout, records);
  assert.match(main, /Inspect a bundle/);
  assert.match(main, /310 × 42 cm/);
  assert.doesNotMatch(view.floorDiagram(plan.spec, plan.layout, records, [], 'Notice'), /cb-inspect/);
});

test('lots without slab dimensions keep an add control with a packing warning', () => {
  const view = display();
  const add = view.quantityMarkup(0, 3, 'Lot A', false, true);
  assert.match(add, /data-cb-quantity="1"/);
  assert.match(add, /Slab dimensions needed for packing/);
  assert.match(view.quantityMarkup(1, 3, 'Lot A', false, true), /Size needed/);
});

test('three lots with identical original color hashes have different colors together', () => {
  const ids = [...records.keys()];
  const view = display();
  const shipment = core.planShipment({ containers: [core.standard()], lots: ids.map(id => ({ id, qty: 1 })) }, records);
  view.assignLotColors(shipment);
  assert.equal(new Set(ids.map(id => view.lotColor(id))).size, 3);
});
