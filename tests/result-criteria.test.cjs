const assert=require('node:assert/strict');
const test=require('node:test');
const {createIndex}=require('../ui/inventory-search.js');
const {interpret,link,read,clean}=require('../ui/result-criteria.js');
const index=createIndex([
  {name:'Tundra Grey',code:'K6136'}, {name:'Onyx 5508',code:'M993'},
  {name:'Stone 3M',code:'A42'},{name:'Stone 200x110',code:'L104'}
]);
const parse=q=>interpret(q,index.protectedTerm);
test('explicit pairs inherit units, normalize rotation, decimals and mixed units',()=>{
  for(const q of ['Tundra Grey 300x180','180 × 300 cm Tundra Grey','Tundra Grey 3.0 x 1,8 m',
    'Tundra Grey 1800mm X 3 m','Tundra Grey 3m×180cm','3000 x 1800 mm Tundra Grey']){
    assert.deepEqual(parse(q),{query:'Tundra Grey',fields:{minSlabLength:'300',minSlabWidth:'180'}},q);
  }
  assert.deepEqual(parse('White marble 3m'),{query:'White marble',fields:{minSlabLength:'300',minSlabWidth:''}});
  assert.equal(parse('Beyaz mermer 3055mm').fields.minSlabLength,'305.5');
});
test('explicit slab counts and dimensions can be combined in either language',()=>{
  for(const q of ['Grey honed 50 slabs','50 slabs Grey honed','Grey 50 slabs honed']){
    assert.deepEqual(parse(q),{query:'Grey honed',fields:{minSlabs:'50'}});
  }
  for(const q of ['Gri honlu 3,0 m × 1,80 m 10 plaka','10 adet plaka Gri honlu 300X180']){
    assert.deepEqual(parse(q),{query:'Gri honlu',fields:{minSlabs:'10',minSlabLength:'300',minSlabWidth:'180'}},q);
  }
  assert.deepEqual(parse('1 slab'),{query:'',fields:{minSlabs:'1'}});
});
test('explicit project areas work alongside size and quantity suggestions',()=>{
  for(const q of ['Ceppo Beige 300 m²','300sqm Ceppo Beige','Ceppo Beige 300 m2','Ceppo Beige 300 metrekare']){
    assert.deepEqual(parse(q),{query:'Ceppo Beige',fields:{minFitArea:'300'}});
  }
  assert.equal(parse('Grey 2,5 m²').fields.minFitArea,'2.5');
  assert.deepEqual(parse('Grey 300×180 5 slabs 1000 sq ft'),{query:'Grey',fields:{
    minSlabLength:'300',minSlabWidth:'180',minSlabs:'5',minFitArea:'92.90304'}});
  assert.equal(parse('Grey 1000 ft²').fields.minFitArea,'92.90304');
});
test('area groups do not shrink large requests or change linear decimals',()=>{
  for(const q of ['3,000 sq ft','3 000 ft²','3,000.00 sq ft'])assert.equal(parse(q).fields.minFitArea,'278.70912');
  assert.equal(parse('1,000 m²').fields.minFitArea,'1000');
  assert.equal(parse('300,5 m²').fields.minFitArea,'300.5');
  assert.equal(parse('3,000 m').fields.minSlabLength,'300');
  const tr=require('../ui/measurements.js')(false,true);
  assert.equal(tr.areaInput('3.000'),'3000');
  assert.equal(tr.areaInput('3.200,50'),'3200.50');
  assert.equal(tr.areaInput('3,500'),'3.500');
});
test('codes, numeric names, ambiguous numbers and ranges remain text',()=>{
  for(const q of ['K 6136','K6136','6136','M 993 slabs','Onyx 5508','Onyx 5508 slabs','Stone 3M',
    'Stone 200x110','Grey 50','300x','0 sqm','10-50 sqm','50 m² 60 m²','max 200 ft²','3x2','0 cm','1.5 slabs','2 slabs 3 slabs',
    '3m 4m','300x180x2','20-40 slabs','max 50 slabs','-10 slabs','300 cm x 180 cm x 3 cm']){
    assert.equal(parse(q),null,q);
  }
  assert.equal(parse('K 6136 3m').query,'K 6136');
  assert.equal(parse('Onyx 5508 50 slabs').query,'Onyx 5508');
  assert.equal(parse('Stone 3M 300x180').query,'Stone 3M');
});
const allowed={category:['all','marble'],status:['all','available'],colours:['White','Grey'],
  sortSelect:['name','recommended'],surfaceFilter:['all','Honed'],thicknessFilter:['all'],
  patternFilter:['all','Linear'],intensityFilter:['all','Subtle'],packingFilter:['all','public'],mediaFilter:['all','video']};
const state={category:'marble',status:'available',colours:{choices:['White','Grey'],veins:true},
  fields:{minFitArea:'11.741',minArea:'13.05',maxArea:'500',minSlabs:'4',maxSlabs:'56',dimensionFilter:'190 × 290',
    sortSelect:'name',surfaceFilter:'Honed',thicknessFilter:'20',colourFilter:'all',patternFilter:'Linear',
    intensityFilter:'Subtle',packingFilter:'public',mediaFilter:'video',minSlabLength:'300',minSlabWidth:'175.5'}};
test('a results URL round trips the applied public criteria only, retaining the beta path',()=>{
  const base='https://example.test/beta/?title=PRIVATE&fit=ID&collection=ID&photo=ABC#plan=123';
  const url=link(base,{...state,privateTitle:'Secret',fields:{...state.fields,contact:'Private'}},'Gri & beyaz');
  assert.equal(url.pathname,'/beta/');
  assert.doesNotMatch(url.href,/private|secret|title|fit=|collection|photo|plan|contact/i);
  assert.deepEqual(read(url.searchParams,allowed),{...state,query:'Gri & beyaz'});
  assert.equal(clean(url).href,'https://example.test/beta/');
  assert.equal(clean(new URL(base)).href,base);
});
test('contact-like text stays private and invalid, duplicate and unknown versions recover safely',()=>{
  for(const q of ['buyer@example.test','+90 (555) 123 45 67','https://example.test','a'.repeat(181)]){
    assert.equal(link('https://example.test/',state,q),null);
  }
  assert.equal(link('https://example.test/',{...state,fields:{...state.fields,dimensionFilter:'Private title'}},''),null);
  assert.equal(link('https://example.test/',{...state,fields:{...state.fields,dimensionFilter:'555 555 5555'}},''),null);
  for(const bad of ['results=2','results=1&min=-3','results=1&min=1.2','results=1&colors=unknown',
    'results=1&stock=foo','results=1&q=a&q=b','results=1&finish=Bookmatched','results=1&width=NaN',
    'results=1&material=__proto__','results=1&sort=shared-order','results=1&packing=error']){
    assert.equal(read(new URLSearchParams(bad),allowed),null,bad);
  }
});
