const test=require('node:test');
const assert=require('node:assert/strict');
const {createIndex,matchesColours}=require('../ui/inventory-search.js');
const metadata=require('../ui/lot-metadata.js');
const config=require('../ui/material-categories.js');
const materials=require('../ui/material-resolution.js').resolver(config);
const {sizeMatch}=require('../ui/sizing.js');
const product=(name,code,baseColour,finish='Honed',veinColours=[])=>({
  name,code,baseColour,veinColours,materialCategory:materials.category({name}),finish
});
const tundra=product('Tundra Grey','K6136','Grey');
const golden=product('Golden Roots','K5080','Grey');
const jupiter=product('Jupiter Marble','K6127',null);
const red=product('Red Jasper','L1010','Red','Leather');
const black=product('Alexander Black','K4987','Black','Polished',['White']);
const dolomite=product('Bianco Dolomite','K4210','White','Bookmatched');
const inventory=[tundra,golden,jupiter,red,black,dolomite];
const options={categories:config.categories,colours:metadata.colours,colourAliases:{gri:'Grey',siyah:'Black',beyaz:'White'},
  finishes:['Honed','Leather','Polished'],facets:p=>({surfaceFilter:[p.finish],bookmatchFilter:p.finish==='Bookmatched'?['bookmatched']:[]})};
const index=createIndex(inventory,[],options);
test('combined queries keep names intact, including a literal category or colour',()=>{
  for(const q of ['Tundra Grey','Tundra Gray','K 6136','6136','K6136 Tundra Grey',
      'Tundra Grey K6136','honed tundra grey','tundra grey honed','K6136 gri','K6136 gray']){
    assert.deepEqual(index.match(q).products,[tundra],q);
  }
  assert.deepEqual(index.match('marble').products,[tundra,golden,jupiter,red,black]);
  assert.deepEqual(index.match('Jupiter Marble').products,[jupiter]);
  assert.deepEqual(index.match('honed grey marble').products,[tundra,golden]);
  assert.deepEqual(index.match('beyaz dolomite bookmatched').products,[dolomite]);
  assert.deepEqual(index.match('siyah').products,[black]);
  assert.deepEqual(index.match('grey red').products,[tundra,golden,red]);
  assert.deepEqual(index.match('TuNd').products,[tundra]);
  const onyx=product('Onyx 5508','K5508',null);
  assert.deepEqual(createIndex([onyx],[],options).match('Onyx 55').products,[onyx]);
  assert.deepEqual(index.match('gold').products,[]);
  assert.equal(index.match('golden').products[0],golden);
  assert.equal(createIndex([...inventory,product('Double','L6136','Grey')],[],options).match('6136 grey').ambiguousCode,true);
});
test('typed colors include accents after base matches without duplicates',()=>{
  for(const q of ['white','beyaz','White white','WHITE']){
    const result=index.match(q);
    assert.deepEqual(result.products,[dolomite,black]);
    assert.deepEqual([...result.accentMatches],[black]);
  }
  assert.deepEqual(index.match('white marble polished').products,[]);
  assert.deepEqual(index.match('marble polished with white veins').products,[black]);
  assert.deepEqual(index.match('K4987 beyaz').products,[black]);
  assert.deepEqual(index.match('white honed').products,[]);
  assert.deepEqual(index.match('white black').products,[black,dolomite]);
  assert.equal(index.match('white black').accentMatches.size,0);
  assert.deepEqual(index.match('Alexander Black').products,[black]);
  assert.deepEqual(inventory,[tundra,golden,jupiter,red,black,dolomite]);
});
test('specific accent shades are searchable without broadening the base palette',()=>{
  const sample=metadata.apply([product('Lilac Extra','K3619',null)],[{
    verified:true,family:'Lilac Extra',baseColour:'White',veinColours:['Purple','Black']
  }]);
  assert.equal(metadata.colours.includes('Purple'),false);
  const search=createIndex(sample,[],options);
  assert.deepEqual(search.match('purple marble').products,sample);
  assert.deepEqual(search.match('purple white').products,sample);
  assert.deepEqual(search.match('black').products,sample);
  assert.equal(search.match('purple white').accentMatches.size,0);
});
test('approved palettes cover the material variants and protect full names from shade searches',()=>{
  const approved=require('../lot-tags.json');
  const names=['Silver Travertine Ham (Raw)','Tundra Grey Brushed','Nimbus White Veincut',
    'Velluto Onyx Cross Cut','Lifora Onyx Veincut','Euromosa Garden Production',
    'Onyx 5508','Bronz Terra 2053','Golden Roots','Giallo Siena Dolomite'];
  const lots=metadata.apply(names.map(name=>product(name,'',null)),approved,materials.family);
  assert.deepEqual(lots.map(p=>p.baseColour),['Grey','Grey','White','Beige','Beige','White','White','Brown','Grey','Gold']);
  const search=createIndex(lots,[],{...options,family:materials.family});
  assert.deepEqual(search.match('Silver Travertine').products,[lots[0]]);
  assert.deepEqual(search.match('silver').products,[lots[1]]);
  assert.deepEqual(search.match('gold').products,[lots[9],lots[8]]);
});
test('approved Bluetta and Aqua Terra palettes match by family, with base hits first',()=>{
  const [first,split,aqua,giallo,other,child]=metadata.apply([
    {groupName:'BLUETTA ICEBERG',folderName:'01 - 7446'},
    {groupName:'Bluetta Iceberg',folderName:'33 - M6984 (1-2. Bandıl)'},
    {folderName:'Aqua Terra K6412'},
    {folderName:'Giallo Siena Dolomite K1442'},
    {groupName:'Unmapped group',folderName:'01 - 7446'},
    {groupName:'Bluetta Iceberg',folderName:'Aqua Terra K6412'}
  ],require('../lot-tags.json'),materials.family);
  for(const lot of [first,split]){
    assert.equal(lot.baseColour,'White');
    assert.deepEqual(new Set(lot.veinColours),new Set(['Grey','Charcoal','Gold']));
  }
  assert.equal(other.baseColour,null);
  for(const lot of [aqua,child]){
    assert.equal(lot.baseColour,'Grey');
    assert.deepEqual(new Set(lot.veinColours),new Set(['Beige','Brown','Charcoal']));
  }
  const search=createIndex([first,split,aqua,giallo],[],{...options,family:materials.family});
  assert.deepEqual(search.match('grey').products,[aqua,first,split]);
  assert.deepEqual(search.match('gold').products,[giallo,first,split]);
  assert.deepEqual(search.match('charcoal').products,[first,split,aqua]);
  assert.deepEqual(search.match('Bluetta Iceberg white').products,[first,split]);
  assert.deepEqual(search.match('Aqua Terra beige').products,[aqua]);
  assert.deepEqual(search.match('Aqua Terra brown').products,[aqua]);
  assert.deepEqual(search.match('Bluetta Iceberg brown').products,[]);
});
test('manual swatches retain base-only filtering and name cues are kept separate',()=>{
  assert.equal(matchesColours(black,['White']),false);
  assert.equal(matchesColours(black,['White'],true),true);
  assert.equal(matchesColours(tundra,['Red']),false);
  const unclassified=product('Tundra Grey','K2200',null);
  const bare=createIndex([unclassified],[],options);
  assert.deepEqual(bare.match('grey').products,[]);
  assert.deepEqual(bare.match('Tundra Grey honed').products,[unclassified]);
  assert.deepEqual(bare.match('K2200').products,[unclassified]);
});
test('unverified names stay separate from colour matches and respect other search terms',()=>{
  const untagged=product('Tundra Grey','K8877',null);
  const white=product('Nimbus White','K8000',null);
  const names=createIndex([untagged,white,product('Greywacke','K1001',null)],[],options);
  for (const query of ['gray','grey marble honed','gri K8877','k 8877 grey']){
    assert.deepEqual(names.match(query).products,[]);
    assert.deepEqual(names.match(query).nameMatches,[untagged]);
  }
  assert.deepEqual(names.match('white grey').nameMatches,[untagged,white]);
  assert.equal(names.match('grey leather').nameMatches,undefined);
  assert.equal(names.match('grey dolomite').nameMatches,undefined);
  assert.equal(createIndex([product('Grey Pearl','K123','Beige')],[],options).match('grey').nameMatches,undefined);
  const mixed=createIndex([tundra,untagged],[],options).match('grey');
  assert.deepEqual(mixed.products,[tundra]);
  assert.equal(mixed.nameMatches,undefined);
});
test('verified family defaults and lot corrections win over opt-in folder words, preserving ambiguous old tags',()=>{
  const records=[
    {folderName:'Tundra Grey K900',folderId:'a'},
    {folderName:'Tundra Grey K901',folderId:'b',stableFolderId:'old'},
    {folderName:'Grey Ice K100',folderId:'c'},
    {folderName:'Grey Hill K222',folderId:'d'},
    {folderName:'Grey White K223',folderId:'e'},
    {folderName:'Grey Cloud K123',folderId:'f',colourTags:['Grey','White']},
    {folderName:'Golden Roots K456',folderId:'g'},
  ];
  const rules=[
    {verified:true,family:'Tundra Grey',baseColour:'Beige',veinColours:['Grey']},
    {verified:true,id:'old',baseColour:'Black',veinColours:['White']},
    {verified:true,folderColour:'Grey',excludeFamilies:['Grey Hill']},
  ];
  assert.deepEqual(metadata.apply(records,[]).map(p=>p.baseColour),records.map(()=>null));
  const lots=metadata.apply(records,rules,materials.family);
  assert.deepEqual(lots.map(p=>p.baseColour),['Beige','Black','Grey',null,null,null,null]);
  assert.deepEqual(lots[1].veinColours,['White']);
  assert.deepEqual(lots[5].colourTags,['White','Grey']);
  for(const bad of [{baseColour:'Ivory'},{veinColours:['White']},{baseColour:'Grey',veinColours:['Navy']},
    {family:'',baseColour:'Grey'},{baseColour:'Grey',verified:false}]){
    assert.throws(()=>metadata.validate([{verified:true,id:'a',...bad}]));
  }
  assert.throws(()=>metadata.validate([{verified:true,folderColour:'Grey'}]));
  assert.throws(()=>metadata.validate([rules[0],rules[0]]));
});
test('legacy stock respects child folders and unresolved conflicts',()=>{
  for(const [folderName,key] of [
    ['Reserved Tundra Grey K6155','marble'],['Tundra Grey K900 Brushed','marble'],
    ['Sunset Dlomite K3561','dolomite'],['Karmania Traonyx','traonyx'],['Nordic Ice K3490','marble'],
    ['Onyx 5508','onyx'],['Reserved Jupiter Marble K6127','marble'],['Star Galaxy K2702','marble'],
    ['Bronz Terra 2053','marble'],['Ceppo Sicilia K6593','marble'],['Violet K5905','marble'],
    ['Mandorlato K6086','marble'],['Reserved Marine Grey K6202','marble'],['Unconfirmed Galaxy K2702','marble'],
    ['Euromosa Garden Production','marble'],['Blue Traonyx Marble K888','traonyx'],['Tundra Grey Light K6163','marble']]){
    assert.equal(materials.category({name:'Onyx',groupName:'Flinders White',folderName}),key,folderName);
  }
});
const row=(widthCm,heightCm,pcs)=>({widthCm,heightCm,pcs});
const lot={pcs:24,lines:[row(295,180,10),row(185,298,10),row(300,190,4)]};
test('same-row matching with rotation, exact boundaries, single dimensions and clearing',()=>{
  for(const [a,b] of [[300,190],[190,300],[300,0],[0,300]]){
    const partial=sizeMatch(lot,a,b,10);
    assert.equal(partial.count,4);
    assert.equal(partial.full,false);
    assert.equal(partial.partial,true);
    assert.equal(sizeMatch(lot,a,b,4,4).full,true);
    assert.equal(sizeMatch(lot,a,b,4,3).full,false);
  }
  assert.equal(sizeMatch(lot,298,185).count,14);
  assert.equal(sizeMatch(lot,0,0,24,24).full,true);
  assert.equal(sizeMatch({pcs:2,lines:[row(300,180,1),row(290,190,1)]},300,190).full,false);
  assert.equal(lot.pcs,24);
});
test('missing measurements cannot establish an upper bound or a quantity from photos',()=>{
  const missing={pcs:24,lines:[row(300,190,4),row(null,200,20)]};
  assert.equal(sizeMatch(missing,300,190,4).full,true);
  assert.equal(sizeMatch(missing,300,190,4).complete,false);
  assert.equal(sizeMatch(missing,300,190,4,10).full,false);
  assert.equal(sizeMatch({pcs:24,dimensions:['300 × 190 cm'],images:Array(24)},300,190).count,null);
  assert.equal(sizeMatch({lines:[row(300,190,null)]},300,190).partial,true);
  assert.equal(sizeMatch({pcs:3,lines:[row(300,190,4)]},300,190).count,null);
  assert.equal(sizeMatch({lines:[null]},300,190).count,null);
  assert.equal(sizeMatch({},300,190).full,false);
});

test('new names and legacy Other follow the same type rules as fresh imports',()=>{
  for(const {id,label} of config.categories){
    for(const name of ['New-'+label,'SOLD_'+label.toUpperCase()+'_Marble K1234','Marble '+label+' / '+label]){
      const item={name,materialCategory:'other'};
      assert.equal(materials.category(item),id,name);
      item.materialCategory=materials.category(item);
      const index=createIndex([item],[],options);
      assert.deepEqual(index.match(label).products,[item]);
      if(id!=='marble')assert.deepEqual(index.match('marble').products,[]);
    }
  }
  assert.equal(materials.category({name:'New family',materialCategory:'other'}),'marble');
  assert.equal(materials.category({name:'Onyxite'}),'marble');
  assert.equal(materials.category({name:'Onyx Travertine Marble'}),'other');
  assert.equal(materials.category({name:'New Traonyx',materialCategory:'onyx'}),'onyx');
});
