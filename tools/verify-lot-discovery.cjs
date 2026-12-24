// Run with the same offline STOCK_REFERENCE as verify-fit.cjs.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {open,settle,checkSize,dismiss}=require('./verify-journeys.cjs');
const {fixture,type,show,commit,size}=require('./verify-fit.cjs');
const key='lucraRecentLots.v1:/';
const recent=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'[]'),key);

async function journey(browser,width) {
  const desktop=width>960;
  const {page:p,close}=await open(browser,width,desktop?900:844,'',fixture);
  try {
    await type(p,'Tundra Grey');
    assert.equal(await p.locator('.card').count(),1);
    assert.equal(await p.locator('.block-result').count(),0);
    await type(p,'K 6136');
    assert.equal(await p.locator('.card-image .photo-add').count(),1);
    assert.equal(await p.locator('.card-media-meta').count(),0);
    assert.equal(await p.isVisible('.block-actions'),desktop);
    const count=()=>p.locator('.preview-photo-position').evaluate(el=>getComputedStyle(el).opacity);
    assert.equal(await count(),'0');
    if(desktop){
      const image=await p.locator('.card-image').boundingBox();
      await p.mouse.move(image.x+100,image.y+80);
      assert.equal(await count(),'1');
      await p.mouse.move(0,0);
      assert.equal(await count(),'0');
      await p.keyboard.press('Tab');
      await p.focus('.card-product-link');
      assert.equal(await count(),'1');
      await p.click('.block-actions .primary');
      assert.match(await p.innerText('#shortlistQuoteDialog'),/K6136/);
      await dismiss(p,'#shortlistQuoteDialog');
      await p.click('.block-actions .secondary');
    } else {
      const rect=await p.locator('.card-image').boundingBox();
      const point={pointerType:'touch',pointerId:3,clientX:rect.x+200,clientY:rect.y+70};
      await p.dispatchEvent('.card-image','pointerdown',point);
      await p.dispatchEvent('.card-image','pointerup',{...point,clientX:rect.x+60});
      assert.equal(await count(),'1');
      await p.waitForFunction(()=>getComputedStyle(document.querySelector('.preview-photo-position')).opacity==='0');
      await p.tap('.card-product-link');
    }
    assert.match(await p.innerText('#dialogName'),/Tundra/);
    await dismiss(p,'#productDialog');
    await p.click('.card-image .photo-add');
    const plan=()=>p.evaluate(()=>localStorage.getItem(LucraContainerCore.draftKey));
    const draft=await plan();
    assert.match(draft,/K6136/);
    await type(p,'K4987');
    await p.click('.card .lot-toggle');
    await checkSize(p,'reserved-'+width);
    assert.ok(await p.locator('.lot-options .lot-row').count());
    assert.doesNotMatch(await p.innerText('.lot-options-list'),/K4987|K6443|K6210/);
    await p.click('.card-product-link');
    await p.click('#productDialog .lot-toggle');
    const first=p.locator('#productDialog .lot-row').first();
    await settle(p);
    assert.ok(await first.evaluate(el=>{
      const b=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(b.x+b.width/2,b.bottom-8));
    }),'First available alternative must be visible above the sales footer');
    assert.match(await first.innerText(),/cm (longer|shorter|narrower|wider)/);
    const name=(await first.locator('strong').innerText()).split(' · ')[0];
    await first.click();
    assert.equal(await p.innerText('#dialogName'),name);
    await dismiss(p,'#productDialog');
    await type(p,'K5080');
    await show(p);await size(p);
    if(!await p.isVisible('#minSlabs'))await p.click('.size-limits .drawer-more summary');
    await p.fill('#minSlabs','10');await commit(p);
    await p.click('.partial-match .lot-toggle');
    assert.match(await p.innerText('.lot-options-list'),/37 of 57 slabs fit/);
    assert.doesNotMatch(await p.innerText('.lot-options-list'),/K5080/);
    await p.click('.lot-row:has-text("K6136")');
    assert.match(await p.innerText('#fitSummary'),/300 × 180 cm.*37 of 57/);
    await dismiss(p,'#productDialog');
    await p.click('.card-collection-toggle');
    const ids=await recent(p);
    assert.equal(ids.length,new Set(ids).size);
    assert.equal(ids.length,3);
    await p.reload();await p.waitForSelector('.card');
    await p.click(desktop?'#desktopMyList':'#previewList');
    await p.click('.lot-recent summary');
    assert.match(await p.locator('.lot-recent .lot-row').first().innerText(),/K6136/);
    await checkSize(p,'history-'+width);
    await p.locator('.lot-recent .lot-row').first().click();
    assert.match(await p.innerText('#dialogName'),/Tundra/);
    await dismiss(p,'#productDialog');
    await p.click('.lot-clear');
    assert.deepEqual(await recent(p),[]);
    assert.equal(await plan(),draft);
    assert.match(await p.innerText('#presentationCollectionItems'),/K5080/);
    await dismiss(p,'#previewListDialog');
    await show(p);await size(p,230);await commit(p);
    await p.click('#emptyState .lot-toggle');
    assert.match(await p.innerText('#emptyState .lot-options-list'),/No available lots/);
    console.log(width,'exact, media, availability, alternate gallery, partial and zero fit, list and history');
  } finally {await close();}
}

async function isolated(browser) {
  const {page:p,close}=await open(browser,1440,900,'?collection=drive-example-K6136',fixture);
  try {
    await p.evaluate(key=>localStorage.setItem(key,'["unrelated"]'),key);
    await p.click('.card-product-link');
    await dismiss(p,'#productDialog');
    assert.deepEqual(await recent(p),['unrelated']);
    assert.equal(await p.locator('.lot-recent,.lot-options,.block-result').count(),0);
    console.log('Shared list kept separate from personal history');
  } finally {await close();}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try {
    for(const w of [1440,390])await journey(browser,w);
    await isolated(browser);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
