const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../ui/container-core.js');
const sizing=require('../ui/sizing.js');
const selection=require('../ui/container-selection.js');
const {lot,tundra,roots}=require('./size-fixture.cjs');
const request=[300,180];
const stone=lot('A',[[1,6,310,185]]);
const unknown={...stone,lines:[]};
const unit={matching:6,slabs:6,sqm:34.41};
const vectors=[
  ['verified','eligible','add'],
  ['none','incompatible','alternatives',{matching:0}],
  ['some','partial','review',{matching:4}],
  ['unknown','uncertain','review',{matching:null},unknown],
  ['incomplete with zero observed','uncertain','review',{matching:null},{...stone,lines:[{pcs:3,widthCm:120,heightCm:240}]}],
  ['repack','uncertain','review',{repack:true}],
  ['area rules out full fit','full_match_impossible','review',{matching:null,sqm:31},unknown],
  ['reserved','availability_unconfirmed','check_availability',{}, {...stone,reserved:true}],
  ['other container','different_target','review_target',{},stone,'other'],
  ['no placement','unplaced','review_placement',{},stone,'none'],
  ['unknown thickness','uncertain','review',{},stone,'active',[300,180,null,null,null,null,20]],
  ['unrestricted','unrestricted','existing_flow',{matching:null},stone,'active',null],
  ['excluded','uncertain','review',{excluded:2}],
  ['model mismatch','uncertain','review',{}, {...stone,thicknessMm:30}],
  ['thickness conflict','incompatible','alternatives',{}, {...stone,thicknessMm:30},'active',[300,180,null,null,null,null,20]],
  ['min area','incompatible','alternatives',{},stone,'active',[null,null,null,null,35]],
  ['max area','incompatible','alternatives',{},stone,'active',[null,null,null,null,10,34]],
  ['max count','incompatible','alternatives',{},stone,'active',[300,180,1,5]],
  ['total stock too low','incompatible','alternatives',{},stone,'active',[300,180,7]],
  ['minimum applies to lot','eligible','add',{},lot('A',[[1,6,310,185],[2,6,310,185]]),'active',[300,180,10]]
];
for(const [name,state,action,props,stock=stone,placement='active',needs=request] of vectors){
  test('bundle decision · '+name,()=>{
    const result=core.decision(stock,needs,{...unit,...props},placement);
    assert.equal(result.state,state);
    assert.equal(result.action,action);
    if(state==='incompatible')assert.equal(result.matching,0);
    if(stock===unknown||!result.complete && needs)assert.equal(result.matching,null);
  });
}
test('a ten-slab estimate below 57 square metres cannot match 300 × 190',()=>{
  const d=core.decision(roots,[300,190],{matching:10,slabs:10,sqm:56.99});
  assert.equal(d.suitability,'full_match_impossible');
  assert.equal(d.matching,null);
  for(const min of [10,4]){
    const f=core.decision(roots,[300,190,min],core.sources(roots,[300,190,min])[0]);
    assert.equal(f.lotCount,4);
    assert.equal(f.state,min===10?'incompatible':'eligible');
  }
});
test('the next bundle and a bulk preview cannot reuse an assigned source',()=>{
  const stock=core.indexLots([roots]);
  const [id,product]=[...stock][0];
  product.listNeeds=[300,190];
  const draft=core.restoreDraft();
  const first=selection.preview(draft,stock,new Map([[id,1]]));
  assert.equal(first.totals.slabs,4);
  assert.equal(first.review.length,0);
  const before=structuredClone(first.state);
  const second=selection.preview(first.state,stock,new Map([[id,1]]));
  assert.equal(second.totals.slabs,0);
  assert.equal(second.blocked[0].slabs,10);
  assert.deepEqual(first.state,before);
  const all=selection.preview(draft,stock,new Map([[id,3]]));
  assert.equal(all.totals.slabs,4);
  assert.equal(all.blocked[0].slabs,20);
  assert.deepEqual(draft,core.restoreDraft());
  const remaining=first.shipment.available.get(id);
  assert.ok(!remaining.some(u=>u.ref===first.shipment.selected.get(id)[0].ref));
  assert.equal(core.candidate(product,product.listNeeds,remaining,[()=>true],0).facts.state,'incompatible');
});
test('other use is opt-in per lot and applies only to new incompatible bundles',()=>{
  const stock=core.indexLots([roots,lot('B',[[1,6,280,175]])]);
  for(const product of stock.values())product.listNeeds=[300,190];
  const id='drive-K5080';
  const base=selection.preview(core.restoreDraft(),stock,new Map([[id,1]])).state;
  const before=structuredClone(base);
  const result=selection.preview(base,stock,new Map([[id,2],['drive-B',1]]),new Set([id]));
  assert.deepEqual(base,before);
  assert.deepEqual(result.blocked.map(row=>row.id),['drive-B']);
  assert.equal(result.review.length,0);
  assert.deepEqual(result.state.lots[0].otherUse,[[2,2],[3,3]]);
  const counts=core.loadFacts(result.state,result.shipment,stock);
  assert.deepEqual([counts.placed,counts.matched,counts.otherUse,counts.alternatives,counts.unknown],[24,4,20,0,0]);
  const state=core.restoreDraft(JSON.stringify(result.state));
  core.setQuantity(state,id,stock.get(id),2);
  assert.deepEqual(state.lots[0].otherUse,[[2,2]]);
  core.setQuantity(state,id,stock.get(id),3);
  const again=core.loadFacts(state,core.planShipment(state,stock),stock);
  assert.deepEqual([again.matched,again.otherUse,again.alternatives],[4,10,10]);
  assert.ok(core.bundleDecision(state.lots[0],stock.get(id),{number:2,slabs:8,repack:true}).rank);
  state.containers[0].limit=200;
  assert.equal(core.loadFacts(state,core.planShipment(state,stock),stock).otherUse,0);
});
test('prefer eligible stock here over another container or a provisional unit',()=>{
  const provisional={...unit,repack:true};
  const choice=core.candidate(stone,request,[provisional,unit],[()=>true,()=>true],1);
  assert.equal(choice.unit,unit);
  assert.equal(choice.target,1);
  assert.equal(choice.facts.action,'add');
});
test('legacy incompatible units stay in physical totals, separate requests never do',()=>{
  const stock=core.indexLots([stone,lot('B',[[1,6,280,185]])]);
  const state=core.restoreDraft(JSON.stringify({containers:[core.standard()],lots:[...stock.keys()].map(id=>({id,qty:1,needs:request}))}));
  const summary=()=>core.loadFacts(state,core.planShipment(state,stock),stock);
  const check=()=>{
    const {placed,matched,alternatives,unknown,review}=summary();
    assert.deepEqual([placed,matched,alternatives,unknown,review],[12,6,6,0,true]);
  };
  check();
  for(let i=0;i<2;i++)core.addEnquiry(state,'drive-B',6,sizing.requirements(request));
  assert.equal(state.enquiries.length,1);
  check();
  assert.deepEqual(core.restoreDraft(JSON.stringify(state)).enquiries,state.enquiries);
  state.containers[0].limit=200;
  assert.equal(summary().placed,0);
  assert.equal(summary().matched,0);
});
test('unavailable lots cannot contribute to placed totals',()=>{
  for(const status of ['sold','inProduction','upcoming','missing']){
    const stock=core.indexLots(status==='missing'?[]:[{...stone,[status]:true}]);
    const state={containers:[core.standard()],lots:[{id:'drive-A',qty:1,needs:request}]};
    const report=core.loadFacts(state,core.planShipment(state,stock),stock);
    assert.equal(report.placed,0);
    assert.equal(report.review,true);
  }
});
test('reference row counts, rotation and shortages',{skip:!process.env.STOCK_REFERENCE},()=>{
  const reference=require(process.env.STOCK_REFERENCE+'/Sample-lots.json');
  for(const [code,a,b,pcs,n] of [['K6136',300,180,57,37],['K4210',300,180,45,0],['K5567',300,180,11,11],['K5080',300,190,24,4]]){
    const p=reference.products.find(p=>p.code===code);
    assert.equal(p.pcs,pcs);
    for(const [l,w] of [[a,b],[b,a]])assert.equal(sizing.sizeMatch(p,l,w).count,n);
    if(p.code===tundra.code)for(const [qty,short] of [[37,0],[38,1],[40,3],[57,20]]){
      const message=sizing.shortfall(p,request,qty);
      if(short)assert.ok(message.endsWith('remaining '+short+'.'));
      else assert.equal(message,'');
    }
  }
});
