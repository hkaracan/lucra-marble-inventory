const test=require('node:test');
const assert=require('node:assert/strict');
const {areaOffers,replacements}=require('../ui/lot-choices.js');
const {lot}=require('./size-fixture.cjs');
const needs=area=>[300,180,null,null,null,null,20,area];
const sample=(code,pcs,props={})=>({...lot(code,[[1,pcs,180,300],[2,10,250,180]]),
  name:'Vanilla Beige',materialCategory:'marble',baseColour:'Beige',thicknessMm:20,...props});
const describe=p=>({family:p.name,finishes:p.finishes||['Honed']});

test('one project target uses only qualifying rows, prefers two blocks and does not repeat the target per block',()=>{
  const pool=[sample('K01',2),sample('K02',5),sample('K03',4)];
  const [offer]=areaOffers(pool,needs(37.8),describe);
  assert.equal(offer.total,37.8);
  assert.equal(offer.shortfall,0);
  assert.deepEqual(offer.rows.map(r=>r.lot.code),['K02','K01']);
  assert.deepEqual(offer.needs,needs(37.8).slice(0,7));
  assert.deepEqual(pool.map(p=>p.code),['K01','K02','K03']);
  assert.equal(areaOffers(pool,needs(27),describe).length,0);
  assert.equal(areaOffers(pool,needs(null),describe).length,0);
  const [partial]=areaOffers(pool,needs(65),describe);
  assert.equal(partial.rows.length,3);
  assert.equal(partial.total,59.4);
  assert.equal(partial.shortfall,5.6);
});

test('only available, identifiable, compatible and fully measured blocks qualify',()=>{
  const a=sample('K01',5),b=sample('K02',4);
  for(const props of [{name:'Other light stone'},{materialCategory:'travertine'},{thicknessMm:null},
    {finishes:[]},{finishes:['Polished']},{finishes:['Honed','Polished']},{reserved:true},{upcoming:true},
    {inProduction:true},{sold:true},{lines:[]},{pcs:20},{folderId:a.folderId},{code:a.code},{code:'—'}]){
    assert.deepEqual(areaOffers([a,{...b,...props}],needs(45),describe),[],JSON.stringify(props));
  }
  assert.equal(areaOffers([a,b],needs(45),describe).length,1);
  assert.deepEqual(areaOffers([a,b],needs(45),describe,[a,b,{...a,folderId:'duplicate',reserved:true}]),[]);
  assert.deepEqual(areaOffers([a,b],[300,180,5,null,null,null,20,45],describe),[]);
  assert.deepEqual(areaOffers([a,b],[300,180,null,null,70,null,20,45],describe),[]);
  assert.equal(areaOffers([a,b],[null,null,null,null,null,null,null,120],describe)[0].total,138.6);
});

test('a combined replacement must match stone and finish even if a similar colour could fill the gap',()=>{
  const a=sample('K01',5),b=sample('K02',4);
  const [offer]=areaOffers([a,b],needs(45),describe);
  const pool=[sample('K03',4,{name:'Other stone'}),sample('K04',5,{finishes:['Honed','Polished']}),
    sample('K05',3),sample('K06',4),sample('K07',5,{thicknessMm:30})];
  const choices=replacements({lot:b,needs:needs(18),offer},pool,describe);
  assert.deepEqual(choices.map(c=>c.lot.code),['K06']);
});
