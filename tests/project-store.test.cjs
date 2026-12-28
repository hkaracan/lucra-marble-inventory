const test=require('node:test');
const assert=require('node:assert/strict');
const {open,changes}=require('../ui/project-store.js');
const {randomUUID}=require('node:crypto');

function memory(){
  const values=new Map();
  return {
    values,
    getItem:key=>values.get(key)??null,
    setItem(key,value){
      if(key===this.full)throw new Error('Quota');
      values.set(key,String(value));
    },
    removeItem:key=>values.delete(key)
  };
}
const load=storage=>open(storage,'/beta/',randomUUID);
const list='lucraCustomerCollection', plan='lucra-container-plan-v1';
const original={list:'["drive-one"]',plan:'{"containers":[{"type":"20"}],"lots":[{"id":"drive-one","qty":2}]}'};

test('registering the original project in another tab preserves its bindings, switching blocks them',()=>{
  const db=memory(), a=load(db);
  a.setItem(list,original.list);
  const b=load(db);
  a.setItem(plan,original.plan);
  assert.deepEqual(b.collect(),original);
  b.create('Another project');
  assert.throws(()=>a.setItem(list,'[]'));
  assert.equal(db.getItem(list),original.list);
});

test('migrate once before editing, keep the first exact recovery copy and isolate project fields',()=>{
  const db=memory();
  db.setItem(list,original.list);
  db.setItem(plan,original.plan);
  const first=load(db);
  assert.deepEqual(first.recover(),original);
  first.setItem(first.keys.list,'[]');
  assert.deepEqual(load(db).recover(),original);
  first.rename('Site A');
  first.create('Site B');
  const second=load(db);
  assert.equal(second.item.name,'Site B');
  assert.deepEqual(second.collect(),{});
  for(const key of Object.keys(first.keys))assert.notEqual(first.keys[key],second.keys[key]);
  second.setItem(second.keys.plan,'new');
  assert.equal(db.getItem(plan),original.plan);
  assert.throws(()=>first.setItem(first.keys.list,'overwrite from stale tab'));
  assert.equal(db.getItem(list),'[]');
  second.create('Recovered',second.recover());
  assert.deepEqual(load(db).collect(),original);
  assert.equal(db.getItem(second.keys.plan),'new');
});

test('quota, failed verification and denied storage never destroy or switch the original draft',()=>{
  for(const rule of ['lucraProjectRecovery.v1','lucraProjects.v1','silent']){
    const db=memory();
    db.setItem(list,original.list);
    db.full=rule;
    if(rule==='silent')db.setItem=()=>{};
    const tab=load(db);
    assert.ok(tab.blocked);
    assert.throws(()=>tab.create('Site'));
    assert.throws(()=>tab.setItem(list,'[]'));
    assert.equal(db.getItem(list),original.list);
    assert.equal(db.getItem('lucraProjects.v1'),null);
    db.full=null;
    if(rule!=='silent')assert.deepEqual(load(db).recover(),{list:original.list});
  }
  assert.ok(load(undefined).blocked);
  const bad=memory();
  bad.setItem('lucraProjects.v1','{"version":2}');
  assert.ok(load(bad).blocked);
  assert.equal(bad.getItem('lucraProjects.v1'),'{"version":2}');
});

test('duplicate import has a new ID, failed copy rolls back, deletion is undoable across reload',()=>{
  const db=memory();
  const a=load(db);
  a.create('One',original);
  const b=load(db);
  const saved=[...db.values];
  db.full='lucraProjects.v1';
  assert.throws(()=>b.create('Failed',original));
  assert.deepEqual([...db.values],saved);
  db.full=null;
  b.create('Two',original);
  const c=load(db);
  assert.notEqual(c.item.id,b.item.id);
  c.setItem(c.keys.list,'[]');
  const deletedId=c.item.id;
  c.remove();
  const d=load(db);
  assert.equal(d.data.removed.name,'Two');
  assert.equal(db.getItem(b.keys.list),original.list);
  d.undo();
  const restored=load(db);
  assert.equal(restored.item.id,deletedId);
  assert.equal(restored.collect().list,'[]');
  assert.equal(restored.collect().plan,original.plan);
});

test('stable IDs detect new, changed and lost matches without treating failures or rollback as changes',()=>{
  const seen={at:'2026-12-20',rows:[['a','1'],['b','1'],['c','1']]};
  const now={at:'2026-12-21',rows:[['c','1'],['d','1'],['a','2']]};
  assert.deepEqual(changes(seen,now),{added:['d'],updated:['a'],gone:['b']});
  assert.deepEqual(changes(now,now),{added:[],updated:[],gone:[]});
  for(const value of [null,seen,{at:'invalid',rows:[]}])assert.equal(changes(now,value),null);
  assert.equal(changes(null,now),null);
});
