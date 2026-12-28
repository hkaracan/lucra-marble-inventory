const test=require('node:test');
const assert=require('node:assert/strict');
const {exact,needsOptions,rank}=require('../ui/lot-choices.js');
const {lot,roots,tundra}=require('./size-fixture.cjs');
const describe=p=>({family:p.name,finishes:p.finishes||[]});

test('Only unique complete block searches, including numeric shorthand, expand',()=>{
  const match={products:[roots]};
  for(const term of ['K5080','k 5080','K-5080','5080'])assert.equal(exact(term,match),roots);
  for(const term of ['Golden Roots','K508','508','K5080 honed',''])assert.equal(exact(term,match),null);
  assert.equal(exact('K5080',{products:[roots,{...roots}]}),null);
  assert.equal(exact('5080',{...match,ambiguousCode:true}),null);
  assert.equal(exact('K5080',{products:[{...roots,blockNumber:'K5081'}]}),null);
});

test('A partial or missing fit offers options, never counting unknown or held stock as an alternative',()=>{
  const needs=[300,180,10];
  assert.ok(needsOptions(roots,needs));
  assert.ok(needsOptions({...tundra,reserved:true},null));
  assert.ok(!needsOptions(tundra,needs));
  const pool=[roots,tundra,...[{reserved:true},{sold:true},{upcoming:true},{inProduction:true},
    {lines:[]},{pcs:0},{pcs:null},{pcs:58}].map(fields=>({...tundra,...fields}))];
  const result=rank(roots,pool,needs,describe);
  assert.deepEqual(result.map(x=>[x.lot.code,x.fit.count]),[['K6136',37]]);
  assert.deepEqual(rank(roots,pool,[320,185],describe),[]);
  assert.deepEqual(rank(roots,pool,[null,null,90],describe),[]);
});

test('Only measured stock meets specified lot area and thickness bounds',()=>{
  const needs=[null,null,10,24,50,150,20];
  const ok={...roots,thicknessMm:20};
  const pool=[ok,...[{thicknessMm:null},{thicknessMm:30},{sqm:0},{sqm:null},{sqm:151},{pcs:30}].map(fields=>({...ok,...fields}))];
  assert.deepEqual(rank(tundra,pool,needs,describe).map(x=>x.lot),[ok]);
});

test('Rank by stone, size, verified color and finish, cap at three and preserve input order',()=>{
  const source={...lot('S1',[[1,12,300,185]]),name:'A',materialCategory:'marble',finishes:['Honed'],baseColour:'Grey'};
  const other={...source,name:'B',code:'S2'};
  const pool=[{...other,code:'S3',baseColour:'Beige'},{...other,code:'S4',finishes:[]},
    {...other,code:'S5',lines:[]},other,{...source,code:'S6'}];
  assert.deepEqual(rank(source,pool,null,describe).map(x=>x.lot.code),['S6','S2','S4']);
  assert.equal(pool[0].code,'S3');
});
