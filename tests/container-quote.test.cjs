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
  for (const module of ['container-display','container-quote']) {
    vm.runInNewContext(fs.readFileSync(require.resolve('../ui/'+module+'.js'),'utf8'), {
      window, document, URL, atob, btoa, basePageUrl:()=>href, location:new URL(href),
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

test('previous plan links still open and damaged data cannot create a phantom load',()=>{
  const api = quote();
  const state = {containers:[core.standard()],lots:[{id:'drive-B',qty:1}]};
  const legacy = encodeURIComponent(JSON.stringify(state));
  assert.deepEqual(api.read(legacy),core.restoreDraft(JSON.stringify(state)));
  for (const raw of ['b1.***','b1.e30','%00','%']) assert.deepEqual(api.read(raw),core.restoreDraft());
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
  assert.equal(data.review.length,1);
  assert.match(data.message,/Block KA.*10 slabs/);
  assert.match(data.message,/Pending review \(excluded from load totals\)\n.*Block KB/);
  assert.equal(data.visual,api.link(state,true));
  assert.equal(quote('file:///test/plan.html').describe({state,shipment,products}).visual,'');
});
