const assert = require('node:assert/strict');
const test = require('node:test');
const { bundlePlan, arrange, equipment, restoreDraft, indexLots, quantity, setQuantity, planShipment, planSavedShipment, planAfterBundleChange, rememberPlacements, findBundleMove, moveBundles, optimizeShipment, nextContainerConfig, applyFitAlternative, spaceUsage } = require('../ui/container-core.js');

test('keeps slab totals and includes packaging under the packed limit', () => {
  const plan = bundlePlan({ pcs: 32, lines: [{ pcs: 32, sqm: 176.84 }] });
  assert.deepEqual(plan.map(unit => unit.slabs), [11, 11, 10]);
  assert.equal(plan.reduce((sum, unit) => sum + unit.slabs, 0), 32);
  assert.ok(plan.every(unit => unit.slabs >= 10 && unit.slabs <= 12 && unit.kg <= 3800));
  assert.ok(Math.abs(plan.reduce((sum, unit) => sum + unit.kg, 0) - (176.84 * 56 + 3 * 80)) < .001);
});

test('balances smaller bundles and preserves unknown weights', () => {
  const plan = bundlePlan({ pcs: 28 });
  assert.deepEqual(plan.map(unit => unit.slabs), [10, 9, 9]);
  assert.ok(plan.every(unit => unit.kg === null));
  assert.deepEqual(bundlePlan({ pcs: 2 }), []);
});

test('balances the K6235 inventory measurements within the packed weight cap', () => {
  const lines = [[1, 5.74], [10, 62.45], [4, 24.98], [6, 37.21], [10, 62.01], [1, 6.2]]
    .map(([pcs, sqm]) => ({ pcs, sqm }));
  const plan = bundlePlan({ pcs: 32, lines });
  assert.deepEqual(plan.map(unit => unit.slabs), [8, 8, 8, 8]);
  assert.ok(plan.every(unit => unit.kg <= 3800));
  assert.ok(Math.abs(plan.reduce((sum, unit) => sum + unit.sqm, 0) - 198.59) < 1e-6);
});

test('includes reserved bundles only after confirmation and preserves the choice in a saved plan', () => {
  const id = 'drive-reserved';
  const lots = indexLots([{ folderId: 'reserved', reserved: true, pcs: 20,
    lines: [{ pcs: 20, heightCm: 300, sqm: 100 }] }]);
  const lot = lots.get(id);
  const state = restoreDraft();
  assert.equal(setQuantity(state, id, lot, 1), false);
  assert.equal(setQuantity(state, id, lot, 1, true), true);
  const restored = restoreDraft(JSON.stringify(state));
  assert.equal(setQuantity(restored, id, lot, 2), true);
  assert.equal(planShipment(restored, lots).plans[0].units.length, 2);
  assert.equal(restored.lots[0].includeReserved, true);
  assert.equal(setQuantity(restored, id, lot, 0), true);
  assert.equal(setQuantity(restored, id, lot, 1), false);

  state.lots = [{ id, qty: 1 }];
  assert.equal(planShipment(state, lots).unplaced[0].reason, 'Reserved lot needs confirmation');
  assert.equal(setQuantity(state, id, lot, 1, true), true);
  assert.equal(planShipment(state, lots).plans[0].units.length, 1);
});

test('uses the longest slab in the lot and sizes each bundle from its slab count', () => {
  const plan = bundlePlan({ pcs: 23, lines: [
    { pcs: 11, sqm: 61.6, widthCm: 185, heightCm: 303 },
    { pcs: 12, sqm: 66, widthCm: 325.5, heightCm: 170 },
  ] });
  assert.equal(plan.length, 2);
  assert.ok(plan.every(unit => unit.length === 3255 && unit.width === 220 + 20 * unit.slabs));
  assert.deepEqual(plan.map(unit => unit.width).sort(), [440, 460]);
});

test('fits floor footprints without overlaps or a height constraint', () => {
  const unit = { length: 3000, width: 540 };
  const plan = arrange([unit, { ...unit, height: 2600 }, { ...unit, length: 0 },
    { ...unit, width: 2341 }, { ...unit, length: 6000 }], equipment['20']);
  assert.equal(plan.placed.length, 2);
  assert.deepEqual(plan.unplaced.map(item => item.reason).sort(),
    ['Exceeds door width', 'No floor position found', 'Slab length unavailable']);
  const [a, b] = plan.placed;
  assert.ok(a.y + a.width + 50 <= b.y || a.x + a.length + 50 <= b.x);
  for (const item of plan.placed) {
    assert.ok(item.x >= 50 && item.x + item.length <= equipment['20'].length - 50);
    assert.ok(item.y >= 50 && item.y + item.width <= equipment['20'].width - 50);
  }
  assert.equal(plan.fill, 2 * 3000 * 540 / (5900 * 2352));
});

test('loads a partial lot and keeps an overflow bundle pending until a second container is chosen', () => {
  const id = 'drive-lot';
  const lots = indexLots([{ folderId: 'lot', pcs: 50, lines: [{ pcs: 50, widthCm: 148, heightCm: 358, sqm: 265.05 }] }]);
  const lot = lots.get(id);
  const state = restoreDraft();
  assert.equal(setQuantity(state, id, lot, 1), true);
  let draft = planShipment(state, lots);
  assert.deepEqual(draft.plans.map(plan => [plan.config.type, plan.units.length]), [['20', 1]]);
  assert.ok(Math.abs(draft.plans[0].area - 53.01) < 1e-6);
  assert.ok(Math.abs(draft.plans[0].kg - (53.01 * 56 + 80)) < 1e-6);
  assert.equal(setQuantity(state, id, lot, 99), true);
  assert.equal(quantity(state, id, lot), 5);
  draft = planShipment(state, lots);
  assert.deepEqual(draft.plans.map(plan => [plan.config.type, plan.units.length]), [['20', 4]]);
  assert.deepEqual(draft.waiting[0].issues,
    [{ kind: 'width', requiredMm: 2400, capacityMm: 2352 }, { kind: 'long', maxMm: 3500 }]);
  assert.equal(draft.waiting[0].alternative.slabs, 7);
  assert.equal(draft.waiting[0].canAddContainer, true);
  assert.equal(state.containers.length, 1);
  assert.equal(planAfterBundleChange(state, lots, { entering: [id + ':5'] }).plans.length, 1);
  state.containers.push(nextContainerConfig(state));
  const twoContainers = planShipment(state, lots);
  assert.deepEqual(twoContainers.plans.map(plan => plan.units.length), [4, 1]);
  assert.deepEqual(spaceUsage(twoContainers.used), { fill: 5 / 16, bundleSpaces: 16 });
  setQuantity(state, id, lot, 4);
  assert.equal(planShipment(state, lots).used.length, 1);
  setQuantity(state, id, lot, 0);
  assert.equal(state.lots.length, 0);
});

test('opens a new 20 ft container at the eight-bundle limit and removes it when emptied', () => {
  const lots = indexLots(Array.from({ length: 9 }, (_, i) => ({
    folderId: 'short-' + i, pcs: 10, lines: [{ pcs: 10, widthCm: 100, heightCm: 200, sqm: 20 }],
  })));
  const state = restoreDraft();
  const ids = [...lots.keys()];
  for (const id of ids.slice(0, 8)) setQuantity(state, id, lots.get(id), 1);
  const ninth = ids.at(-1);
  setQuantity(state, ninth, lots.get(ninth), 1);
  assert.deepEqual(planShipment(state, lots).waiting[0].issues, [{ kind: 'bundle-count', limit: 8 }]);
  const result = planAfterBundleChange(state, lots, { entering: [ninth + ':1'] });
  assert.deepEqual(result.plans.map(plan => plan.units.length), [8, 1]);
  rememberPlacements(state, result.plans);
  const restored = restoreDraft(JSON.stringify(state));
  assert.equal(restored.placements.find(entry => entry.lotId === ninth).container, 1);
  setQuantity(restored, ninth, lots.get(ninth), 0);
  assert.equal(planAfterBundleChange(restored, lots, { removing: true }).plans.length, 1);
});

test('opens an additional container before eight when no smaller bundle fits the existing plan', () => {
  const id = 'drive-long';
  const lots = indexLots([{ folderId: 'long', pcs: 60, lines: [{ pcs: 60, heightCm: 355, sqm: 300 }] }]);
  const state = restoreDraft();
  setQuantity(state, id, lots.get(id), 4);
  rememberPlacements(state, planShipment(state, lots).plans);
  setQuantity(state, id, lots.get(id), 5);
  assert.equal(planShipment(state, lots).waiting[0].alternative, null);
  const result = planAfterBundleChange(state, lots, { entering: [id + ':5'] });
  assert.deepEqual(result.plans.map(plan => plan.units.length), [4, 1]);
  assert.equal(result.plans[1].units[0].number, 5);

  const unknown = 'drive-unknown';
  const withoutSizes = indexLots([{ folderId: 'unknown', pcs: 10 }]);
  const missing = restoreDraft();
  setQuantity(missing, unknown, withoutSizes.get(unknown), 1);
  const pending = planAfterBundleChange(missing, withoutSizes, { entering: [unknown + ':1'] });
  assert.equal(pending.plans.length, 1);
  assert.equal(pending.unplaced[0].reason, 'Slab length unavailable');
});

test('keeps later bundles in place until the customer accepts a move', () => {
  const lots = indexLots([1800, 1200, 1300].map((kg, i) => ({
    folderId: 'move-' + i, pcs: 10, lines: [{ pcs: 10, heightCm: 200, sqm: (kg - 80) / 56 }],
  })));
  const state = restoreDraft(JSON.stringify({ containers: [{ type: '20', limit: 3000 }, { type: '20', limit: 3000 }], lots: [] }));
  for (const [id, lot] of lots) setQuantity(state, id, lot, 1);
  const before = planShipment(state, lots);
  assert.equal(findBundleMove(before.plans), null);
  rememberPlacements(state, before.plans);
  setQuantity(state, 'drive-move-0', lots.get('drive-move-0'), 0);
  const after = planAfterBundleChange(state, lots, { removing: true });
  assert.deepEqual(after.plans.map(plan => plan.units.map(unit => unit.lotId)), [['drive-move-1'], ['drive-move-2']]);
  const move = findBundleMove(after.plans);
  assert.deepEqual([move.from, move.to, move.units[0].lotId], [1, 0, 'drive-move-2']);
  const consolidated = moveBundles(state, lots, after, move);
  assert.deepEqual(consolidated.plans.map(plan => plan.units.length), [2]);
});

test('cleans up a legacy empty container and renumbers saved placements', () => {
  const lots = indexLots([{ folderId: 'last', pcs: 10, lines: [{ pcs: 10, heightCm: 600, sqm: 50 }] }]);
  const state = restoreDraft(JSON.stringify({ containers: [{ type: '20' }, { type: '40' }], lots: [{ id: 'drive-last', qty: 1 }] }));
  const shipment = planSavedShipment(state, lots);
  assert.deepEqual(shipment.plans.map(plan => [plan.config.type, plan.units.length]), [['40', 1]]);
  assert.equal(state.placements[0].container, 0);
});

test('optimizes across the existing containers to place a previously waiting bundle', () => {
  const lots = indexLots([1000, 1200, 600, 3500].map((kg, i) => ({
    folderId: 'optimize-' + i, pcs: 10, lines: [{ pcs: 10, heightCm: 200, sqm: (kg - 80) / 56 }],
  })));
  const state = restoreDraft(JSON.stringify({ containers: [{ type: '20', limit: 4000 }, { type: '20', limit: 3000 }], lots: [] }));
  for (const [id, lot] of lots) setQuantity(state, id, lot, 1);
  state.placements = [0, 0, 1].map((container, i) => ({ lotId: 'drive-optimize-' + i, number: 1, source: 1, container }));
  const before = planShipment(state, lots);
  assert.equal(before.waiting.length, 1);
  const result = optimizeShipment(state, lots, before);
  assert.equal(result.changed, true);
  assert.deepEqual(result.shipment.plans.map(plan => plan.units.length), [1, 3]);
  assert.equal(result.shipment.waiting.length, 0);
});

test('keeps the ninth bundle pending when it is too long for a fresh container', () => {
  const lots = indexLots(Array.from({ length: 9 }, (_, i) => ({
    folderId: 'length-' + i, pcs: 10, lines: [{ pcs: 10, heightCm: i === 8 ? 600 : 200, sqm: 20 }],
  })));
  const state = restoreDraft();
  for (const [id, lot] of lots) setQuantity(state, id, lot, 1);
  const result = planAfterBundleChange(state, lots, { entering: ['drive-length-8:1'] });
  assert.equal(state.containers.length, 1);
  assert.equal(result.plans[0].units.length, 8);
  assert.equal(result.waiting[0].canAddContainer, false);
  assert.ok(result.waiting[0].nextIssues.some(issue => issue.kind === 'floor'));
});

test('estimates a four-and-three zipper pattern for a 64-slab lot at 325 cm', () => {
  const id = 'drive-k6434';
  const lots = indexLots([{
    folderId: 'k6434', code: 'K6434', pcs: 64, lines: [{ pcs: 64, widthCm: 186, heightCm: 325, sqm: 386.89 }],
  }]);
  const lot = lots.get(id);
  assert.deepEqual(lot.units.map(unit => unit.slabs), [10, 9, 9, 9, 9, 9, 9]);
  const state = restoreDraft();
  setQuantity(state, id, lot, 7);
  const shipment = planShipment(state, lots);
  assert.equal(shipment.plans.length, 1);
  const [plan] = shipment.plans;
  assert.deepEqual(spaceUsage([plan]), { fill: 7 / 8, bundleSpaces: 8 });
  assert.ok(Math.abs(plan.kg - 22225.84) < 1e-6);
  assert.deepEqual(plan.layout.zipper, { overlap: 700, frameSpan: 1080 });
  assert.deepEqual(plan.layout.placed.map(unit => unit.x), [50, 50, 50, 50, 2600, 2600, 2600]);
  state.containers[0].limit = 17000;
  const limited = planShipment(state, lots);
  assert.equal(limited.plans.length, 1);
  assert.ok(limited.waiting.length);
});

test('a centered 108 cm package cannot shrink to squeeze in eight 350 cm bundles', () => {
  const spec = equipment['20'];
  const load = length => Array.from({ length: 8 }, () => ({ length, slabDepth: 200, width: 420 }));
  // At 350 cm there is just 10 mm between the short end of the frame
  // and the opposing slab. Check the full widths in that region.
  const eight = load(3500);
  const six = arrange(eight.slice(0, 6), spec);
  assert.equal(six.placed.length, 6);
  assert.ok(six.placed.every(u => u.frameSpan === 1080));
  assert.ok(arrange(eight.slice(0, 7), spec).unplaced.length > 0);
  assert.ok(arrange(eight, spec).unplaced.length > 0);
  assert.equal(arrange(load(3473), spec).placed.length, 8);
  assert.ok(arrange(load(3474), spec).unplaced.length > 0);
});

test('places eight 347 cm bundles in two banks with 50 mm wall and package gaps', () => {
  const unit = { lotId: 'drive-zipper', length: 3470, slabDepth: 200, width: 420 };
  const eight = Array.from({ length: 8 }, () => ({ ...unit }));
  const spec = equipment['20'];
  const layout = arrange(eight, spec);
  const { frameSpan } = layout.zipper;
  assert.deepEqual(layout.zipper, { overlap: 1140, frameSpan: 1080 });
  assert.deepEqual(layout.placed.map(item => item.x), [50, 50, 50, 50, 2380, 2380, 2380, 2380]);
  const shapes = layout.placed.map(item => [
    { x: item.x, y: item.y + (item.width - item.slabDepth) / 2, length: item.length, width: item.slabDepth },
    { x: item.x + (item.length - frameSpan) / 2, y: item.y, length: frameSpan, width: item.width },
  ]);
  shapes.forEach((pair, i) => pair.forEach(a => {
    assert.ok(a.x >= 50 && a.x + a.length <= spec.length - 50 && a.y >= 50 && a.y + a.width <= spec.width - 50);
    for (const other of shapes.slice(i + 1)) {
      assert.ok(other.every(b => a.x + a.length + 50 <= b.x || b.x + b.length + 50 <= a.x ||
        a.y + a.width + 50 <= b.y || b.y + b.width + 50 <= a.y));
    }
  }));
  assert.equal(arrange([...eight, unit], spec).placed.length, 4);
  assert.equal(arrange(eight.map(item => ({ ...item, length: 3510 })), spec).placed.length, 4);
  eight[7].lotId = 'drive-other';
  assert.equal(arrange(eight, spec).placed.length, 8);
});

test('fits different lengths from two lots only when their frames, slabs and payload clear', () => {
  const records = indexLots([
    { folderId: 'river', pcs: 64, lines: [{ pcs: 64, widthCm: 186, heightCm: 325, sqm: 386.89 }] },
    { folderId: 'breccia', pcs: 10, lines: [{ pcs: 10, widthCm: 185, heightCm: 310, sqm: 57.35 }] },
  ]);
  const state = restoreDraft(JSON.stringify({
    containers: [{ type: '20' }], lots: [{ id: 'drive-river', qty: 7 }, { id: 'drive-breccia', qty: 1 }],
  }));
  const shipment = planShipment(state, records);
  const [plan] = shipment.plans;
  assert.equal(shipment.plans.length, 1);
  assert.equal(shipment.waiting.length, 0);
  assert.equal(plan.layout.placed.length, 8);
  assert.deepEqual(spaceUsage([plan]), { fill: 1, bundleSpaces: 8 });
  assert.ok(plan.layout.zipper.mixedDimensions);
  const [rear, door] = [plan.layout.placed.slice(0, 4), plan.layout.placed.slice(4)];
  assert.ok(rear.every(unit => unit.x === 50));
  assert.ok(door.every(unit => unit.x + unit.length + 50 === plan.spec.length));
  for (const row of [rear, door]) assert.ok(row.every((unit, i) => i === 0 || unit.y > row[i - 1].y));
  assert.ok(Math.abs(plan.kg - 25517.44) < 1e-6);
  const shapes = plan.layout.placed.map(unit => [
    { x: unit.x, y: unit.y + (unit.width - unit.slabDepth) / 2, length: unit.length, width: unit.slabDepth },
    { x: unit.x + (unit.length - unit.frameSpan) / 2, y: unit.y, length: unit.frameSpan, width: unit.width },
  ]);
  shapes.forEach((pair, i) => pair.forEach(a => {
    assert.ok(a.x >= 50 && a.x + a.length <= plan.spec.length - 50);
    assert.ok(a.y >= 50 && a.y + a.width <= plan.spec.width - 50);
    for (const other of shapes.slice(i + 1)) {
      assert.ok(other.every(b => a.x + a.length + 50 <= b.x || b.x + b.length + 50 <= a.x ||
        a.y + a.width + 50 <= b.y || b.y + b.width + 50 <= a.y));
    }
  }));
  state.containers[0].limit = 25000;
  const limited = planShipment(state, records);
  assert.equal(limited.plans.length, 1);
  assert.equal(limited.waiting[0].unit.lotId, 'drive-breccia');
  assert.deepEqual(limited.waiting[0].issues.map(issue => issue.kind), ['payload']);
});

test('rejects mixed dimensions when the required frame and slab clearance cannot fit', () => {
  const units = Array.from({ length: 8 }, (_, index) => ({
    lotId: index < 4 ? 'drive-first' : 'drive-second',
    length: index < 4 ? 3450 : 3500,
    slabDepth: 240,
    width: 460,
  }));
  const layout = arrange(units, equipment['20']);
  assert.ok(layout.unplaced.length > 0);
  assert.equal(layout.zipper, undefined);
});

test('an older eight-bundle 350 cm plan retains all selections and flags the two that no longer clear', () => {
  const lots = indexLots([{ folderId: 'old', pcs: 80,
    lines: [{ pcs: 80, widthCm: 170, heightCm: 350, sqm: 476 }] }]);
  const state = restoreDraft(JSON.stringify({containers:[{type:'20'}],lots:[{id:'drive-old',qty:8}]}));
  const { plans, waiting } = planShipment(state, lots);
  assert.equal(plans[0].units.length, 6);
  assert.equal(waiting.length, 2);
  assert.equal(state.lots[0].qty, 8);
  assert.deepEqual(waiting.map(item => item.unit.number), [7, 8]);
});

test('a 340 cm load keeps the same bundle positions from one through eight', () => {
  const lots = indexLots([{ folderId: 'example', example: true, pcs: 80,
    lines: [{ pcs: 80, widthCm: 175, heightCm: 340, sqm: 476 }] }]);
  const state = restoreDraft();
  const id = 'drive-example';
  const load = count => {
    setQuantity(state, id, lots.get(id), count);
    const plan = planShipment(state, lots).plans[0];
    assert.ok(plan.layout.zipper);
    assert.equal(plan.layout.placed.length, count);
    return plan.layout.placed.map(({ x, y }) => [x, y]);
  };
  const all = load(8);
  for (const count of [1, 4, 5, 7]) assert.deepEqual(load(count), all.slice(0, count));
});

test('zipper placement uses the actual width of each bundle when a uniform pitch is too wide', () => {
  const narrow = { lotId: 'drive-mixed-width', length: 3470, slabDepth: 200, width: 420 };
  const spec = equipment['20'];
  const layout = arrange([{ ...narrow, slabDepth: 220, width: 440 }, ...Array(7).fill(narrow)], spec);
  assert.equal(layout.placed.length, 8);
  const shapes = layout.placed.map(unit => {
    const center = unit.y + unit.width / 2;
    assert.ok(unit.y >= 50 && unit.y + unit.width <= spec.width - 50);
    return { unit, center };
  });
  shapes.forEach((a, i) => shapes.slice(i + 1).forEach(b => {
    const width = a.unit.x === b.unit.x ? 'width' : 'slabDepth';
    assert.ok(Math.abs(a.center - b.center) >= (a.unit[width] + b.unit[width]) / 2 + 50);
  }));
});

test('preserves a manual 40 ft choice and separates selections with missing or changed data', () => {
  const lots = indexLots([
    { folderId: 'known', pcs: 10, lines: [{ pcs: 10, heightCm: 310, sqm: 53 }] },
    { folderId: 'missing', pcs: 10 },
  ]);
  const state = restoreDraft(JSON.stringify({
    containers: [{ type: '40' }],
    lots: [{ id: 'drive-known', qty: 2 }, { id: 'drive-missing', container: 0 }],
  }));
  const plan = planShipment(state, lots);
  assert.deepEqual(plan.plans.map(item => [item.config.type, item.units.length]), [['40', 1]]);
  assert.deepEqual(spaceUsage(plan.used), { fill: plan.plans[0].layout.fill, bundleSpaces: 0 });
  assert.deepEqual(plan.unplaced.map(item => item.reason), ['Quantity no longer available', 'Slab length unavailable']);
  assert.equal(setQuantity(state, 'drive-reserved', { reserved: true, units: [1] }, 1), false);
});

test('allocates by payload even while floor positions remain and leaves impossible bundles for review', () => {
  const id = 'drive-load';
  const sources = indexLots([{ folderId: 'load', pcs: 20, lines: [{ pcs: 20, heightCm: 310, sqm: 100 }] }]);
  const draft = restoreDraft(JSON.stringify({ containers: [{ type: '20', limit: 4500, securing: 100 }], lots: [{ id, qty: 2 }] }));
  const split = planShipment(draft, sources);
  assert.deepEqual(split.plans.map(plan => plan.units.length), [1]);
  assert.deepEqual(split.waiting[0].issues, [{ kind: 'payload', excessKg: 1360 }]);
  assert.equal(split.waiting[0].alternative.slabs, 5);
  draft.containers[0].limit = 2000;
  const blocked = planShipment(draft, sources);
  assert.equal(blocked.plans.length, 1);
  assert.equal(blocked.unplaced.length, 2);
  assert.ok(blocked.waiting.every(entry => !entry.canAddContainer));
  draft.containers[0].limit = 800;
  assert.ok(planShipment(draft, sources).waiting.every(entry => entry.alternative === null));
});

test('chooses an intact 10-slab bundle when a 12-slab bundle exceeds the payload', () => {
  const id = 'drive-mixed';
  const units = [12, 10].flatMap(pcs =>
    bundlePlan({ pcs, lines: [{ pcs, widthCm: 160, heightCm: 300, sqm: pcs * 4.8 }] }));
  const products = new Map([[id, { units }]]);
  const state = restoreDraft(JSON.stringify({ containers: [{ type: '20', limit: 2850 }], lots: [{ id, qty: 1 }] }));
  const result = planShipment(state, products);
  assert.deepEqual(result.selected.get(id).map(unit => unit.slabs), [10]);
  assert.deepEqual(result.available.get(id).map(unit => unit.slabs), [12]);
  assert.equal(result.waiting.length, 0);
});

test('offers nine slabs, persists the smaller bundle, and accounts for the slab left out', () => {
  const id = 'drive-repack';
  const products = indexLots([{
    folderId: 'repack', pcs: 80, example: true, lines: [{ pcs: 80, widthCm: 175, heightCm: 340, sqm: 476 }],
  }]);
  const state = restoreDraft(JSON.stringify({ containers: [{ type: '20', limit: 27000 }], lots: [{ id, qty: 8 }] }));
  const before = planShipment(state, products);
  assert.equal(before.plans[0].units.length, 7);
  const { slabs, leftOut } = before.waiting[0].alternative;
  assert.equal(slabs, 9);
  assert.equal(leftOut, 1);
  assert.equal(applyFitAlternative(state, before.waiting[0]), true);
  const restored = restoreDraft(JSON.stringify(state));
  const after = planShipment(restored, products);
  assert.equal(after.waiting.length, 0);
  assert.equal(after.plans[0].units.reduce((sum, unit) => sum + unit.slabs, 0), 79);
  assert.ok(Math.abs(after.plans[0].kg - 26962.8) < 1e-6);
  assert.equal(products.get(id).units.reduce((sum, unit) => sum + unit.slabs, 0), 80);
  setQuantity(restored, id, products.get(id), 7);
  assert.deepEqual(restored.lots[0].adjustments, []);
});
