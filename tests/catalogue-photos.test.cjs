const test = require('node:test');
const assert = require('node:assert/strict');
const {groups,cardImages} = require('../ui/catalogue-photos.js');
const statistics = require('../ui/inventory-statistics.js');
const {reference} = require('../ui/slab-preferences.js');
const lot = (...names) => ({code:'K6533',images:[],extraImages:names.map((name,i)=>({fileId:'img'+i,name:name+'.jpg'}))});

test('recovers matching numbered series in numeric order, excluding detail and unrelated images', () => {
  const product = lot('K6533 - 10','K6533 - BM03','K6533 - 2','K5533 - 3','Size','Cover');
  const before = structuredClone(product);
  const {slabs,extras} = groups(product);
  assert.deepEqual(slabs.map(x=>x.seriesNumber),[2,10]);
  assert.deepEqual(extras.map(x=>x.fileId),['img1','img3','img4','img5']);
  assert.equal(statistics([product]).photos,2);
  assert.equal(reference({...slabs[0],type:'slab'}).id,'photo-img2');
  assert.deepEqual(product,before);
});

test('multiple views count as photos only and never change the listed quantities', () => {
  const p = lot('1 (1)','2 (1)','1 (2)','2 (2)','BOOKMATCH-1 (1)');
  p.pcs=1;
  const {slabs,extras}=groups(p);
  assert.deepEqual(slabs.map(x=>x.seriesNumber),[1,1,2,2]);
  assert.equal(extras.length,1);
  assert.equal(statistics([p,p]).photos,4);
  assert.equal(p.pcs,1);
  assert.equal(groups(lot('Bundle 1 ( 1 Dry )','Bundle 1 ( 1 Wet )','Bundle 2 ( 15 Dry )','Size 1')).slabs.length,3);
});

test('bundle and ambiguous photos stay navigable without becoming slab photos', () => {
  const p=lot('Bundle 1','Bundle 1_1','Bundle 2','K6533 - 1','Zoom 2');
  assert.equal(statistics([p]).photos,0);
  const images=groups(p).extras.map(image=>({...image,type:'extra'}));
  assert.deepEqual(cardImages({images}),images);
  const slab={fileId:'original',type:'slab'};
  assert.equal(cardImages({images:[slab,...images]}).length,6);
  const second={fileId:'second',type:'slab'};
  assert.deepEqual(cardImages({images:[slab,second,...images]}),[slab,second]);
  assert.deepEqual(cardImages({}),[]);
});

test('explicit feed classifications take priority over filename inference', () => {
  const p=lot('K6533 - 1','K6533 - 2');
  p.images=[{fileId:'original'}];
  assert.deepEqual(groups(p),{slabs:p.images,extras:p.extraImages});
  assert.equal(statistics([p]).photos,1);
});
