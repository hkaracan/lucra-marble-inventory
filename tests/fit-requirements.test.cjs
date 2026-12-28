const test=require('node:test'), assert=require('node:assert/strict');
const core=require('../ui/container-core.js'), s=require('../ui/sizing.js');
const {tundra,roots,lot}=require('./size-fixture.cjs');
const needs=[300,180];
test('Tundra preserves whole stock and warns on shortfalls',()=>{
  assert.equal(tundra.pcs,57);
  assert.equal(core.bundlePlan(tundra)[0].sqm.toFixed(2),'53.77');
  assert.equal(s.sizeMatch(tundra,...needs).count,37);
  assert.equal(s.shortfall(tundra,needs,37),'');
  for(const n of [38,40,57])assert.equal(s.shortfall(tundra,needs,n),'Only 37 slabs meet 300 × 180 cm. Ask Sales about the remaining '+(n-37)+'.');
  assert.match(s.shortfall({...tundra,lines:[]},needs,38),/incomplete/);
  assert.equal(s.shortfall(tundra,null,40),'');
});
test('two lots keep independent constraints, boundaries and actual load after restore',()=>{
  const records=core.indexLots([tundra,roots]), state=core.restoreDraft();
  for(const [id,p] of records)core.setQuantity(state,id,p,1,false,p.code==='K6136'?needs:[300,190]);
  const restored=core.restoreDraft(JSON.stringify(state));
  const shipment=core.planShipment(restored,records);
  const first=shipment.selected.get('drive-K6136')[0];
  assert.equal(first.matching,first.slabs);
  assert.ok(first.kg<=3800 && first.sqm>=5.4*first.slabs);
  assert.ok(first.repack&&first.confirm);
  assert.equal(s.sizeMatch(roots,300,190,10).full,false);
  assert.equal(s.sizeMatch(roots,300,190,4).full,true);
  const selected=shipment.selected.get('drive-K5080')[0];
  assert.equal(selected.ref,'K50800302');
  assert.equal(selected.slabs,4);
  assert.equal(selected.matching,4);
  assert.equal(selected.confirm,false);
  core.setQuantity(restored,'drive-K5080',records.get('drive-K5080'),3,false,[0,120]);
  assert.deepEqual(restored.lots[1].needs.slice(0,2),[300,190]);
  const all=core.planShipment(restored,records).selected.get('drive-K5080');
  assert.equal(all.reduce((sum,u)=>sum+u.slabs,0),24);
  assert.equal(new Set(all.map(u=>u.ref)).size,3);
});
test('unknown membership never inferred from area, even above the threshold',()=>{
  const unknown={...tundra,lines:tundra.lines.map(r=>({...r,block:''}))};
  const p=core.indexLots([unknown]).get('drive-K6136');
  const units=core.sources(p,needs);
  assert.ok(units.every(u=>u.confirm && u.matching==null));
  assert.ok(units.some(u=>u.tooSmall)&&units.some(u=>!u.tooSmall));
  const mixed=lot('K1000',[[1,4,300,180],[0,4,200,190]]);
  const part=core.sources(mixed,needs)[0];
  assert.equal(part.slabs,8);
  assert.equal(part.matching,4);
  assert.equal(part.confirm,true);
});

test('an undersized remainder never suppresses eligible bundles or joins a larger one',()=>{
  const p=lot('K0001',[[1,10,300,180],[2,1,310,180]]);
  const units=core.sources(p,needs);
  assert.equal(s.sizeMatch(p,...needs).count,11);
  assert.deepEqual(units.map(u=>u.slabs),[10]);
  assert.equal(units[0].excluded,1);
  assert.equal(units[0].confirm,true);
});
test('duplicates, missing quantities, rotated rows and ambiguous group IDs',()=>{
  const p=lot('K0002',[[1,4,180,300],[1,4,200,285]]);
  assert.equal(s.sizeMatch(p,...needs).count,4);
  assert.ok(core.sources(p,needs).every(u=>u.confirm && u.matching==null));
  p.lines[1].pcs=null;
  const partial=s.sizeMatch(p,...needs);
  assert.equal(partial.complete,false);
  assert.equal(partial.count,4);
  assert.match(s.shortfall(p,needs,5),/incomplete/);
  assert.equal(s.shortfall(p,needs,4),'');
  assert.equal(s.sizeMatch({...p,pcs:3},...needs).count,null);
  assert.equal(s.sizeMatch(p,300,180,4,4).full,false);
  assert.equal(s.sizeMatch(p,300,180,4).full,true);
});
test('an existing unrestricted plan stays unrestricted when adding after a search',()=>{
  const lots=core.indexLots([tundra]),id='drive-K6136',state=core.restoreDraft();
  const p=lots.get(id);
  core.setQuantity(state,id,p,1);
  core.setQuantity(state,id,p,2,false,needs);
  assert.equal(state.lots[0].needs,undefined);
  assert.equal(core.planShipment(state,lots).selected.get(id)[0].sqm.toFixed(2),'53.77');
});
