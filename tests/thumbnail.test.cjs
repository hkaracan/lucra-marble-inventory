const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync(require.resolve('../app.js'), 'utf8');
const start = app.indexOf('function thumbnailNameStem(');
const end = app.indexOf('function updateShareMetadata(', start);
const {productThumbnailImage,initialThumbnail} = vm.runInNewContext(app.slice(start,end)+'\n({productThumbnailImage,initialThumbnail})');

test('a confirmed landscape override takes priority while legacy named covers still work', () => {
  const named = {fileId:'named',name:'Kapak.JPG',type:'extra'};
  const slab = {fileId:'six',label:'6',name:'6.jpg',type:'slab'};
  const lot = {images:[named,slab],thumbnailFileId:'six'};
  assert.equal(productThumbnailImage(lot),named);
  assert.equal(productThumbnailImage({...lot,thumbnailSource:'landscape-slab'}),slab);
  assert.equal(productThumbnailImage({...lot,thumbnailSource:'landscape-slab',thumbnailFileId:'removed'}),named);
  assert.deepEqual(lot.images,[named,slab]);
});

const slab=n=>({type:'slab',label:String(n),name:n+'.jpg',fileId:'s'+n});
const extra=label=>({type:'extra',label,name:label+'.jpeg',fileId:label});

test('missing slab 5 uses the middle available number, independent of gaps, order and duplicate views',()=>{
  const images=[slab(60),slab(8),slab(15),slab(10),slab(72),{...slab(8),fileId:'second-view'},extra('Bookmatch')];
  const lot={images,thumbnailFileId:'s8',thumbnailSource:'nearest-slab-5'};
  const original=structuredClone(lot);
  assert.equal(productThumbnailImage(lot),images[2]);
  assert.deepEqual(lot,original);
  assert.equal(productThumbnailImage({images:[slab(1),slab(2),slab(3)]}).label,'2');
  assert.equal(productThumbnailImage({images:[slab(9)]}).label,'9');
  assert.equal(productThumbnailImage({images:[]}),null);
});

test('a block-prefixed series uses its numeric middle, leaving the bookmatch pictures and gallery order alone',()=>{
  const images=Array.from({length:68},(_,i)=>extra('K6533 - '+(i+1)));
  images.push(extra('K6533 - BM01'),extra('K6533 - BM02'),extra('K6533 - BM03'),extra('K7777 - 69'));
  images.sort((a,b)=>a.name.localeCompare(b.name));
  const lot={code:'K6533',images,thumbnailFileId:'K6533 - 1',thumbnailSource:'first-image'};
  const before=images.slice();
  assert.equal(productThumbnailImage(lot).fileId,'K6533 - 35');
  assert.deepEqual(images,before);
  assert.equal(productThumbnailImage({...lot,images:images.filter(im=>im.label!=='K6533 - 5')}).fileId,'K6533 - 35');
});

test('multiple views count once, and descriptive photos do not displace numbered groups',()=>{
  assert.equal(productThumbnailImage({images:['Size','Bundle 1 ( 1 Dry )','Bundle 1 ( 1 Wet )','Bundle 2_1','Bundle 3','Bundle 4'].map(extra)}).label,'Bundle 3');
  assert.equal(productThumbnailImage({images:['1 (1)','1 (2)','1 (3)','2 (1)','3 (1)','BOOKMATCH-1 (1)'].map(extra)}).label,'2 (1)');
  const details=[extra('BM01'),extra('Size')];
  assert.equal(productThumbnailImage({images:details,thumbnailFileId:'Size',thumbnailSource:'first-image'}),details[1]);
});

test('slab 5 and deliberate or landscape covers retain priority over the middle',()=>{
  const images=[1,5,6,22,34,35,40].map(slab);
  const lot={images,thumbnailSource:'nearest-slab-5',thumbnailFileId:'s5'};
  assert.equal(productThumbnailImage(lot),images[1]);
  assert.equal(productThumbnailImage({...lot,thumbnailSource:'landscape-slab',thumbnailFileId:'s6'}),images[2]);
  assert.equal(productThumbnailImage({...lot,thumbnailSource:'manual',thumbnailFileId:'s40'}),images[6]);
  assert.equal(productThumbnailImage({...lot,images:[...images,extra('Kapak')]}).fileId,'Kapak');
});

test('the approved Euromosa cover must still belong to its own lot and remain an extra view',()=>{
  const photo=extra('1vEK09B8C3jIoz27fN_9V-KzHVXHz4XmB');
  const fifth=slab(5);
  const lot={folderId:'1xSkpUxv6-D2yx5tPaiSqXB7UHrDIREqA',name:'Euromosa Garden Production',
    images:[slab(1),fifth,extra('detail'),photo],thumbnailFileId:fifth.fileId,thumbnailSource:'nearest-slab-5'};
  const before=structuredClone(lot);
  const {image,source}=initialThumbnail(lot);
  assert.equal(image,photo);
  assert.equal(source,'landscape-extra');
  const selected={...lot,thumbnailFileId:image.fileId,thumbnailSource:source};
  assert.equal(productThumbnailImage(selected),photo);
  const {cardImages}=require('../ui/catalogue-photos.js');
  assert.deepEqual(cardImages(selected),[lot.images[0],fifth,photo]);
  assert.equal(initialThumbnail({...lot,folderId:'another'}).image,fifth);
  assert.equal(initialThumbnail({...lot,images:lot.images.slice(0,-1)}).image,fifth);
  assert.deepEqual(lot,before);
});

test('a landscape preview alone cannot replace the cover if the requested rendition is unavailable',async()=>{
  const probes=[];
  class Image{
    async decode(){
      const size=new URL(this.src).searchParams.get('sz');
      probes.push(size);
      if(size==='w700')throw Error('Missing preview');
      this.naturalWidth=160;
      this.naturalHeight=90;
    }
  }
  const code=app.slice(app.indexOf('async function landscapeCoverAvailable('),app.indexOf('const checkedCovers='));
  const available=vm.runInNewContext(code+'\nlandscapeCoverAvailable',{Image,URL,document:{baseURI:'https://example.test/beta/'}});
  const photo={src:'https://drive.google.com/thumbnail?id=test&sz=w1400',thumbSrc:'https://drive.google.com/thumbnail?id=test&sz=w700'};
  assert.equal(await available(photo,{currentSrc:photo.thumbSrc}),false);
  assert.equal(await available(photo,{currentSrc:photo.src}),true);
  assert.deepEqual(probes,['w160','w700','w160','w1400']);
});
