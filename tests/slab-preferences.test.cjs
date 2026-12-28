const test=require('node:test');
const assert=require('node:assert/strict');
const {reference,resolve,restore}=require('../ui/slab-preferences.js');
const slab={fileId:'a',type:'slab',slabNumber:'7',label:'7'};
const angle={...slab,fileId:'b'};
const extra={fileId:'detail',type:'extra',label:'Edge'};
test('only an identified slab has a slab key, independent of photo or view',()=>{
  assert.equal(reference(slab).id,reference(angle).id);
  assert.equal(reference({...slab,slabNumber:null}).id,'photo-a');
  assert.equal(reference({...extra,slabNumber:'7'}).id,'photo-detail');
  assert.equal(reference({...extra,fileId:''}),null);
  assert.equal(reference(null),null);
});
test('a reorder preserves references, replacement, renumbering, removal and sale require review',()=>{
  const refs=[reference(slab),reference(extra)];
  assert.deepEqual(resolve({images:[extra,slab]},refs).valid.map(r=>r.index),[1,0]);
  for(const lot of [null,{sold:true,images:[extra,slab]},{images:[angle]},{images:[{...slab,slabNumber:'8'}]}]){
    assert.deepEqual(resolve(lot,refs).stale,refs);
  }
});
test('stored choices deduplicate slab views within each stable lot, ignoring bad records',()=>{
  const a=reference(slab),b=reference(angle);
  const entries=restore(JSON.stringify([['lot1',{name:'First',refs:[a,b,{},null,reference(extra)]}],['lot2',{name:'Second',refs:[a]}]]));
  assert.deepEqual(entries.get('lot1').refs.map(r=>r.fileId),['b','detail']);
  assert.deepEqual(entries.get('lot2').refs,[a]);
  assert.equal(restore('bad').size,0);
});
