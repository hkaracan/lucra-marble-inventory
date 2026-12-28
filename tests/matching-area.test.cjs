const test=require('node:test');
const assert=require('node:assert/strict');
const s=require('../ui/sizing.js');
const core=require('../ui/container-core.js');
const {replacements}=require('../ui/lot-choices.js');
const {lot,tundra}=require('./size-fixture.cjs');

const required=[300,180,null,null,null,null,20,27];
const sample=(code,n=5)=>({...lot(code,[[1,n,180,300],[2,10,250,180]]),
  name:'Vanilla Beige',materialCategory:'marble',baseColour:'Beige',thicknessMm:20});
const describe=p=>({family:p.name,finishes:[p.finish||'Honed']});

test('matching area uses qualifying packing rows only and keeps exact rotated boundaries',()=>{
  const p=sample('K8810');
  const fit=s.sizeMatch(p,300,180);
  assert.equal(p.sqm,72);
  assert.equal(fit.area,27);
  assert.equal(fit.areaComplete,true);
  assert.equal(s.sizeMatch(p,180,300).area,27);
  assert.equal(s.sizeMatch(p,301,180).area,0);
  assert.equal(s.sizeMatch(p,0,0).area,72);
  assert.equal(s.sizeMatch(tundra,300,180).area,207.9814);
  assert.equal(core.decision(p,required).reason,'membership');
  assert.equal(core.decision(p,[...required.slice(0,7),27.00001]).reason,'fitArea');
  assert.equal(core.decision(p,[300,180,null,null,70]).lotCount,5);
  assert.equal(s.requirements(required.slice(0,7)).length,7);
  assert.deepEqual(core.restoreDraft(JSON.stringify({containers:[core.standard()],lots:[{id:'drive-K8810',qty:1,needs:required}]})).lots[0].needs,required);
  assert.match(s.describe(required),/matching area ≥ 27 m²/);
});
test('unknown and inconsistent rows cannot turn the area of a whole lot into a match',()=>{
  const p=sample('K8810');
  p.lines[1].widthCm=null;
  const partial=s.sizeMatch(p,300,180);
  assert.equal(partial.areaComplete,false);
  assert.equal(partial.area,27);
  assert.equal(core.decision(p,[...required.slice(0,7),28]).reason,'unknownFitArea');
  assert.equal(s.sizeMatch({...p,pcs:4},300,180).area,null);
  assert.equal(s.sizeMatch({...p,lines:[]},300,180).area,null);
  delete p.lines[0].sqm;
  assert.equal(s.sizeMatch(p,300,180).area,27);
  p.lines[0].sqm=72;
  assert.equal(s.sizeMatch(p,300,180).area,null);
});
test('quotes suggest suitable available stock only and honor the requested quantity and units',()=>{
  const source=sample('K8810');
  const pool=[sample('K8811',6),sample('K8812',4),{...sample('K8813',7),reserved:true},
    {...sample('K8814',9),sold:true},{...sample('K8815',8),thicknessMm:30},
    {...sample('K8816',7),name:'Red',baseColour:'Red'},{...sample('K8817',9),finish:'Polished'},
    {...sample('K8818',8),inProduction:true},{...sample('K8819',7),upcoming:true}];
  const options=props=>replacements({lot:source,needs:required,...props},pool,describe).map(v=>v.lot.code);
  assert.deepEqual(options({requested:6}),['K8811']);
  assert.deepEqual(options({requested:7}),[]);
  assert.deepEqual(options({bundleCount:20}),[]);
  assert.deepEqual(options({needs:[...required.slice(0,7),33]}),[]);
  assert.equal(source.pcs,15);
});

test('one estimated eleven-slab group cannot be replaced with two smaller groups',()=>{
  const source=sample('K6457',11);
  const smaller={...sample('K6686'),...lot('K6686',[[1,10,300,180],[2,10,300,180],[3,9,300,180]])};
  const options=(bundleCount,requested)=>replacements({lot:source,needs:required,bundleCount,requested},[smaller],describe);
  assert.equal(options(1,11).length,0);
  assert.equal(options(2,21).length,0);
  assert.equal(options(2,20).length,1);
  assert.equal(options(1,10).length,1);
});
