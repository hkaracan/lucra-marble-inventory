const test=require('node:test');
const assert=require('node:assert/strict');
const m=require('../ui/lot-metadata.js');
const engine=require('../ui/inventory-search.js');
const s=require('../ui/sizing.js');
const criteria=require('../ui/result-criteria.js');
const {groups,availableTotals}=require('../ui/stone-browser.js');
const assignments=require('../lot-tags.json');
const white=['Polar White','Calacatta Vintage','Arabescato Imperiale'];
const stock=m.apply([...white,'Alexander Black','Ceppo Beige','Golden Roots','Tundra Grey'].map((name,i)=>({
  name,code:['K6089','K6276','K6235','K4987','K5567','K5080','K6136'][i],
  materialCategory:'marble',reserved:i===3,finish:[0,2].includes(i)?'Polished':'Honed'
})),assignments);
const index=engine.createIndex(stock,[],{categories:[{id:'marble',label:'Marble'}],colours:m.colours,
  colourAliases:{altın:'Gold',beyaz:'White',bej:'Beige'},finishes:['Honed','Polished'],
  facets:p=>({surfaceFilter:[p.finish]})});
test('explicit base and vein roles are independent of word order and language',()=>{
  for(const q of ['White with gold veins','Altın damarlı beyaz mermer','white marble with gold accents'])
    assert.deepEqual(index.match(q).products.map(p=>p.name),white);
  assert.deepEqual(index.match('black marble with white veins').products,[stock[3]]);
  assert.deepEqual(index.match('Light beige marble for a bathroom').products,[stock[4]]);
  assert.deepEqual(index.match('Show me available polished white marble').products,[stock[0],stock[2]]);
  assert.deepEqual(index.match('White marble with subtle grey veins').products,[]);
  assert.deepEqual(index.match('Tundra Grey K 6136').products,[stock[6]]);
  for(const q of ['I need 200 m² of honed beige marble','En az 200 m² honlu bej mermer']){
    const r=criteria.interpret(q,index.protectedTerm);
    assert.equal(r.fields.minFitArea,'200');
    assert.deepEqual(index.match(r.query).products,[stock[4]]);
  }
  const r=criteria.interpret('10 slabs of grey marble from the same block, each at least 300 × 180 cm',index.protectedTerm);
  assert.deepEqual(r.fields,{minSlabs:'10',minSlabLength:'300',minSlabWidth:'180'});
  assert.deepEqual(index.match(r.query).products,stock.slice(5));
});
test('isolated visual traits match any value within a role and every selected role',()=>{
  const lot={...stock[0],patternTags:['Linear','Fine veins'],visualIntensity:'Subtle'};
  assert.ok(engine.visualMatch(lot,{accents:['Gold','Green'],patterns:['Cloudy','Linear'],intensities:['Moderate','Subtle']}));
  assert.ok(!engine.visualMatch(lot,{accents:['Gold'],intensities:['Moderate']}));
  assert.ok(!engine.visualMatch(stock[0],{patterns:['Linear']}));
});
test('requirements round trip the net value once and leave stock and weights alone',()=>{
  const gross=s.withAllowance([300,180,null,null,null,null,null,100],10);
  assert.deepEqual(gross.slice(7),[110,100,10]);
  assert.deepEqual(s.requirements(gross.map(String)),gross);
  assert.match(s.describe(gross),/100 m².*10%.*10 m².*110 m²/);
  for(const percent of [0,5,10,15,20])assert.equal(s.allowance(100,percent).target,100+percent);
  assert.equal(s.allowance(92.90304,10).target,102.193344);
  const lot={pcs:21,sqm:115.4,lines:[{pcs:20,widthCm:305,heightCm:180,sqm:109.8},{pcs:1,widthCm:280,heightCm:200,sqm:5.6}]};
  const fit=s.sizeMatch(lot,...gross);
  assert.equal(fit.count,20);assert.equal(fit.area,109.8);assert.ok(fit.area<gross[7]);
  assert.equal(s.allowance(99,10).target,108.9);
  assert.equal(s.requirements([0,0,0,null,null,null,null,99,100,10]).length,8);
});
test('stone totals exclude non-available lots and keep finishes and variants separate',()=>{
  const base={family:'Ceppo Beige',variant:'Ceppo Beige',finishes:['Honed'],pcs:5,sqm:27};
  const sets=groups([base,...['reserved','upcoming','sold','inProduction'].map(k=>({...base,[k]:true})),
    {...base,finishes:['Polished']},{...base,variant:'Ceppo Beige Veincut'}],p=>p);
  assert.equal(sets.length,3);
  assert.deepEqual(availableTotals(sets[0],s,[]),{available:1,slabs:5,area:27,partial:false});
});
test('applied queries keep the stone and single-block constraint without orphaned connectors',()=>{
  const parse=q=>criteria.interpret(q,index.protectedTerm).query;
  assert.equal(parse('10 slabs of grey marble from the same block, each at least 300 × 180 cm'),'grey marble from the same block');
  assert.equal(parse('Grey marble, at least 10 slabs, minimum 300 × 180 cm'),'Grey marble');
  assert.equal(parse('I need 200 m² of honed beige marble'),'honed beige marble');
  assert.equal(parse('En az 200 m² honlu bej mermer'),'honlu bej mermer');
  for(const q of ['beyaz üzeri altın damar','marble with gold veins on a white background'])
    assert.deepEqual(index.match(q).products.map(p=>p.name),white);
  assert.deepEqual(index.match(parse('White marble, 120 × 72 inches')).products.map(p=>p.name),white);
  assert.deepEqual(index.match(parse('Honed beige marble, 220 m²')).products,[stock[4]]);
});
test('public filters round trip both visual roles and a single net target',()=>{
  const fields={minFitArea:'200',waste:'10',dimensionFilter:'',sortSelect:'recommended'};
  const allowed={status:['all'],category:['all'],colours:m.colours,accents:m.accentColours,patterns:m.patterns,intensities:m.intensities,waste:true,sortSelect:['recommended']};
  for(const id of ['surfaceFilter','thicknessFilter','patternFilter','intensityFilter','mediaFilter','packingFilter']){
    fields[id]='all';allowed[id]=['all'];
  }
  const colours={choices:['White'],veins:false,accents:['Gold','Grey'],patterns:['Fine veins','Linear'],intensities:['Subtle']};
  const url=criteria.link('https://example.test/beta/',{category:'all',status:'all',fields,colours},'');
  const read=criteria.read(url.searchParams,allowed);
  assert.deepEqual(read.colours,colours);
  assert.equal(s.allowance(read.fields.minFitArea,read.fields.waste).target,220);
  url.searchParams.set('waste','13');
  assert.equal(criteria.read(url.searchParams,allowed),null);
});
test('numeric-only requirements, accent synonyms and interrupted vein descriptors',()=>{
  assert.equal(criteria.interpret('10 slabs, minimum 300 × 180 cm').query,'');
  assert.deepEqual(criteria.interpret('10 adet gri mermer plaka'),{query:'gri mermer',fields:{minSlabs:'10'}});
  assert.deepEqual(index.match('white with golden veins').products.map(p=>p.name),white);
  assert.deepEqual(index.match('Golden Roots').products,[stock[5]]);
  const sample=engine.createIndex([{...stock[0],patternTags:['Fine veins']},stock[1]],[],{
    colours:m.colours,facets:()=>({}),categories:[{id:'marble',label:'Marble'}]});
  assert.deepEqual(sample.match('white marble with fine gold veins').products.map(p=>p.code),['K6089']);
});
