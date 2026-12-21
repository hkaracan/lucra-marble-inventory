const assert = require('node:assert/strict');
const test = require('node:test');
const { createIndex } = require('../ui/inventory-search.js');

const tundra = {name:'Tundra Grey', code:'K6136'};
const brushed = {name:'Tundra Grey Brushed', code:'K900'};
const cafe = {name:'Café Amore', code:'K6058'};
const nimbus = {name:'Nimbus White Veincut', code:'K6169'};
const appennino = {name:'Appennino River', code:'K6434'};
const longer = {name:'Longer block', code:'K64340'};
const terrazzo = {name:'Brown Terazzo', code:'L1016'};
const records = [tundra, brushed, cafe, nimbus, appennino, longer, terrazzo];
const index = createIndex(records, [
  ['Brown Terazzo', 'Brown Terrazzo'],
  ['Appennino River', 'Apennino River'],
]);

test('numeric blocks and split Bluetta bundles work in material, block and container searches', () => {
  const lots = ['7446','5508','5062 (1-2. Bandıl)','5062 (3-4-5. Bandıl)','M6984 (3. Bandıl)','M6984 (4-5. Bandıl)']
    .map(code=>({name:'Bluetta Iceberg',code,blockNumber:code.split(' ')[0]}));
  const onyx = {name:'Onyx 5508',code:'K5508'};
  for(const options of [{},{facets:()=>({})}]){
    const search=createIndex([...lots,onyx],[],options);
    for(const [query,expected] of [
      ['Bluetta Iceberg',lots],['7446',[lots[0]]],['Bluetta Iceberg 7446',[lots[0]]],
      ['5508',[lots[1]]],['K5508',[onyx]],['Onyx 5508',[onyx]],
      ['5062',lots.slice(2,4)],['M 6984',lots.slice(4)],['6984',lots.slice(4)],
      ['Bluetta Iceberg · M6984 (3. Bandıl)',[lots[4]]]
    ])assert.deepEqual(search.match(query).products,expected,query);
  }
});

test('matches case, accents, Grey or Gray, Vein Cut and configured aliases', () => {
  assert.deepEqual(index.match('tundra GRAY').products, [tundra, brushed]);
  assert.deepEqual(index.match('CAFE amore').products, [cafe]);
  assert.deepEqual(index.match('nimbus white Vein Cut').products, [nimbus]);
  assert.deepEqual(index.match('Apennino River').products, [appennino]);
  assert.deepEqual(index.match('Brown Terrazzo').products, [terrazzo]);
});

test('prefers exact full blocks and accepts spaced or unique numeric block numbers', () => {
  for (const query of ['K6434', 'k 6434', '6434', 'Appennino River K 6434']) {
    assert.deepEqual(index.match(query).products, [appennino]);
  }
  assert.deepEqual(index.match('K643').products, [appennino, longer]);
  const duplicateDigits = {name:'Another material', code:'L6434'};
  const duplicated = createIndex([...records, duplicateDigits]);
  assert.deepEqual(duplicated.match('6434'), {products:[], ambiguousCode:true});
  assert.deepEqual(duplicated.match('L 6434').products, [duplicateDigits]);
  assert.deepEqual(index.match('643').products, []);
});

test('suggests a nearby spelling without treating it as a direct match', () => {
  assert.deepEqual(index.match('Tundra Gery').products, []);
  assert.deepEqual(index.related('Tundra Gery', records), ['Tundra Grey', 'Tundra Grey Brushed']);
  assert.deepEqual(index.related('Tundra Gery', [brushed]), ['Tundra Grey Brushed']);
  for (const query of ['Red', 'Black Galaxy', '6494', 'Tundra Gray', '–']) {
    assert.deepEqual(index.related(query, records), []);
  }
  assert.deepEqual(index.match(' ').products, records);
  assert.deepEqual(index.match('–').products, []);
});

test('material names take priority over group terms, and group-only matches are identified', () => {
  const grouped = {name:'Tundra Light', groupName:'Tundra Grey', code:'K6139'};
  const groupOnly = {name:'Bianco', groupName:'White Collection', code:'L1011'};
  const search = createIndex([tundra, grouped, groupOnly]);
  assert.deepEqual(search.match('Tundra Gray').products, [tundra]);
  assert.deepEqual(search.match('White Collection'), {products:[groupOnly], ambiguousCode:false, groupOnly:true});
});

test('keeps numeric words in catalogue names and still joins spaced block codes', () => {
  const onyx = {name:'Onyx 5508', code:'K5508'};
  const terra = {name:'Bronz Terra 2053', code:'—'};
  const search = createIndex([onyx, terra]);
  for (const query of ['Onyx 5508', 'Onyx 55', 'Onyx 5508 K 5508', 'K 5508', '5508']) {
    assert.deepEqual(search.match(query).products, [onyx], query);
  }
  assert.deepEqual(search.match('Bronz Terra 2053').products, [terra]);
  assert.deepEqual(search.match('Terra 2053').products, [terra]);
  assert.deepEqual(search.match('K 2053').products, []);
});
