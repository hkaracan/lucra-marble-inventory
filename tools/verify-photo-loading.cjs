// Run offline with Playwright. No real stock, external media or contact actions.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {open,settle}=require('./verify-journeys.cjs');
const {lot}=require('../tests/size-fixture.cjs');

const stock={products:Array.from({length:32},(_,i)=>{
  const code='K'+(8000+i);
  const images=Array.from({length:8},(_,j)=>({fileId:code+'-'+j,name:(j+1)+'.jpg',number:j+1}));
  return {...lot(code,[[1,8,310,170]]),name:'Marble '+code,images,extraImages:[],videos:[]};
})};

async function check(browser,width,height){
  const {page,close}=await open(browser,width,height,'',stock);
  const press=selector=>width<500?page.tap(selector):page.click(selector);
  const image=page.locator('#dialogImage');
  const selected=()=>image.getAttribute('data-photo-file-id');
  const ready=async size=>{
    await page.waitForFunction(size=>{
      const img=document.querySelector('#dialogImage');
      if(!img.complete||!img.naturalWidth||!document.querySelector('#galleryLoadingLabel').hidden)return false;
      const url=new URL(img.currentSrc);
      return url.searchParams.get('size')===size&&url.searchParams.get('id')===img.dataset.photoFileId;
    },size);
  };
  const requests=[];
  let fault='',allowedId=null,release;
  try{
    await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{
      value:{saveData:false,effectiveType:innerWidth<500?'3g':'4g'},configurable:true
    }));
    await page.route('**/api/media?*',async route=>{
      const params=new URL(route.request().url()).searchParams;
      const size=params.get('size'),id=params.get('id');
      requests.push({id,size});
      if(id!==allowedId && (fault==='all'||(fault==='full'&&size==='1400')))return route.fulfill({status:503});
      if(fault==='hold')await new Promise(resolve=>{release=resolve});
      return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"/>'});
    });
    await page.reload({waitUntil:'domcontentloaded'});
    const first=page.locator('.card').first(),last=page.locator('.card').last();
    await first.locator('img.loaded').waitFor();
    await settle(page);
    assert.equal(await last.locator('img').getAttribute('src'),null);
    assert.ok(requests.length<stock.products.length/2);
    assert.ok(requests.every(item=>item.size==='700'));
    await last.scrollIntoViewIfNeeded();
    await last.locator('img.loaded').waitFor();
    await first.scrollIntoViewIfNeeded();
    await settle(page);
    // Arm failures before opening: a desktop browser may already have the
    // next full image in its preload cache by the time we click Next.
    allowedId=await first.locator('img[data-catalog-image]').getAttribute('data-photo-file-id');
    fault='full';
    await press('.card-product-link');
    await ready(width<500?'700':'1400');

    // The smaller fallback must show the selected slab, with its label visible.
    allowedId=null;
    if(width<500)await press('#galleryZoom');
    else await press('#nextImage');
    const id=await selected();
    await page.locator('#galleryRetry.retry-detail').waitFor();
    await ready('700');
    const retry=await page.locator('#galleryRetry').boundingBox();
    const count=await page.locator('#galleryCount').boundingBox();
    assert.ok(retry.y+retry.height<=count.y||count.y+count.height<=retry.y);
    // Let this retry through, while failing any preload of the next photo.
    allowedId=id;
    fault='all';
    await press('#galleryRetry');
    await ready('1400');
    assert.equal(await selected(),id);
    assert.equal(await page.isVisible('#galleryRetry'),false);
    allowedId=null;
    await press('#nextImage');
    await page.locator('#galleryRetry:not(.retry-detail)').waitFor();
    assert.ok(await page.isDisabled('#preferPhoto'));
    await press('#browsePhotos');
    const current=page.locator('.photo-tile:has([aria-current=true])');
    await current.locator('.photo-thumb:not(:has(img))').waitFor();
    assert.ok(await current.locator('[data-pick]').isDisabled());
    await press('#closePhotoIndex');
    const failed=await selected();
    assert.notEqual(failed,id);
    fault='';
    await press('#galleryRetry');
    await ready(width<500?'700':'1400');
    assert.equal(await selected(),failed);
    assert.ok(await page.isEnabled('#preferPhoto'));

    if(width<500){
      // No neighbour preloads on a constrained link. Skip a stalled photo and
      // ensure the late response cannot replace the buyer's new selection.
      await page.clock.install();
      const holdNext=async()=>{
        fault='hold';
        const next=page.waitForRequest('**/api/media?*');
        await press('#nextImage');
        await next;
        await settle(page);
        assert.ok(await page.isDisabled('#preferPhoto'));
        assert.equal(typeof release,'function');
        fault='';
      };
      await holdNext();
      assert.equal(await image.evaluate(el=>getComputedStyle(el).opacity),'0');
      const skipped=await selected();
      await press('#nextImage');
      await ready('700');
      assert.notEqual(await selected(),skipped);
      release();
      await settle(page);
      await ready('700');

      // Retrying a pending URL must initiate a second request for that file.
      await holdNext();
      const stalled=await selected(),before=requests.length;
      await page.clock.fastForward(11000);
      await press('#galleryRetry');
      await ready('700');
      assert.equal(await selected(),stalled);
      assert.equal(requests.length,before+1);
      assert.equal(requests.at(-1).id,stalled);
      release();
    }
    console.log('Deferred cards, recovery and correct slab identity passed',width);
  }finally{release?.();await close()}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try{for(const [width,height] of [[390,844],[1440,900]])await check(browser,width,height)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
