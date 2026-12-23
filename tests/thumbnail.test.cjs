const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync(require.resolve('../app.js'), 'utf8');
const start = app.indexOf('function thumbnailNameStem(');
const end = app.indexOf('function updateShareMetadata(', start);
const {productThumbnailImage} = vm.runInNewContext(app.slice(start,end)+'\n({productThumbnailImage})');

test('a confirmed landscape override takes priority while legacy named covers still work', () => {
  const named = {fileId:'named',name:'Kapak.JPG',type:'extra'};
  const slab = {fileId:'six',label:'6',name:'6.jpg',type:'slab'};
  const lot = {images:[named,slab],thumbnailFileId:'six'};
  assert.equal(productThumbnailImage(lot),named);
  assert.equal(productThumbnailImage({...lot,thumbnailSource:'landscape-slab'}),slab);
  assert.equal(productThumbnailImage({...lot,thumbnailSource:'landscape-slab',thumbnailFileId:'removed'}),named);
  assert.deepEqual(lot.images,[named,slab]);
});
