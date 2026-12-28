const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const tags = require('../ui/lot-metadata.js');
const statistics = require('../ui/inventory-statistics.js');
const core = require('../ui/container-core.js');
const verified = (id, attributes) => ({ id, verified:true, ...attributes });
const production = verified('factory', {inProduction:true});
const sample = verified('stable', {colours:['Blue','White'],patterns:['Bold veins','Linear'],intensity:'Moderate'});

test('approved production record only changes the designated lot, including after migration', () => {
  const entries = [verified('production-id',{inProduction:true})];
  const [ready,work] = tags.apply([
    {name:'Euromosa Garden', code:'K5955', folderId:'stock-id'},
    {name:'Renamed lot', folderId:'new', stableFolderId:'production-id'}
  ],entries);
  assert.equal(tags.status(ready),'available');
  assert.equal(tags.status(work),'production');
  assert.equal(statistics([ready,work]).available,1);
});

test('assigns all verified attributes by stable ID, independently of name, order and availability', () => {
  const records = [{name:'Same',folderId:'new',stableFolderId:'stable',reserved:true},{name:'Same',folderId:'unrelated'}];
  const before = JSON.stringify(records);
  const [a,b] = tags.apply(records,[sample]);
  assert.deepEqual(a.colourTags,['White','Blue']);
  assert.deepEqual(a.patternTags,['Bold veins','Linear']);
  assert.equal(a.visualIntensity,'Moderate');
  assert.equal(tags.status(a),'reserved');
  assert.deepEqual(b.colourTags,[]);
  assert.equal(b.visualIntensity,null);
  assert.equal(JSON.stringify(records),before);
  assert.deepEqual(tags.apply(records.reverse(),[sample])[1],a);
  assert.deepEqual(tags.apply([records[1]],[{...sample,id:'new'}])[0].patternTags,[]);
});

test('untagged, unknown and ambiguous records stay browsable and never borrow a classification', () => {
  const items = [{folderId:'stable'},{folderId:'other',stableFolderId:'stable'},{name:'White Cloudy'},{}];
  for (const entries of [[],[sample],[production]]) {
    const result = tags.apply(items,entries);
    assert.equal(result.length,4);
    for (const lot of result) {
      assert.deepEqual(lot.patternTags,[]);
      assert.deepEqual(lot.colourTags,[]);
      assert.equal(tags.status(lot),'available');
    }
  }
  assert.deepEqual(tags.apply([{colourTags:[' White ','White',null]}],[])[0].colourTags,['White']);
});

test('rejects drafts, duplicate IDs, unknown choices, unsupported status changes and stray keys', () => {
  for(const entries of [null,{},[sample,sample],[null],[{}],...[
    {verified:false},{id:''},{id:'drive-stable'},{patterns:'Linear'},{colours:['Ivory']},
    {patterns:['Linear','Linear']},{intensity:'High'},{inProduction:false},{reserved:false},
    {status:'Available'},{color:['White']}
  ].map(edit=>[{...sample,...edit}])]) assert.throws(()=>tags.validate(entries));
  assert.throws(()=>tags.validate([verified('stable',{})]));
  assert.doesNotThrow(()=>tags.validate([]));
});

test('a reservation takes precedence. Production can be released without changing visual tags', () => {
  const entry={...sample,inProduction:true};
  const record={folderId:'stable'};
  const [reserved]=tags.apply([{...record,reserved:true}],[entry]);
  assert.equal(tags.status(reserved),'reserved');
  assert.equal(reserved.inProduction,false);
  const [ready]=tags.apply([record],[sample]);
  assert.equal(tags.status(ready),'available');
  assert.deepEqual(ready.colourTags,reserved.colourTags);
});

test('a production lot cannot enter a shipment even with packing data or an older saved plan', () => {
  const lot={folderId:'factory',pcs:12,sqm:60,lines:[{pcs:12,sqm:60,widthCm:250,heightCm:200}]};
  const [record]=tags.apply([lot],[production]);
  const id='drive-factory';
  const state=core.restoreDraft();
  const old=core.indexLots([lot]);
  const current=core.indexLots([record]);
  assert.deepEqual(core.bundlePlan(record),[]);
  assert.equal(core.setQuantity(state,id,current.get(id),1,true),false);
  assert.equal(core.setQuantity(state,id,old.get(id),1),true);
  const shipment=core.planSavedShipment(state,current);
  assert.equal(shipment.unplaced[0].reason,'In production');
  assert.ok(shipment.plans.every(plan=>!plan.units.length));
  assert.equal(state.lots.length,1);
});

test('the catalogue intersects all facets, includes secondary values and clears stale choices', () => {
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  function select() {
    const label={hidden:true};
    return {value:'all',options:[{value:'all'}],closest:()=>label,add(option){
      this.options.push(option);
      option.remove=()=>this.options.splice(this.options.indexOf(option),1);
    }};
  }
  const fields=Object.fromEntries(['surfaceFilter','bookmatchFilter','thicknessFilter','colourFilter','patternFilter','intensityFilter'].map(id=>[id,select()]));
  const context=vm.createContext({
    products:tags.apply([{folderId:'stable'},{folderId:'factory'}],[sample,production]),
    window:{LucraLotMetadata:tags},catalogueFacetFields:fields,Option:function(text,value){this.text=text;this.value=value},
    productSurfaceTypes:()=>[],verifiedSurfaceFinishes:new Set(),visualTagLabel:v=>v,soldFilter:{},upcomingFilter:{},productionFilter:{},currentFilter:'production'
  });
  context.scopedStock=()=>context.products;
  context.setCatalogStatusFilter=value=>{context.currentFilter=value};
  vm.runInContext(src.slice(src.indexOf('function verifiedThicknessMm('),src.indexOf('function restoredCatalogFilterValue(')),context);
  context.populateSurfaceFilter();
  assert.equal(fields.thicknessFilter.closest().hidden,true);
  assert.equal(context.productionFilter.hidden,false);
  assert.equal(context.upcomingFilter.hidden,true);
  fields.colourFilter.value='Blue';
  fields.patternFilter.value='Linear';
  fields.intensityFilter.value='Moderate';
  assert.deepEqual(context.products.filter(context.matchesCatalogueFacets),[context.products[0]]);
  fields.intensityFilter.value='Dramatic';
  assert.equal(context.products.filter(context.matchesCatalogueFacets).length,0);
  context.products=tags.apply([{folderId:'stable'},{folderId:'factory'}],[]);
  context.populateSurfaceFilter();
  assert.equal(context.currentFilter,'all');
  assert.equal(context.productionFilter.hidden,true);
  for(const key of ['colourFilter','patternFilter','intensityFilter']){
    assert.equal(fields[key].value,'all');
    assert.equal(fields[key].closest().hidden,true);
  }
  assert.equal(context.products.filter(context.matchesCatalogueFacets).length,2);
});

test('every catalogue sort keeps production last, even with higher counts and newer dates', () => {
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  const products=[
    {name:'A',inProduction:true,addedAt:'2026-12-18',pcs:200,sqm:999},
    {name:'B',reserved:true,addedAt:'2026-12-17'},
    {name:'C',pcs:50},{name:'D',addedAt:'2026-12-15',sqm:100},{name:'E',addedAt:'2026-12-16'},
  ];
  const context=vm.createContext({
    LucraUnits:require('../ui/measurements.js')(),products,sortSelect:{value:'recommended'},currentFilter:'all',sharedCollectionActive:false,
    search:{value:''},dimensionFilter:{value:''},minArea:{},maxArea:{},minSlabs:{},maxSlabs:{},
    packingFilter:{value:'all'},mediaFilter:{value:'all'},normalizeDimensionText:s=>s,numberFilterValue:()=>null,
    document:{getElementById:()=>null},catalogueFacetFields:{},colourState:()=>({choices:[],veins:false}),
    window:{LucraSizing:require('../ui/sizing.js'),LucraInventorySearch:require('../ui/inventory-search.js')},
    catalogueSearch:()=>({match:()=>({products})}),lotStatus:tags.status,matchesCatalogueFacets:()=>true,
    Date:class extends Date { static now(){return Date.parse('2026-12-18T12:00:00Z');} },t:key=>key,
  });
  vm.runInContext(src.slice(src.indexOf('const JUST_IN_WINDOW_DAYS'),src.indexOf('function freshnessBadgeMarkup('))+
    src.slice(src.indexOf('function catalogueChoices('),src.indexOf('function packingListSummary(')),context);
  const order=()=>context.filteredProducts().map(lot=>lot.name).join('');
  assert.equal(order(),'EDCBA');
  context.currentFilter='production';
  assert.equal(order(),'A');
  context.currentFilter='all';
  products.push({name:'F',inProduction:true,addedAt:'2025-01-01',pcs:10,sqm:12});
  for(const [mode,expected] of Object.entries({
    recommended:'EDCBAF',newest:'BEDCAF',oldest:'CDEBFA',name:'BCDEAF',slabs:'CBDEAF',area:'DBCEAF',
  })){
    context.sortSelect.value=mode;
    assert.equal(order(),expected,mode);
  }
  context.currentFilter='production';
  context.sortSelect.value='oldest';
  assert.equal(order(),'FA');
  products.push({name:'G',upcoming:true,addedAt:'2026-12-19',pcs:500,sqm:2000});
  context.currentFilter='all';
  for(const mode of ['recommended','newest','oldest','name','slabs','area']){
    context.sortSelect.value=mode;
    assert.match(order(),/G(AF|FA)$/,mode);
  }
  context.currentFilter='upcoming';
  assert.equal(order(),'G');
  context.currentFilter='available';
  assert.deepEqual([...order()].sort(),['C','D','E']);
});

test('material titles use consistent casing while block identifiers remain separate', () => {
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  const ctx=vm.createContext({});
  for(const fn of ['canonicalProductName','bluettaBlock']){
    const start=src.indexOf('function '+fn+'(');
    vm.runInContext(src.slice(start,src.indexOf('\n}',start)+2),ctx);
  }
  for(const [input,expected] of [
    ['  BIANCO  DOLOMITE ','Bianco Dolomite'],['Calacatta wave','Calacatta Wave'],
    ['bronz terra 2053','Bronz Terra 2053'],['CAFÉ ONYX (RAW)','Café Onyx (Raw)'],
    ['vein-CUT','Vein-Cut'],['SUNSET DLOMITE','Sunset Dolomite']
  ]) assert.equal(ctx.canonicalProductName(input),expected);
  const lot={groupName:'BLUETTA ICEBERG',folderName:'Z33 - M6984 (1-2. Bandıl)'};
  assert.deepEqual({...ctx.bluettaBlock(lot)},{name:'Bluetta Iceberg',blockNumber:'M6984',code:'M6984 (1-2. Bandıl)'});
});

test('Z positions are quote-only across syncs, even with complete packing data', () => {
  const lot=Object.freeze({name:'Z20',folderName:'Z20 - K4997',folderId:'same',pcs:12,sqm:60,
    lines:[{pcs:12,sqm:60,widthCm:250,heightCm:200}]});
  const [upcoming,lowercase,named,ordinary]=tags.apply([
    lot,{folderName:'z02 – 8869'},{folderName:'Zebra White K2015'},{folderName:'Onyx Z20'}
  ],[]);
  assert.deepEqual([upcoming,lowercase,named,ordinary].map(tags.status),['upcoming','upcoming','available','available']);
  assert.equal(statistics([upcoming,named]).available,1);
  const [stock]=tags.apply([{...upcoming,folderName:'20 - K4997'}],[]);
  assert.equal(tags.status(stock),'available');
  const state=core.restoreDraft(), key='drive-same', lots=core.indexLots([upcoming]);
  assert.deepEqual(core.bundlePlan(upcoming),[]);
  assert.equal(core.setQuantity(state,key,lots.get(key),1,true),false);
  assert.equal(core.setQuantity(state,key,core.indexLots([stock]).get(key),1),true);
  const shipment=core.planSavedShipment(state,lots);
  assert.equal(shipment.unplaced[0].reason,'Upcoming');
  assert.ok(shipment.plans.every(plan=>!plan.units.length));
  assert.equal(state.lots.length,1);
});

test('customer hold follows the material across syncs without changing sales inventory', () => {
  const source = {syncedAt:'2026-12-21T10:30:00Z', report:{bundles:6}, syncHistory:[{name:'Bluetta Iceberg'}], products:[
    {groupName:'BLUETTA ICEBERG',folderName:'Z01 - 7446',name:'Z01',folderId:'first'},
    {groupName:'Bluetta   Iceberg',folderName:'99 - NEW',reserved:true,folderId:'new'},
    {folderName:'Reserved Bluetta-Iceberg M6984',folderId:'third'},
    {name:'Bluetta Icebergs',folderId:'fourth'},
    {name:'Onyx 5508',code:'K5508',folderId:'keep'},
    {groupName:'Other material',folderName:'Z15 - 10000',folderId:'another'}
  ]};
  const before=JSON.stringify(source);
  const customer=tags.customerSnapshot(source);
  assert.deepEqual(customer,{syncedAt:source.syncedAt,products:source.products.slice(4)});
  assert.equal(JSON.stringify(source),before);
  assert.deepEqual(tags.customerSnapshot(customer),customer);
  assert.equal(tags.status(tags.apply(customer.products,[])[1]),'upcoming');
  assert.equal(tags.apply(source.products,[]).length,6);
  assert.equal(tags.onCustomerHold('Iceberg White'),false);
});

test('Sold matches a whole word in the lot name or folder even after a block code', () => {
  const source=Object.freeze({name:'SOLD - Rosso Levanto',folderId:'factory',reserved:true});
  const rows=tags.apply([source,{name:'Onyx 5508 (sold)'},{name:'Lilac',folderName:'Reserved Lilac K1234 - SoLd'},
    {name:'Z01',folderName:'Z01_7446_SOLD'},{name:'Unsold'},{name:'Solder'},{name:'Karma',groupName:'Sold'}],[production]);
  assert.deepEqual(rows.map(tags.status),['sold','sold','sold','sold','available','available','available']);
  assert.equal(rows[0].name,'Rosso Levanto');
  assert.equal(rows[1].name,'Onyx 5508');
  assert.ok(rows.slice(0,4).every(p=>!p.inProduction && !p.reserved && !p.upcoming));
  assert.equal(statistics(rows).available,3);
  assert.equal(source.name,'SOLD - Rosso Levanto');
  assert.equal(tags.status(tags.apply([{name:'Rosso Levanto',folderId:'factory'}],[production])[0]),'production');
});

test('a saved container flags a newly sold lot and keeps its other lots loadable', () => {
  const lot={name:'Amazonite',folderId:'one',pcs:12,sqm:60,lines:[{pcs:12,sqm:60,widthCm:250,heightCm:200}]};
  const other={...lot,folderId:'two',name:'Onyx'};
  const before=core.indexLots(tags.apply([lot,other],[]));
  const state=core.restoreDraft();
  for(const key of before.keys())assert.equal(core.setQuantity(state,key,before.get(key),1),true);
  const [sold,available]=tags.apply([{...lot,folderName:'SOLD Amazonite K6100'},other],[]);
  const lots=core.indexLots([sold,available]);
  assert.deepEqual(core.bundlePlan(sold),[]);
  assert.equal(core.setQuantity(core.restoreDraft(),'drive-one',lots.get('drive-one'),1,true),false);
  const plan=core.planSavedShipment(state,lots);
  assert.equal(plan.unplaced[0].reason,'Sold · awaiting loading');
  assert.deepEqual(plan.plans.flatMap(p=>p.units.map(u=>u.lotId)),['drive-two']);
  assert.equal(state.lots.length,2);
});
