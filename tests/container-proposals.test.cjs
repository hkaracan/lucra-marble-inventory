const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../ui/container-core.js');
const {preview}=require('../ui/container-proposals.js');
const {lot}=require('./size-fixture.cjs');
function block(code,slabs,extra={}) {
  return {...lot(code,[[1,slabs,300,180]]),name:'Ceppo Beige',materialCategory:'marble',baseColour:'Beige',...extra};
}
function setup(records,configs=[core.standard()]) {
  const products=core.indexLots(records),state={lots:[],containers:configs};
  const plan=(options={})=>preview({state,products,shipment:core.planShipment(state,products),...options});
  return {products,state,plan};
}
const A='drive-A', B='drive-B';

test('Empty and nearly full containers have repeatable previews with no draft mutations',()=>{
  const {plan,state,products}=setup([block('B',60),block('A',60)]);
  const original=structuredClone(state);
  const a=plan(),b=plan();
  assert.deepEqual(a.state,b.state);
  assert.deepEqual(state,original);
  assert.ok(a.slabs>0);
  const initial=a.shipment.plans[0];
  assert.ok(initial.kg<=initial.limit && initial.units.length<=8);
  assert.equal(initial.layout.unplaced.length,0);
  const next=preview({state:a.state,shipment:a.shipment,products});
  assert.equal(next.additions.length,0);
  assert.equal(next.reason,'capacity');
  assert.equal(new Set(initial.units.map(u=>u.lotId+':'+u.source)).size,initial.units.length);
});

test('Only the active container changes, an existing adjustment consumes the entire source',()=>{
  const {plan,state,products}=setup([block('A',24),block('B',10)],[core.standard(),core.standard()]);
  state.lots=[{id:A,qty:1,adjustments:[{slot:1,source:2,slabs:6}]}];
  state.placements=[{lotId:A,number:1,source:2,container:0}];
  const proposal=plan({base:A,target:26,active:1});
  assert.equal(proposal.slabs,22);
  assert.equal(proposal.unfilled,4);
  assert.deepEqual(proposal.state.placements[0],state.placements[0]);
  assert.deepEqual(proposal.shipment.plans[0].units,core.planShipment(state,products).plans[0].units);
  assert.ok(proposal.state.placements.slice(1).every(row=>row.container===1));
  assert.equal(proposal.shipment.plans[1].units.find(u=>u.lotId===A).source,1);
});

test('Count the securing allowance, reject unknowns, unavailable stock and model mismatches',()=>{
  const unsafe=[{reserved:true},{sold:true},{upcoming:true},{inProduction:true},{thicknessMm:30},
    {pcs:null},{lines:[]},{lines:[{pcs:10,widthCm:null,heightCm:180,sqm:54}]},
    {lines:[{pcs:10,widthCm:300,heightCm:180,sqm:null}]}];
  const {state,plan}=setup([block('A',10),...unsafe.map((x,i)=>block('Z'+i,10,x))]);
  assert.equal(plan().slabs,10);
  state.containers[0].limit=3150;
  state.containers[0].securing=100;
  assert.equal(plan().reason,'capacity');
  const cut=plan({base:A,target:10});
  assert.ok(cut.slabs<10 && cut.slabs>=3 && cut.shipment.plans[0].kg<=3150);
  state.containers[0].limit=250;
  assert.equal(plan({base:A,target:10}).unfilled,10);
  assert.equal(plan({base:A,target:2}).reason,'minimum');
  state.lots=[{id:'drive-unknown',qty:1}];
  assert.equal(plan().reason,'pending');
});

test('Split only across remaining matching blocks and report shortfalls and stale allocations separately',()=>{
  const {plan,products}=setup([block('A',8),block('B',6),block('C',12,{materialCategory:'onyx'}),
    block('D',11,{reserved:true}),lot('E',[[1,10,290,180]])]);
  const r=plan({base:A,target:19,request:[300,180]});
  assert.deepEqual([r.slabs,r.unfilled],[14,5]);
  assert.deepEqual(r.state.splits[0].parts.map(p=>p.slabs),[8,6]);
  assert.deepEqual(core.splitFacts(r.state,r.shipment,products)[0].rows,
    [{id:A,estimated:8,unverified:0},{id:B,estimated:6,unverified:0}]);
  assert.equal(plan({base:A,target:10,request:[320,180]}).reason,'stock');
  assert.equal(plan({base:A,target:20,ids:[A]}).slabs,8);
  products.get(B).reserved=true;
  const now=core.planShipment(r.state,products);
  const check=core.splitFacts(r.state,now,products)[0];
  assert.deepEqual([check.estimated,check.unverified,check.unfilled],[8,6,5]);
  core.setQuantity(r.state,B,products.get(B),0);
  assert.equal(core.splitFacts(r.state,now,products)[0].unfilled,11);
});

test('Exact split supports a reduced bundle, survives restore and prevents duplicate claims',()=>{
  const {plan,products}=setup([block('A',11),block('B',12)]);
  const r=plan({base:A,target:13});
  assert.equal(r.slabs,13);
  assert.ok(r.state.lots.some(row=>row.adjustments?.length));
  const copy=core.restoreDraft(JSON.stringify({...r.state,splits:[...r.state.splits,...r.state.splits]}));
  assert.equal(copy.splits.length,1);
  const shipment=core.planSavedShipment(copy,products);
  assert.equal(core.splitFacts(copy,shipment,products)[0].estimated,13);
  assert.equal(core.loadFacts(copy,shipment,products).placed,13);
  const follow=preview({state:copy,shipment,products,base:A,target:11});
  assert.equal(follow.unfilled,11);
});

test('An existing constrained lot keeps its size order and conflicting groups stay out',()=>{
  const {plan,state}=setup([block('A',24),block('B',6)]);
  state.lots=[{id:A,qty:1,needs:[300,180,10,null,null,null,null]}];
  const next=plan({base:A,target:15,request:[300,180]});
  assert.equal(next.slabs,15);
  assert.deepEqual(next.state.lots[0].needs,state.lots[0].needs);
  assert.equal(plan({base:A,target:20,request:[285,170]}).slabs,6);
});
