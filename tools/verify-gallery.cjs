// Offline regression coverage. No external delivery, analytics or stock edits.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {handoff,open,settle,dismiss,checkSize}=require('./verify-journeys.cjs');
const {lot}=require('../tests/size-fixture.cjs');

function fixture(){
  const images=Array.from({length:150},(_,i)=>({fileId:'f'+(i+1),name:(i+1)+'.jpg',number:i+1}));
  images.push({fileId:'secondView',name:'IMG_0123.jpg',number:5,view:2},
    {fileId:'camera',name:'IMG_8811.jpg',number:152},{name:'153.jpg',number:153});
  return {products:[{...lot('K9911',[[1,10,310,170],[2,10,310,170]]),
    name:'White Marble',dimensions:[],packingList:'fixture',images,
    extraImages:[{fileId:'edge',name:'Edge.jpg',label:'Edge'}],videos:[{fileId:'video',name:'Movie'}]}]};
}
async function swipeThenTap(browser){
  const {page:p,close}=await open(browser,390,844,'',fixture());
  try{
    const card=p.locator('.card');
    const image=card.locator('img[data-catalog-image]');
    const title=card.locator('.card-product-link');
    const box=await card.locator('.card-image').boundingBox();
    const point={pointerType:'touch',pointerId:2,clientX:box.x+230,clientY:box.y+90};
    const swipe=async()=>{
      await title.dispatchEvent('pointerdown',point);
      await title.dispatchEvent('pointerup',{...point,clientX:point.clientX-100});
    };
    const before=await image.getAttribute('data-photo-file-id');
    await swipe();
    assert.notEqual(await image.getAttribute('data-photo-file-id'),before);
    // Some browsers follow a swipe with a compatibility click. Others emit none.
    await title.dispatchEvent('click',{detail:1});
    assert.equal(await p.isVisible('#productDialog[open]'),false,'swiping must not open the gallery');
    await swipe();
    const selected=await image.getAttribute('data-photo-file-id');
    await title.tap();
    await settle(p);
    assert.ok(await p.isVisible('#productDialog[open]'),'the next independent tap must open the gallery');
    assert.equal(await p.getAttribute('#dialogImage','data-photo-file-id'),selected);
    console.log('Swipe, compatibility click and immediate title tap passed');
  }finally{await close()}
}
async function middleCover(browser,width,height){
  const item={...lot('K6533',[[1,68,300,145]]),name:'Golden Roots',images:[],videos:[],
    thumbnailSource:'first-image',thumbnailFileId:'photo1',
    extraImages:Array.from({length:68},(_,i)=>({fileId:'photo'+(i+1),name:'K6533 - '+(i+1)+'.jpeg'}))};
  // Install the media handler on a single-photo fixture before loading the group.
  const stock={products:[{...item,extraImages:item.extraImages.slice(0,1)}]};
  const {page:p,close}=await open(browser,width,height,'',stock);
  try{
    const seen=[];
    await p.route('**/api/media?*',r=>{
      const id=new URL(r.request().url()).searchParams.get('id');
      seen.push(id);
      if(id==='photo34')return r.fulfill({status:404});
      const w=id==='photo35'?50:160;
      return r.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="100"/>`});
    });
    stock.products=[item];
    await p.reload();
    await p.waitForSelector('.card img.loaded[data-photo-file-id="photo36"]');
    assert.equal(seen[0],'photo35');
    assert.ok(seen.includes('photo34')&&!seen.includes('photo1'));
    assert.match(await p.innerText('#stockSummaryLabel'),/68 slab photos/);
    const card=p.locator('.card-image');
    const save=card.locator('.card-collection-toggle'), cart=card.locator('.photo-add');
    const opacity=el=>el.evaluate(node=>Number(getComputedStyle(node).opacity));
    const desktop=width>1024;
    await p.mouse.move(0,0);
    for(const button of [save,cart])assert.equal(await opacity(button),desktop?0:1);
    assert.equal(await card.locator('.catalog-image-nav').count(),2);
    if(desktop){
      await p.locator('.card').hover();
      for(const button of [save,cart])assert.equal(await opacity(button),1);
      await card.locator('.catalog-image-nav.next').click();
      assert.equal(await card.locator('img').getAttribute('data-photo-file-id'),'photo37');
      await card.locator('.catalog-image-nav.prev').click();
      await save.click();
      await p.mouse.move(0,0);
      assert.equal(await opacity(save),1);
      assert.equal(await opacity(cart),0);
      await p.keyboard.press('Tab');
      await save.focus();
      assert.equal(await opacity(cart),1);
    }
    await p.click('.card-product-link');
    await p.waitForSelector('#productDialog[open] img[data-photo-file-id="photo36"]');
    assert.equal(await p.innerText('#preferPhoto'),'Prefer photo');
    console.log('Portrait middle cover and missing neighbour',width);
  }finally{await close()}
}
// A portrait slab 5 must yield to a more distant horizontal slab before
// trying extras. Once extras are necessary, skip broken and vertical views.
async function extraCover(browser,width,height){
  const images=Array.from({length:10},(_,i)=>({fileId:'s'+(i+1),name:(i+1)+'.jpg',number:i+1}));
  const extraImages=['missing','vertical','wide'].map(fileId=>({fileId,name:fileId+'.jpg',label:fileId}));
  const item={...lot('K9922',[[1,10,300,180]]),name:'White marble',images,extraImages,
    thumbnailFileId:'s5',thumbnailSource:'nearest-slab-5',dimensions:[],videos:[],packingList:'test'};
  const {page:p,close}=await open(browser,width,height,'',{products:[item]});
  try{
    const seen=[];
    let wideSlab=true;
    await p.route('**/api/media?*',r=>{
      const id=new URL(r.request().url()).searchParams.get('id');
      seen.push(id);
      if(id==='missing')return r.fulfill({status:404});
      const w=id==='wide'||(id==='s10'&&wideSlab)?160:60;
      return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="100"/>'});
    });
    await p.reload();
    await p.waitForSelector('.card img.loaded[data-photo-file-id="s10"]');
    assert.equal(seen[0],'s5');
    assert.ok(!seen.includes('missing'));
    wideSlab=false;
    seen.length=0;
    await p.reload();
    await p.waitForSelector('.card img.loaded[data-photo-file-id="wide"]');
    assert.equal(new Set(seen.slice(0,seen.indexOf('missing'))).size,10);
    assert.ok(seen.indexOf('vertical')>seen.indexOf('missing'));
    assert.match(await p.innerText('#stockSummaryLabel'),/10 slab photos/);
    const act=selector=>width<500?p.tap(selector):p.click(selector);
    await act('.card-product-link');
    await p.waitForSelector('#productDialog[open] #dialogImage[data-photo-file-id="wide"]');
    assert.equal(await p.innerText('#preferPhoto'),'Prefer photo');
    console.log('Distant slab and landscape extra fallback passed',width);
  }finally{await close()}
}

async function run(browser,width,height){
  const stock=fixture();
  const {page:p,close}=await open(browser,width,height,'',stock);
  try{
    // Preferences require a visible photo. Use a local image for these journeys.
    await p.route('**/api/media?*',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"/>'}));
    const list=width<960?'#previewList':'#desktopMyList';
    const click=selector=>p.click(selector);
    const pick=async n=>{
      const button=p.locator('[data-pick="'+n+'"]');
      await button.scrollIntoViewIfNeeded();
      await button.click();
    };
    const pref='[data-group=saved]';
    const index='#photoIndex';
    const checkFocus=selector=>p.waitForFunction(s=>document.activeElement?.matches(s),selector);
    const closeIndex=async()=>{
      await dismiss(p,index);
      await p.waitForFunction(()=>!history.state?.__lucraPhotoIndex);
      await checkFocus('#browsePhotos');
    };
    const large=new Set();
    p.on('request',r=>{
      const u=new URL(r.url());
      if(u.pathname==='/api/media'&&u.searchParams.get('size')==='1400')large.add(u.searchParams.get('id'));
    });
    await click('.card-product-link');await settle(p);
    await checkSize(p,'gallery-'+width);
    assert.match(await p.innerText('#photoAvailability'),/20 slabs listed/);
    const before=large.size;
    await click('#browsePhotos');await settle(p);
    assert.match(await p.innerText('#photoIndexHelp'),/match current stock/);
    const grid=p.locator('#photoGrid');
    assert.equal(await grid.locator('[data-view]').count(),153);
    assert.ok(await grid.locator('img[data-src]').count()>40);
    assert.equal(large.size,before,'opening index should not fetch originals');
    await checkFocus('[data-view="4"]');
    await p.keyboard.press('End');await checkFocus('[data-view="152"]');
    assert.equal(await grid.locator('[data-pick="152"]').count(),0);
    await p.keyboard.press('ArrowLeft');await checkFocus('[data-view="151"]');
    await p.keyboard.press('Enter');await checkFocus('#browsePhotos');
    assert.match(await p.innerText('#preferPhoto'),/Prefer photo/);
    await click('#preferPhoto');
    await click('#browsePhotos');
    await pick(4);
    assert.equal(await p.getAttribute('[data-pick="150"]','aria-pressed'),'true');
    await pick(150);
    assert.equal(await p.innerText(pref),'Preferred (1)');
    await pick(4);await pick(6);
    await click('[data-group=extra]');await pick(153);
    await click(pref);
    assert.equal(await grid.locator('[data-view]').count(),4);
    await checkSize(p,'index-'+width);
    await click('[data-view="6"]');await checkFocus('#browsePhotos');
    assert.match(await p.innerText('#galleryCount'),/Slab 7/);
    await click('#galleryExpand');await click('#browsePhotos');await closeIndex();
    assert.ok(await p.isVisible('#productDialog.gallery-focus'));
    await p.keyboard.press('Escape');
    await p.waitForSelector('#productDialog:not(.gallery-focus)');
    await p.selectOption('#galleryJump','4');
    await click('[data-gallery-section=video]');assert.ok(!await p.isVisible('#preferPhoto'));
    await click('[data-gallery-section=slab]');
    assert.match(await p.innerText('#galleryCount'),/Slab 5/);
    await click('#browsePhotos');await p.goBack();
    await checkFocus('#browsePhotos');
    assert.ok(await p.isVisible('#productDialog[open]'));
    await click('#gallerySave');
    assert.match(await p.innerText('#preferPhoto'),/Prefer slab 5/);
    await click('.list-undo button.secondary');
    assert.equal(await p.getAttribute('#preferPhoto','aria-pressed'),'true');
    await click('#requestQuote');
    if(width===390){
      const copyBounds=await p.locator('#copyQuoteDraft').boundingBox();
      assert.ok(copyBounds.y+copyBounds.height<=height,'Copy draft is visible on opening');
    }
    const option='[data-include-picks]';
    assert.ok(await p.isChecked(option));
    assert.equal(await p.inputValue('[data-quote-mode]'),'');
    await p.selectOption('[data-quote-mode]','undecided');
    await p.fill('#quoteContactName','Test');await p.fill('#quoteEmail','local@example.test');
    const copy=async()=>{
      await handoff(p,'#copyQuoteDraft');
      return p.evaluate(()=>window.copied);
    };
    const draft=await copy();
    assert.match(draft,/Preferred slabs 5, 7/);
    assert.match(draft,/Preferred photo · IMG_8811.jpg/);
    assert.match(draft,/photo=edge/);assert.match(draft,/photo=camera/);
    assert.doesNotMatch(draft,/Slab 152|slab 152/);
    await p.uncheck(option);
    assert.doesNotMatch(await copy(),/Preferred|photo=/);
    await p.reload();await p.waitForSelector('.card');await click(list);
    assert.match(await p.innerText('.list-picks'),/4/);
    await click('.list-picks');await checkSize(p,'reopened-'+width);
    assert.equal(await grid.locator('[data-view]').count(),4);
    await closeIndex();await dismiss(p,'#productDialog');
    await p.waitForSelector('#previewListDialog[open]');
    await click('.preview-list-utilities summary');await click('.preview-share-list');
    const shared=await p.evaluate(()=>window.copied);
    assert.doesNotMatch(shared,/photo=|preferred|camera|edge/i);
    await click('#buildContainerFromList');await click('#cbListConfirm');await click('#cbReviewQuote');
    assert.ok(await p.isChecked('[data-cq-picks]'));
    await handoff(p,'#cbRequest [data-copy]');
    assert.match(await p.evaluate(()=>window.copied),/Preferred slabs 5, 7/);
    await p.uncheck('[data-cq-picks]');await handoff(p,'#cbRequest [data-copy]');
    assert.doesNotMatch(await p.evaluate(()=>window.copied),/Preferred|photo=/);
    await click('#cbRequest [data-close]');await click('#cbShare');
    const plan=new URL(await p.evaluate(()=>window.copied));
    await p.goto(new URL('/?review=shared'+plan.hash,p.url()).href);
    await click('#cbReviewQuote');
    assert.ok(!await p.isVisible('[data-cq-picks]'));
    await p.goto(new URL('/'+new URL(shared).search,p.url()).href);
    await click('.card-product-link');assert.ok(!await p.isVisible('#preferPhoto'));
    stock.products[0].images[4].fileId='replacement';
    await p.goto(new URL('/?review=updated',p.url()).href);
    await p.waitForSelector('.card');await click(list);
    assert.match(await p.innerText('.list-picks'),/unavailable/);
    await click('.list-picks');
    assert.match(await p.innerText('.photo-stale'),/Slab 5/);
    await click('.photo-stale button');
    assert.equal(await p.locator('.photo-stale').count(),0);
    assert.equal(await grid.locator('[data-view]').count(),3);
    console.log('Gallery, preferences, quotes, shared links and stale references passed',width);
  }finally{await close()}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try{
    await swipeThenTap(browser);
    for(const [w,h] of [[390,844],[1440,900]]){
      await middleCover(browser,w,h);
      await extraCover(browser,w,h);
      await run(browser,w,h);
    }
  }
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
