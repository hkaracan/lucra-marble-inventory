const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const requests = [], verified = [], broken = [];
const handlers = {};
const photos = [{}, {}, {}];
let measurements=0;
const node = {
 setAttribute(){}, addEventListener(type,fn){handlers[type]=fn},
 querySelector(){return {getBoundingClientRect(){measurements++;return {width:350.4}}}},
 children:photos.map(photo=>({querySelector:()=>photo}))
};
const context = {
 document:{querySelector(){return node},body:{dataset:{previewColumns:'2'}}},
 navigator:{connection:{saveData:false,effectiveType:'4g'}},
 dialog:{open:true},galleryImage:{complete:false,naturalWidth:0,hidden:false},
 ResizeObserver:class{observe(){}}, MutationObserver:class{observe(){}}, render(){},
 currentProduct:{id:'first',images:[{src:'a',fileId:'a'},{src:'b',fileId:'b'},{src:'c',fileId:'c'}]},
 imageIndex:0,galleryIndexes:{slab:[0,1,2]}, galleryPreloadCache:new Map(), productKey:p=>p.id,
 markPhotoVerified:(...x)=>verified.push(x),markPhotoBroken:(...x)=>broken.push(x),
 Image:class{constructor(){this.handlers={};requests.push(this)} addEventListener(type,fn){this.handlers[type]=fn}}
};
vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'quality.js'),'utf8'),context);
handlers['catalogue-rendered']();
assert.equal(measurements,1);
assert.deepEqual(photos.map(img=>img.loading),['eager','eager','lazy']);
assert.deepEqual(photos.map(img=>img.fetchPriority),['high','high','low']);
assert.ok(photos.every(img=>img.sizes==='351px'));
context.document.body.dataset.previewColumns='1';
handlers['catalogue-rendered']();
assert.deepEqual(photos.map(img=>img.loading),['eager','lazy','lazy']);
const app=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
vm.runInContext(app.slice(app.indexOf('function preloadGalleryNeighbors('),app.indexOf('function openProduct(id)')),context);
context.currentProduct.images.forEach(photo=>photo.type='slab');
context.preloadGalleryNeighbors(); assert.equal(requests.length,0);
context.galleryImage.complete=true;
context.preloadGalleryNeighbors(); assert.equal(requests.length,0);
context.galleryImage.naturalWidth=1400;
context.dialog.open=false;
context.preloadGalleryNeighbors(); assert.equal(requests.length,0);
context.dialog.open=true;
context.navigator.connection.effectiveType='3g';
context.preloadGalleryNeighbors(); assert.equal(requests.length,0);
context.navigator.connection.effectiveType='4g';
context.preloadGalleryNeighbors(); assert.equal(requests.length,2);
context.currentProduct={id:'second',images:[{src:'d',type:'slab'},{src:'e',type:'slab'}]};
requests[0].handlers.load(); requests[1].handlers.error();
assert.deepEqual(verified,[['first','b']]); assert.deepEqual(broken,[['first','c']]);
assert.equal(context.galleryPreloadCache.has('c'),false);
context.navigator.connection.saveData=true;context.preloadGalleryNeighbors();assert.equal(requests.length,2);
context.navigator.connection.saveData=false;context.navigator.connection.effectiveType='slow-2g';context.preloadGalleryNeighbors();assert.equal(requests.length,2);
context.navigator.connection.effectiveType='4g';context.currentProduct={id:'large',images:Array.from({length:30},(_,i)=>({src:'photo'+i,type:'slab'}))};
context.galleryIndexes.slab=Array.from({length:30},(_,i)=>i);
for(let i=0;i<30;i++){context.imageIndex=i;context.preloadGalleryNeighbors()}
assert.ok(context.galleryPreloadCache.size<=4);

const previous=requests.length;
context.currentProduct.images=[{src:'left',type:'slab'},{src:'right',type:'slab'},{src:'detail',type:'extra'}];
context.imageIndex=1;
context.galleryIndexes={slab:[0,1],extra:[2]};
context.preloadGalleryNeighbors();
assert.deepEqual(requests.slice(previous).map(image=>image.src),['left']);
