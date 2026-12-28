// Offline: node tools/verify-buyer-clarity.cjs chromium
const assert = require('node:assert/strict');
const pw = require('playwright');
const {open, settle, dismiss, checkSize} = require('./verify-journeys.cjs');
const {lot} = require('../tests/size-fixture.cjs');

// Two undersized slabs in a group of 13 that has to be repacked.
const sample = {
  ...lot('K9911', [[1,2,310,150],[0,11,310,174],[2,12,310,174],[3,12,310,174],[4,12,310,174]]),
  name:'White Marble', dimensions:[], packingList:'fixture', videos:[],
  images:Array.from({length:49},(_,i)=>({fileId:'slab-'+i,name:i===1?'IMG_002.jpg':(i+1)+'.jpg',number:i===0?83:i+1})),
  extraImages:[{fileId:'detail',name:'detail.jpg'},{fileId:'edge',name:'edge.jpg'}]
};
const stock = {products:[sample,{...sample,code:'K9912',folderId:'K9912',name:'Grey Marble',thumbnailFileId:'edge'}]};
async function verifyLabels(browser,width,height) {
  const codes=['K9911','K9912','K9913'];
  const products=codes.map(code=>({...sample,folderId:code,code,name:'White Marble'}));
  const {page:p,close}=await open(browser,width,height,'?lang=tr',{products});
  try {
    const card=code=>p.locator('.card').filter({hasText:code});
    await card(codes[0]).locator('.card-product-link').click();
    const intact=await p.locator('#whatsappProduct').evaluate(button=>{
      const word=button.firstChild, range=document.createRange();
      range.setStart(word,0);
      range.setEnd(word,word.textContent.indexOf(' '));
      return range.getClientRects().length===1 && button.scrollWidth<=button.clientWidth+1;
    });
    assert.ok(intact,'Keep WhatsApp’tan on one line at '+width);
    await dismiss(p,'#productDialog');
    for(const code of codes)await card(code).locator('.card-collection-toggle').click();
    await p.click(width<960?'#previewList':'#desktopMyList');
    await p.click('.preview-compare-list');
    const slots=p.locator('[data-comparison-slot]');
    if(width<=720) {
      const selected=()=>slots.evaluateAll(els=>els.map(el=>el.selectedOptions[0].textContent));
      assert.deepEqual(await selected(),['K9911 · White Marble','K9912 · White Marble']);
      await slots.first().selectOption({label:'K9913 · White Marble'});
      assert.match(await p.locator('.comparison-code').first().textContent(),/K9913/);
    } else assert.equal(await p.locator('.comparison-code').count(),3);
    await checkSize(p,'same-name-lots-'+width);
    await dismiss(p,'.preview-comparison');
    await dismiss(p,'#previewListDialog');
    await p.fill('#searchInput','zzznomatch');
    await p.waitForSelector('#emptyState');
    await p.click('#buyerTheme');
    await p.waitForSelector('html[data-theme=dark]');
    const ratios=await p.locator('#emptySearchTitle,#emptySearchDetail,#emptyContactSales').evaluateAll(elements=>{
      const luminance=rgb=>{
        const [r,g,b]=rgb.match(/\d+/g).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
        return 0.2126*r+0.7152*g+0.0722*b;
      };
      return elements.map(el=>{
        let bg=el;
        while(getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;
        const a=luminance(getComputedStyle(el).color),b=luminance(getComputedStyle(bg).backgroundColor);
        return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
      });
    });
    assert.equal(ratios.length,3);
    assert.ok(ratios.every(r=>r>=4.5),'Dark empty search contrast: '+ratios.join(', '));
  } finally {await close()}
}
async function verify(browser,width,height) {
  const {page:p,close} = await open(browser,width,height,'',stock);
  try {
    const card=p.locator('.card').filter({hasText:'K9911'});
    assert.equal(await card.locator('.preview-photo-position').textContent(),'Slab 5');
    await card.locator('.card-collection-toggle').click();
    const other=p.locator('.card').filter({hasText:'K9912'});
    assert.match(await other.innerText(),/Extra 2\/2/);
    await other.locator('.card-collection-toggle').click();
    await p.click(width<960?'#previewList':'#desktopMyList');
    const needs=p.locator('#previewListDialog .needs-control').first();
    async function edit(length){
      await needs.click();
      const fields=p.locator('.requirements-editor input');
      await fields.first().fill(length);await fields.nth(1).fill('170');
      await p.click('.requirements-editor [value=save]');
      await p.waitForSelector('#needsHeading',{state:'detached'});
    }
    await edit('300');
    assert.match(await needs.innerText(),/47 of 49 slabs fit/);
    await p.click('.preview-compare-list');
    const header=p.locator('[data-comparison-lot]').first();
    const count=header.locator('.comparison-photo-count');
    assert.equal(await count.textContent(),'Slab 5');
    const table=p.locator('.preview-comparison-table');
    assert.match(await table.innerText(),/Est. stone weight/);
    assert.match(await table.innerText(),/47 of 49 slabs fit/);
    assert.ok(await table.locator('tbody th').evaluateAll(ths=>ths.every(th=>th.scrollWidth<=th.clientWidth+1)));
    await checkSize(p,'comparison-'+width);
    for(const expected of ['Slab 4','Slab 3','Photo 2/49','Slab 83','Extra 2/2','Extra 1/2','Slab 49']){
      await header.locator('[data-comparison-step="-1"]').click();
      assert.equal(await count.textContent(),expected);
      assert.ok((await header.locator('[data-compare-gallery]').getAttribute('aria-label')).endsWith(expected));
    }
    const gallery=header.locator('[data-compare-gallery]');
    await gallery.click();
    const back=p.getByRole('button',{name:'Back to comparison'});
    const a=await back.boundingBox(), b=await p.locator('#galleryZoom').boundingBox();
    assert.ok(a.height>=44 && a.x+a.width<=b.x);
    assert.match(await p.innerText('#galleryCount'),/49 of 49/);
    await back.click();await settle(p);
    assert.ok(await gallery.evaluate(el=>document.activeElement===el));
    assert.equal(await count.textContent(),'Slab 49');
    if(width!==390 && width!==1440)return;
    await dismiss(p,'.preview-comparison');
    await p.locator('#previewListDialog .collection-review-remove').last().click();
    await p.click('#buildContainerFromList');
    assert.equal(await p.locator('#cbListSelection > .list-undo').isVisible(),false);
    await p.click('#cbListCancel');
    await edit('311');
    assert.match(await needs.innerText(),/0 of 49 slabs fit/);
    await needs.click();await p.click('.requirements-editor [value=clear]');
    await p.waitForSelector('#needsHeading',{state:'detached'});
    assert.equal(await needs.innerText(),'Add requirements');
    await edit('300');
    await p.click('#buildContainerFromList');
    assert.match(await p.innerText('#cbListLots'),/Selected load: 12 of 12 fit/);
    assert.match(await p.innerText('#cbListPlacement'),/Includes 80 kg of frames/);
    await p.check('[name=cbListPreset][value=all]');
    const confirm=p.locator('#cbListConfirm'), consent=p.locator('#cbListReview input');
    assert.ok(await confirm.isDisabled());
    const decision=await p.innerText('#cbListFit');
    assert.match(decision,/36 estimated matches in 3 bundles.*13 unverified slabs in 2 bundles/);
    assert.match(decision,/which slabs go in each bundle/);
    await consent.check();assert.ok(await confirm.isEnabled());
    await p.click('[data-bundle-step="-1"]');
    assert.match(await p.innerText('#cbListPlacement'),/Includes 320 kg of frames/);
    assert.ok(!await consent.isChecked() && await confirm.isDisabled());
    await p.click('[data-bundle-step="1"]');
    await checkSize(p,'provisional-'+width);
    await consent.check();await confirm.click();
    await p.waitForSelector('#cbWorkspace[open]');
    assert.ok((await p.innerText('#cbPlan')).includes(decision));
    assert.match(await p.innerText('#cbPlan'),/Includes 400 kg of frames/);
    await p.click('#cbReviewQuote');
    assert.ok((await p.innerText('#cbRequest')).includes(decision));
    assert.match(await p.innerText('.cq-total'),/Includes 400 kg of frames/);
    await checkSize(p,'quote-'+width);
  } finally {await close()}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try{
    for(const [w,h] of [[320,760],[390,844],[1440,900]])await verifyLabels(browser,w,h);
    console.log('Gallery, same-name comparison and empty search labels passed');
    for(const [w,h] of [[390,844],[1440,900],[360,800],[430,932],[768,1024],[960,720],[1024,768]]){
      await verify(browser,w,h);
      console.log('Buyer clarity passed',w,h);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
