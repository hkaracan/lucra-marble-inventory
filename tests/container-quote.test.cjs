const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const core = require('../ui/container-core.js');

function quote(href = 'https://example.test/beta/?add=drive-unrelated&title=other') {
  const window = { LucraContainerCore:core };
  const document = {
    createElement:()=>({setAttribute(){},addEventListener(){}}),
    body:{append(){}},
  };
  for (const module of ['container-display','container-links','container-quote']) {
    vm.runInNewContext(fs.readFileSync(require.resolve('../ui/'+module+'.js'),'utf8'), {
      window, document, LucraUnits:require('../ui/measurements.js')(), URL, atob, btoa, basePageUrl:()=>href, location:new URL(href),
    });
  }
  return window.LucraPlanQuote;
}
const products = core.indexLots(['A','B'].map(folderId=>({
  name:'Stone '+folderId, folderId, code:'K'+folderId, pcs:20,
  lines:[{ pcs:20, widthCm:175, heightCm:310, sqm:108.5 }],
})));

test('the visual link preserves placement and settings without unrelated requests or a destination',()=>{
  const api = quote();
  const state = core.restoreDraft(JSON.stringify({
    containers:[core.standard(),{type:'40',limit:19000,securing:130}],
    destination:'Previous location',
    lots:[{id:'drive-A',qty:2,adjustments:[{slot:2,source:2,slabs:7}],includeReserved:true}],
    placements:[{lotId:'drive-A',number:2,source:2,container:1}],
  }));
  const url = new URL(api.link(state,true));
  assert.equal(url.search,'?view=quote');
  assert.match(url.hash,/^#plan=b1\.[a-zA-Z0-9_-]+$/);
  const restored = api.read(url.hash.slice(6));
  delete state.destination;
  assert.deepEqual(restored,state);
  assert.deepEqual(core.planSavedShipment(restored,products).plans.map(p=>p.units.length),[1,1]);
  assert.equal(new URL(api.link(state)).search,'');
});

test('mixed-purpose bundles retain their designation in full and compact links and quotes',()=>{
  const api=quote();
  const {roots}=require('./size-fixture.cjs');
  const stock=core.indexLots([{...roots,name:'Roots'}]);
  const state=core.restoreDraft(JSON.stringify({containers:[core.standard()],lots:[
    {id:'drive-K5080',qty:2,needs:[300,190],otherUse:[[2,2],[2,1],[0,1],[1,2],[3,3],null,1]}
  ]}));
  assert.deepEqual(state.lots[0].otherUse,[[2,2]]);
  for(const compact of [false,true])for(const preview of [false,true]){
    const link=new URL(api.link(state,preview,compact?stock:null));
    const copy=api.read(link.hash.slice(6),stock);
    assert.deepEqual(copy.lots,state.lots);
    const shipment=core.planShipment(copy,stock);
    const data=api.describe({shipment,products:stock,state:copy});
    assert.match(data.message,/10 slabs for another use \(bundle 2\)/);
    assert.match(data.message,/4 of 4 estimated matches/);
    assert.match(data.loads[0].rows[0].note,/10 slabs for another use/);
    assert.doesNotMatch(data.message,/alternatives|provisional|confirm packing/i);
    assert.equal(data.facts.placed,14);
    assert.equal(data.groups,'');
  }
});
test('editing the main size keeps separate bundles in their original packing order',()=>{
  const api=quote();
  const {roots}=require('./size-fixture.cjs');
  const stock=core.indexLots([{...roots,name:'Roots'}]);
  const state=core.restoreDraft(JSON.stringify({containers:[core.standard()],lots:[
    {id:'drive-K5080',qty:3,needs:[300,190],otherUse:[[2,2],[3,3]]}
  ]}));
  const first=core.planShipment(state,stock);
  core.rememberPlacements(state,first.plans);
  const item=state.lots[0];
  item.packingSize=item.needs.slice(0,2);
  for(const needs of [[295,180],null]){
    item.needs=needs;
    for(const compact of [false,true]){
      const url=new URL(api.link(state,true,compact?stock:null));
      const restored=api.read(url.hash.slice(6),stock);
      const shipment=core.planSavedShipment(restored,stock);
      const packed=s=>s.selected.get(item.id).map(u=>[u.ref,u.slabs]);
      assert.deepEqual(packed(shipment),packed(first));
      const report=core.loadFacts(restored,shipment,stock);
      assert.equal(report.otherUse,20);
      assert.equal(report.matched,needs?4:0);
      assert.equal(report.alternatives,0);
      // An empty load drops saved placements. Repacking must still preserve
      // the marked sources even if the new size ranks them ahead of others.
      restored.containers[0].limit=100;
      const pending=core.planShipment(restored,stock);
      core.rememberPlacements(restored,pending.plans);
      assert.equal(restored.placements.length,0);
      restored.containers[0].limit=null;
      const repacked=core.planShipment(restored,stock);
      assert.deepEqual(packed(repacked),packed(first));
      assert.equal(core.loadFacts(restored,repacked,stock).otherUse,20);
    }
  }
});
test('previous plan links still open and damaged data cannot create a phantom load',()=>{
  const api = quote();
  const state = {containers:[core.standard()],lots:[{id:'drive-B',qty:1}]};
  const legacy = encodeURIComponent(JSON.stringify(state));
  assert.deepEqual(api.read(legacy),core.restoreDraft(JSON.stringify(state)));
  for (const raw of ['b1.***','b1.e30','%00','%']) assert.deepEqual(api.read(raw),core.restoreDraft());
});

test('stock per lot and selected quantity stay distinct in copied quotes',()=>{
  const state={containers:[core.standard()],lots:[{id:'drive-A',qty:1,needs:[300,170,15,25]}]};
  const shipment=core.planShipment(state,products);
  const data=quote().describe({state,shipment,products});
  assert.match(data.details,/Matching stock per lot 15–25 slabs/);
  assert.match(data.details,/KA · 1 estimated bundle · 10 slabs planned/);
  assert.equal(data.total,'1 container · 1 bundle · 10 slabs');
  assert.match(core.describeNeeds([300,170,15],true),/Lot başına uygun stok ≥ 15 plaka/);
});

test('a pending lot stays out of the weight, slab, bundle and container totals',()=>{
  const api = quote();
  const state = {
    containers:[{type:'20',limit:3400,securing:120}],
    lots:[{id:'drive-A',qty:1},{id:'drive-B',qty:1}],
  };
  const shipment = core.planShipment(state,products);
  const data = api.describe({state,shipment,products});
  assert.equal(data.total,'1 container · 1 bundle · 10 slabs');
  assert.equal(data.area,'54.25 m²');
  assert.equal(data.weight,'3,238 kg');
  assert.equal(data.frameNote,'Includes 80 kg of frames and 120 kg for securing');
  assert.equal(data.review.length,1);
  assert.match(data.message,/Stone A · KA · 1 estimated bundle · 10 slabs/);
  assert.match(data.message,/Pending review \(excluded from load totals\)\nStone B · Block KB · 1 estimated bundle/);
  assert.equal(data.message,data.details);
  assert.match(data.details,/Pending review \(excluded from load totals\)\n.*Block KB/);
  assert.equal(data.visual,api.link(state,true,products));
  assert.equal(quote('file:///test/plan.html').describe({state,shipment,products}).visual,'');
});

const fixture = core.indexLots(['K6163','K6235','K5955'].map((code,i)=>({
  name:'Stone '+i, code, folderId:'a-long-folder-identity-number-'+i, pcs:20,
  lines:[{pcs:20,widthCm:175,heightCm:310,sqm:108.5}],
})));

function loadPlan(state,products) {
  const shipment = core.planShipment(state,products);
  core.rememberPlacements(state,shipment.plans);
  return {state,products,shipment};
}

function openLink(api,link,products) {
  return api.read(new URL(link).hash.slice(6),products);
}

test('the normal six-bundle request shows each block once with a compact visual link',()=>{
  const api = quote('https://inventory.lucramarble.com/beta/?add=unrelated&view=quote');
  const state = {containers:[core.standard()],lots:[...fixture.keys()].map(id=>({id,qty:2}))};
  const input = loadPlan(state,fixture);
  const data = api.describe(input);
  assert.equal(data.frameNote,'Includes 480 kg of frames');
  assert.equal(data.message,[
    'Hello Lucra, could you confirm pricing and availability?',
    'Estimated load · 1 container · 6 bundles · 60 slabs · 325.5 m² · 18,708 kg',
    ...['K6163','K6235','K5955'].map((code,i)=>'Stone '+i+' · '+code+' · 2 estimated bundles · 20 slabs · 108.5 m²'),
  ].join('\n'));
  assert.equal(data.body,data.message+'\n\nVisual container plan\n'+data.visual);
  assert.ok(data.attached);
  assert.match(data.visual,/\/beta\/#plan=q2\./);
  assert.ok(data.visual.length<=89); // At most two separators and seven stock-stamp digits beyond the original 80.
  assert.ok(!data.visual.includes('drive-'));
  const reordered = new Map([...fixture].reverse());
  assert.deepEqual(openLink(api,data.visual,reordered),core.restoreDraft(JSON.stringify(state)));
  assert.match(api.link(state,false,fixture),/\/beta\/#plan=b2\./);
  const local = quote('file:///local/index.html').describe(input);
  assert.equal(local.body,local.message);
  assert.ok(!local.attached);
});

test('shared plans detect selected stock edits, ignore unrelated changes and identify older links',()=>{
  const api=quote();
  const [id,other]=fixture.keys();
  for(const enquiries of [[],[{id:other,slabs:2,needs:[300,170]}]]){
    const state={containers:[core.standard()],lots:[{id,qty:1}],enquiries};
    loadPlan(state,fixture);
    const raw=new URL(api.link(state,true,fixture)).hash.slice(6);
    const stock=structuredClone(fixture);
    const status=()=>api.stockReview(raw,api.read(raw,stock),stock);
    assert.equal(status(),'');
    stock.get(id).images=['new photo'];
    stock.get([...fixture.keys()][2]).pcs=1;
    assert.equal(status(),'');
    stock.get(id).lines[0].widthCm=135;
    assert.equal(status(),'changed');
    stock.get(id).lines[0].widthCm=175;
    stock.get(id).reserved=true;
    assert.equal(status(),'changed');
    const old=new URL(api.link(state,true)).hash.slice(6);
    assert.equal(api.stockReview(old,api.read(old,stock),stock),'legacy');
  }
});

test('one project area is shared across matching lots and only eligible placed bundles contribute',()=>{
  const api=quote();
  const needs=[null,null,null,null,null,null,null,100];
  const stock=structuredClone(fixture);
  const [a,b]=[...stock.keys()];
  for(const lot of stock.values())lot.sqm=108.5;
  const state={containers:[core.standard()],lots:[{id:a,qty:1,needs},{id:b,qty:1,needs}]};
  const describe=()=>api.describe(loadPlan(state,stock));
  assert.match(describe().message,/108.5 of 100 m² planned/);
  assert.doesNotMatch(describe().body,/m² short/);
  core.setOtherUse(state.lots[1],[[1,1]]);
  assert.match(describe().body,/54.25 of 100 m² planned · 45.75 m² short/);
  core.setOtherUse(state.lots[1],[]);
  stock.get(b).reserved=true;
  state.lots[1].includeReserved=true;
  assert.match(describe().message,/45.75 m² short/);
  stock.get(b).reserved=false;
  state.lots[1].needs=needs.slice(0,7).concat(90);
  assert.equal(describe().progress.length,2);
  assert.match(describe().message,/54.25 of 90 m² planned · 35.75 m² short/);
  assert.match(describe().message,/54.25 of 100 m² planned · 45.75 m² short/);
  const goal=core.areaProgress(state,[])[0];
  assert.equal(goal.planned,0);
  assert.equal(goal.shortfall,100);
});

test('a split block is counted once and its original container assignments survive',()=>{
  const api=quote();
  const state = {containers:[core.standard(),{type:'40',limit:19000.5,securing:130}],
    lots:[{id:'drive-A',qty:2,adjustments:[{slot:2,source:2,slabs:7}],includeReserved:true}],
    placements:[{lotId:'drive-A',number:2,source:2,container:1}]};
  const input = loadPlan(state,products);
  const data = api.describe(input);
  assert.match(data.message,/2 containers · 2 bundles · 17 slabs/);
  assert.equal(data.message.split('\n').at(-1),'Stone A · KA · 2 estimated bundles · 17 slabs · 92.23 m² · Reduced bundle · Repacking required');
  assert.equal(data.message.match(/Stone A/g).length,1);
  assert.equal(data.loads[1].title,'Container 2 · 40 ft');
  assert.match(data.details,/Reduced bundle/);
  const decoded = openLink(api,data.visual,products);
  assert.deepEqual(decoded,core.restoreDraft(JSON.stringify(state)));
  assert.deepEqual(core.planSavedShipment(decoded,products).plans.map(p=>p.units[0].slabs),[10,7]);
});

test('unavailable, ambiguous, or damaged compact links never silently select a different lot',()=>{
  const api=quote();
  const original = 'drive-abc-unique';
  const replacement = 'drive-def-unique';
  const source = new Map([[original,{}]]);
  const state={containers:[core.standard()],lots:[{id:original,qty:1}],placements:[]};
  const link=api.link(state,true,source);
  const both=new Map([[original,{}],[replacement,{}]]);
  for (const records of [new Map(),both,new Map([[replacement,{}]])]) {
    assert.deepEqual(openLink(api,link,records),core.restoreDraft());
  }
  for (const damaged of [link.slice(0,-1),link.replace('unique2','unique4'),link.replace('q2.','b2.')]) {
    assert.deepEqual(openLink(api,damaged,source),core.restoreDraft());
  }
  const fullLink=api.link(state,true,both);
  assert.match(fullLink,/\?view=quote#plan=b1\./);
  assert.deepEqual(openLink(api,fullLink,both),core.restoreDraft(JSON.stringify(state)));
});

test('custom order, empty containers, large source numbers and implicit quantities stay lossless',()=>{
  const api=quote();
  const state={containers:[core.standard(),core.standard(),core.standard()],
    lots:[{id:'drive-A',qty:42},{id:'drive-B',qty:null,includeReserved:true}],
    placements:[{lotId:'drive-B',number:2,source:2,container:0},{lotId:'drive-A',number:1,source:40,container:2}]};
  const link=api.link(state,false,products);
  assert.match(link,/#plan=b2\./);
  assert.deepEqual(openLink(api,link,products),core.restoreDraft(JSON.stringify(state)));
});

test('very large requests switch to a complete handoff, never a truncated URL',()=>{
  const api=quote();
  const state={containers:[core.standard()],lots:[{id:'drive-A',qty:1}]};
  const input=loadPlan(state,products);
  state.containers=Array.from({length:100},()=>({type:'40',limit:19000,securing:300}));
  const data=api.describe(input);
  assert.ok(data.visual.length>1750);
  assert.equal(data.attached,false);
  assert.ok(encodeURIComponent(data.body).length<=1750);
  assert.doesNotMatch(data.body,/https:/);
  assert.match(data.body,/Stone A · KA · 1 estimated bundle/);
  assert.ok(data.full.endsWith(data.visual));
  assert.match(data.body,/separately/);
});

test('accepted allocations and unfilled demand survive compact, fallback and quote links without doubling totals',()=>{
  const api=quote();
  const {preview}=require('../ui/container-proposals.js');
  const state=core.restoreDraft();
  const proposed=preview({state,shipment:core.planShipment(state,products),products,base:'drive-A',target:50});
  const input={state:proposed.state,shipment:proposed.shipment,products};
  const data=api.describe(input);
  assert.match(data.message,/40 slabs/);
  assert.match(data.message,/50 slabs requested · KA · 20 estimated · KB · 20 estimated · 10 unfilled/);
  assert.equal(data.facts.placed,40);
  for(const url of [api.link(input.state,false,products),api.link(input.state,false),data.visual]){
    const restored=openLink(api,url,products);
    assert.deepEqual(restored.splits,input.state.splits);
    assert.deepEqual(core.splitFacts(restored,core.planSavedShipment(restored,products),products),
      core.splitFacts(input.state,input.shipment,products));
  }
});
