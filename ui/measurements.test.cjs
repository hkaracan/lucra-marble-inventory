const test=require('node:test');
const assert=require('node:assert/strict');
const units=require('./measurements.js');
const criteria=require('./result-criteria.js');

test('unit conversion covers a rotated slab, area and thickness without changing stock',()=>{
  const u=units(true);
  assert.equal(u.average(254,152.4),'100 × 60 in');
  assert.equal(u.gauge(20),'0.787 in');
  assert.equal(u.gauge(30),'1.181 in');
  assert.equal(u.listed('180 × 300 cm'),'70.87 × 118.11 in');
  assert.equal(units(true,true).listed('305,5 × 180 cm'),'120,28 × 70,87 in');
  assert.equal(u.listed('Awaiting supplier measurements'),'Awaiting supplier measurements');
  assert.equal(u.display(92.90304,'area'),'1000');
  assert.equal(u.display(null,'area'),'');
  assert.equal(u.areaValue(null),null);
  assert.equal(units(false).average(310.8,185),'311 × 185 cm');
});
test('unchanged rounded values preserve exact thresholds, including edits and zero',()=>{
  const u=units(true);
  const field={id:'minSlabLength'};
  u.write(field,'300');
  assert.equal(field.value,'118.11');
  assert.equal(u.read(field),'300');
  field.value='120.5';
  assert.equal(u.read(field),'306.07');
  field.id='maxArea';field.value='900.25';
  assert.equal(u.read(field),'83.63596176');
  assert.equal(u.edit(0.787,20,6),20);
  assert.equal(u.edit(0.787,19.99,6,20),19.99);
  assert.equal(u.edit(0.787,null,6,20),20);
  assert.equal(u.edit(1.181,null,6,30),30);
  assert.notEqual(u.edit(0.787,null,6,30),30);
  assert.equal(u.edit(1,null,6),25.4);
  assert.equal(u.edit(5,null,2),5);
  assert.equal(u.edit(null,20,6),null);
  u.write(field,'0');
  assert.equal(u.read(field),'0');
});
test('converted thresholds retain small nonzero areas and precise dimensions',()=>{
  const u=units(true),metric=units(false);
  assert.equal(units(true,true).areaLimit(83.63596176),'900,25');
  for(const [id,value,expected,decimals] of [['minSlabLength','100.000001','254.00000254',6],['minArea','0.01','0.0009290304',2]]){
    const el={id,value,dataset:{inputPattern:'[0-9]+[.][0-9]{1,'+decimals+'}'}};
    metric.write(el,u.read(el));
    assert.equal(el.value,expected);
    assert.match(el.value,new RegExp('^(?:'+el.pattern+')$'));
    u.write(el,metric.read(el));
    assert.equal(el.value,value);
  }
});
test('size suggestions support inches, mixed units and explicit metric values',()=>{
  for(const q of ['100x60','60 × 100 inches','100" × 60"','254cm × 60 in','100 inç × 60 inç']){
    assert.deepEqual(criteria.interpret(q,undefined,'in').fields,{minSlabLength:'254',minSlabWidth:'152.4'},q);
  }
  assert.equal(criteria.interpret('100 x 60 cm',undefined,'in').fields.minSlabLength,'100');
  assert.equal(criteria.interpret('120,5 in').fields.minSlabLength,'306.07');
  assert.equal(criteria.interpret('K1234'),null);
});
