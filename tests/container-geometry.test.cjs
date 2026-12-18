const { test } = require('node:test');
const assert = require('node:assert/strict');
const { arrange, equipment, packing, spaceUsage } = require('../ui/container-core.js');

function bundle([length, slabs], number) {
  const slabDepth = slabs * packing.slabThicknessMm;
  return { number, length, slabs, slabDepth, width: slabDepth + packing.addedDepthMm };
}

// Independently check the drawn shapes, including the frame of one bundle
// against the bare ends of every other bundle.
function verify(layout, spec, units) {
  const gap = packing.clearanceMm;
  const ids = [...layout.placed, ...layout.unplaced].map(u => u.number);
  assert.deepEqual(ids.sort((a,b) => a-b), units.map(u => u.number).sort((a,b) => a-b));
  const previous = [];
  let area = 0;
  for (const u of layout.placed) {
    const span = u.frameSpan ?? layout.zipper?.frameSpan;
    if (layout.zipper) assert.equal(span, 1080);
    const shapes = layout.zipper ? [
      [u.x, u.y + (u.width - u.slabDepth)/2, u.length, u.slabDepth],
      [u.x + (u.length - span)/2, u.y, span, u.width],
    ] : [[u.x, u.y, u.length, u.width]];
    area += layout.zipper ? u.length*u.slabDepth + span*(u.width-u.slabDepth) : u.width*u.length;
    for (const [x, y, length, width] of shapes) {
      assert.ok(width > 0 && length > 0 && x >= gap && y >= gap);
      assert.ok(x+length+gap <= spec.length && y+width+gap <= spec.width);
      for (const [px, py, pl, pw] of previous) {
        assert.ok(px+pl+gap <= x || x+length+gap <= px || py+pw+gap <= y || y+width+gap <= py);
      }
    }
    previous.push(...shapes);
  }
  assert.ok(Math.abs(area/(spec.width*spec.length) - layout.fill) < 1e-10);
}

test('K6434 and L1011 can share straight rows without assuming reduced frame spans', () => {
  const units = [[3250,10],[3250,9],[3250,9],[3250,9],[2350,11],[2350,10],[2350,10]].map(bundle);
  const layout = arrange(units, equipment[20]);
  assert.equal(layout.placed.length, 7);
  assert.ok(!layout.zipper);
  verify(layout, equipment[20], units);
});

test('K5508, K4987 and K1442 have an eight-bundle fit regardless of selection order', () => {
  const units = [[2470,12],[2470,11],[2950,11],[2950,11],[2950,10],[3160,10],[3160,10],[3160,10]].map(bundle);
  for (let i = 0; i < units.length; i++) {
    const order = [...units.slice(i), ...units.slice(0,i)];
    if (i%2) order.reverse();
    const layout = arrange(order, equipment[20]);
    assert.equal(layout.placed.length, 8);
    assert.ok(layout.zipper?.mixedDimensions);
    verify(layout, equipment[20], units);
  }
});

test('comparable long bundles build from four closed-end lanes into the same eight-lane zipper', () => {
  const units = [10, 8, 9, 10, 9, 8, 9, 10].map((slabs, i) => bundle([3250, slabs], i));
  const spec = equipment[20];
  const full = arrange(units, spec);
  assert.equal(full.placed.length, 8);
  assert.ok(full.zipper);
  for (const qty of [1, 4, 5, 8]) {
    const active = units.slice(0, qty);
    const layout = arrange(active, spec);
    assert.deepEqual(layout.placed.map(({ x, y }) => [x, y]), full.placed.slice(0, qty).map(({ x, y }) => [x, y]));
    verify(layout, spec, active);
  }
  assert.ok(full.placed.slice(0, 4).every(u => u.x === packing.clearanceMm));
  assert.ok(full.placed.slice(4).every(u => u.x + u.length + packing.clearanceMm === spec.length));
});

test('20 and 40 ft combined usage accounts for both floor areas', () => {
  const plans = [20,40].map((type,i) => {
    const units = Array(i+1).fill([2800,10]).map(bundle);
    return { units, spec: equipment[type], layout: arrange(units, equipment[type]) };
  });
  const usage = spaceUsage(plans);
  assert.equal(usage.bundleSpaces, 0);
  assert.ok(Math.abs(usage.fill - (3*2800*420)/((5900+12032)*2352)) < 1e-10);
});
test('varied straight and staggered placements respect wall, slab and frame clearances', () => {
  let seed = 732;
  const pick = n => (seed = seed * 16807 % 2147483647) % n;
  const lengths = [2350,2470,2640,2875,2900,2910,2950,3100,3250,3430,3500,3510];
  for (const type of [20,40]) {
    const spec = equipment[type];
    for (let i = 0; i < 200; i++) {
      const units = Array.from({length: 1 + pick(type === 20 ? 8 : 16)}, (_, index) =>
        bundle([lengths[pick(lengths.length)], 3 + pick(10)], index));
      verify(arrange(units, spec), spec, units);
    }
  }
});

test('identical footprints still require independent payload checks in suggestions', () => {
  const { suggestionCheck } = require('../ui/container-core.js');
  const plan = { spec: equipment[20], units: [], limit: 3100, kg: 100 };
  const check = suggestionCheck(plan);
  const sameShape = bundle([3250,10], 1);
  for (const kg of [3150, 3000, 3001, null, 2950]) {
    assert.equal(check({ ...sameShape, kg }), kg !== null && kg <= 3000);
  }
  assert.equal(suggestionCheck({ ...plan, kg: 200 })({ ...sameShape, kg: 3000 }), false);
});
