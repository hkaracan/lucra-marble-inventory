const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const fn=source.slice(source.indexOf('function quoteStockWarning('),source.indexOf('shortlistQuoteItems.addEventListener(\'input\'',source.indexOf('function quoteStockWarning(')));
const context=vm.createContext({language:'en',Intl});vm.runInContext(fn,context);
const warning=(q,n)=>context.quoteStockWarning(q,n);
test('warns only above known stock, including zero and singular stock',()=>{
 assert.equal(warning(45,45),'');assert.equal(warning(1,45),'');
 assert.match(warning(46,45),/Only 45 slabs are currently listed/);
 assert.match(warning(2,1),/Only 1 slab is currently listed/);
 assert.match(warning(1,0),/Only 0 slabs are currently listed/);
});
test('unknown stock and unfinished or invalid quantities do not invent a limit',()=>{
 for(const stock of [null,undefined,'',NaN,-1,'unknown',1.5])assert.equal(warning(100,stock),'');
 for(const q of ['',0,-1,1.5,'abc'])assert.equal(warning(q,45),'');
 assert.match(warning('46','45'),/Only 45/);
});
test('warning follows the selected interface language',()=>{context.language='tr';assert.match(warning(46,45),/yalnızca 45 plaka/);context.language='en';});

test('photo-only counts cannot create stock warnings or container quantities',()=>{
 const stockSource=source.slice(source.indexOf('function listedSlabCount('),source.indexOf('function normalizeLiveProduct('));
 const {bundlePlan}=require('../ui/container-core.js');
 const stock=vm.runInNewContext('('+stockSource.trim()+')');
 const lot={pcs:8,lines:[],images:Array(8),photoCheck:{expectedSlabs:8},packingList:null};
 for(const product of [lot,{...lot,packingList:'List.pdf',photoCheck:{expectedSlabs:null}}]){
   const pcs=stock(product);
   assert.equal(pcs,null);
   assert.equal(warning(9,pcs),'');
   assert.deepEqual(bundlePlan({...product,pcs}),[]);
 }
 assert.equal(stock({...lot,packingList:'List.xlsx'}),8);
 assert.equal(stock({...lot,lines:[{pcs:8}]}),8);
 assert.equal(stock({...lot,pcs:10}),10);
 assert.equal(stock({pcs:8}),8);
});

test('Lucra defaults to 20 mm only if thickness is omitted and keeps packing-list exceptions',()=>{
 const part=source.slice(source.indexOf('const standardSlabThicknessMm='),source.indexOf('function listedSlabCount('));
 const resolve=vm.runInNewContext(part+'\ncatalogueThickness');
 for(const raw of [null,undefined,'',' '])assert.deepEqual({...resolve(raw)},{thicknessMm:20,standardThickness:true});
 for(const raw of [30,'30','30,0'])assert.deepEqual({...resolve(raw)},{thicknessMm:30,standardThickness:false});
 for(const raw of [0,-1,'unreadable'])assert.equal(resolve(raw).thicknessMm,null);
 const core=require('../ui/container-core.js');
 const needs=[null,null,null,null,null,null,20];
 const match=raw=>core.decision({pcs:1,sqm:5,...resolve(raw)},needs,{slabs:1});
 assert.equal(match(null).state,'eligible');
 assert.equal(match(30).state,'incompatible');
 assert.equal(match('unreadable').reason,'unknownThickness');
});
