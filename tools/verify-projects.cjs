// Offline buyer tests. Same STOCK_REFERENCE as verify-fit. No real customer data.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {handoff,open,settle,checkSize,dismiss}=require('./verify-journeys.cjs');
const {fixture,type,show,commit,size}=require('./verify-fit.cjs');
const panel='#projectPanel',manage='.project-bar .project-switch',save='#projectPanel .project-primary';
async function concurrentList(browser,width){
  const {page:a,close}=await open(browser,width,width>=960?900:844,'',fixture);
  const toggle=async(p,code)=>{
    await type(p,code);
    await p.locator('.card').filter({hasText:code}).locator('.card-collection-toggle').click();
  };
  const list=async p=>p.click(width>=960?'#desktopMyList':'#previewList');
  const quote=async p=>{await list(p);await p.click('#requestPresentationQuote')};
  const row=(p,code)=>p.locator('.quote-item').filter({hasText:code});
  const qty=(p,code)=>row(p,code).locator('[data-quote-quantity]');
  try{
    await toggle(a,'K6136');
    const b=await a.context().newPage();
    b.setDefaultTimeout(8000);
    await b.goto(a.url());await b.waitForSelector('.card');
    await toggle(b,'K5080');await toggle(a,'K5567');
    await b.reload();await b.waitForSelector('.card');await list(b);
    for(const code of ['K6136','K5080','K5567'])assert.match(await b.innerText('#previewListDialog'),new RegExp(code));
    await dismiss(b,'#previewListDialog');
    await toggle(a,'K5567');
    await quote(a);
    for(const [code,n] of [['K6136','3'],['K5080','4']]){
      await row(a,code).locator('[data-quote-mode]').selectOption('slabs');
      await qty(a,code).fill(n);
    }
    await quote(b);
    assert.equal(await b.locator('.quote-item').count(),2);
    assert.equal(await qty(b,'K6136').inputValue(),'3');
    await qty(b,'K6136').fill('6');await qty(a,'K5080').fill('5');
    assert.equal(await qty(a,'K6136').inputValue(),'6');
    await b.reload();await b.waitForSelector('.card');await quote(b);
    assert.equal(await qty(b,'K6136').inputValue(),'6');
    assert.equal(await qty(b,'K5080').inputValue(),'5');
    await b.fill('#quoteContactName','Buyer');await b.fill('#quoteEmail','buyer@example.invalid');
    await handoff(b,'#copyQuoteDraft');
    const draft=await b.evaluate(()=>window.copied);
    assert.match(draft,/K6136 · Requested: 6 slabs/);
    assert.match(draft,/K5080 · Requested: 5 slabs/);
    await dismiss(a,'#shortlistQuoteDialog');
    await dismiss(a,'#previewListDialog');
    await toggle(a,'K5080');await toggle(a,'K5567');
    const review=b.getByRole('button',{name:'Review updated lots'});
    await review.waitFor();
    await b.click('#emailShortlistQuote');
    assert.equal(await b.evaluate(()=>window.draft),undefined);
    await review.click();
    assert.equal(await row(b,'K5080').count(),0);
    assert.equal(await qty(b,'K6136').inputValue(),'6');
    assert.equal(await b.inputValue('#quoteContactName'),'Buyer');
    await row(b,'K5567').locator('[data-quote-mode]').selectOption('slabs');
    await qty(b,'K5567').fill('2');await handoff(b,'#copyQuoteDraft');
    const updated=await b.evaluate(()=>window.copied);
    assert.doesNotMatch(updated,/K5080/);
    assert.match(updated,/K5567 · Requested: 2 slabs/);
    console.log(width,'cross-tab additions, removals and quote quantities passed');
  }finally{await close()}
}
async function changedPlan(browser,width){
  const {page:a,close}=await open(browser,width,width>=960?900:844,'',fixture);
  const add=async p=>{
    await p.click(width>=960?'#desktopMyList':'#previewList');
    await p.click('#buildContainerFromList');
    await p.click('#cbListConfirm');
    await p.waitForSelector('#cbWorkspace[open]');
  };
  try{
    await type(a,'K6136');await a.click('.card-collection-toggle');await add(a);
    assert.match(await a.innerText('#cbShipmentTotal'),/1 bundle\b/);
    await a.reload();await a.waitForSelector('.card');await a.click('#cbCartButton');
    await a.waitForSelector('#cbWorkspace[open]');
    if(width<960){await a.click('#cbReviewQuote');await a.waitForSelector('#cbRequest[open]')}
    else{
      await a.click('#cbLots [data-requirements]');
      await a.locator('.requirements-editor input').first().fill('260');
    }
    const b=await a.context().newPage();
    b.setDefaultTimeout(8000);
    await b.goto(a.url().split('#')[0]);await b.waitForSelector('.card');await add(b);
    assert.match(await b.innerText('#cbShipmentTotal'),/2 bundles/);
    await a.bringToFront();
    await a.waitForSelector('#cbDraftConflict[open]');
    assert.equal(await a.isVisible('#cbRequest[open]'),false);
    assert.equal(await a.isVisible('.requirements-editor[open]'),false);
    await dismiss(a,'#cbDraftConflict');
    await a.click('#cbReviewQuote');
    await a.waitForSelector('#cbDraftConflict[open]');
    assert.equal(await a.isVisible('#cbRequest[open]'),false);
    await checkSize(a,'plan-conflict-'+width);
    await Promise.all([a.waitForNavigation(),a.click('#cbDraftConflict button')]);
    await a.waitForSelector('#cbWorkspace[open]');
    assert.match(await a.innerText('#cbShipmentTotal'),/2 bundles/);
    await a.click('#cbReviewQuote');
    assert.match(await a.innerText('#cbRequest [data-email]'),/Open email draft/);
    assert.match(await a.innerText('#cbRequest [data-whatsapp]'),/Open WhatsApp draft/);
    assert.match(await a.innerText('#cbRequest'),/Whole-lot estimate/);
    await checkSize(a,'plan-drafts-'+width);
    await handoff(a,'#cbRequest [data-copy]');
    assert.match(await a.evaluate(()=>window.copied),/2 bundles/);
    assert.match(await a.evaluate(()=>window.copied),/Whole-lot estimate/);
    console.log(width,'changed plan protected across tabs and reloaded before quote');
  }finally{await close()}
}
async function journey(browser,width){
  const stock=structuredClone(fixture);
  const {page:p,close}=await open(browser,width,width>=960?900:844,'',stock);
  const list=()=>p.click(width>=960?'#desktopMyList':'#previewList');
  const button=name=>p.locator(panel).getByRole('button',{name,exact:true});
  const data=()=>p.evaluate(()=>LucraProjects.collect());
  const ready=async()=>{await p.waitForSelector('body:not(.inventory-loading)');await settle(p)};
  const change=async target=>{
    await Promise.all([p.waitForNavigation(),target.click()]);
    await p.waitForSelector('#previewListDialog[open]');
    await settle(p);
  };
  const submit=()=>change(p.locator(save));
  const name=p.locator(panel+' form input');
  const reload=async()=>{await p.reload();await ready()};
  try{
    await type(p,'Tundra Grey');
    await show(p);await size(p);await commit(p);
    await p.click('.card-collection-toggle');
    await p.click('.card .photo-add');
    await p.click('.bundle-review [value=accept]');
    await p.click('#savedSearches');
    assert.match(await p.innerText(panel),/Search saved/);
    assert.match(await p.innerText(panel),/No changes/);
    await checkSize(p,'new-search-'+width);
    await dismiss(p,panel);
    await list();
    await p.click('#requestPresentationQuote');
    await p.selectOption('[data-quote-mode]','slabs');
    await p.fill('[data-quote-quantity]','6.0');
    await p.fill('#quoteContactName','Never export this');
    await dismiss(p,'#shortlistQuoteDialog');
    await p.waitForFunction(()=>!history.state?.__lucraQuote);
    const initial=await data();
    for(const k of ['plan','list','needs','amounts','searches'])assert.match(initial[k],/K6136/,k);
    await reload();
    assert.deepEqual(await p.evaluate(()=>LucraProjects.recover()),initial);
    await reload();
    await list();
    await p.click('#editListTitle');
    assert.match(await p.innerText('.collection-title-field'),/Visible in shared links/i);
    await p.fill('#presentationCollectionName','Stone options');
    await p.click('#editListTitle');
    await p.click(manage);
    await button('Rename').click();await name.fill('Villa West');await p.click(save);
    await button('New project').click();await name.fill('Hotel East');await submit();
    assert.equal(await p.inputValue('#searchInput'),'');
    assert.equal(await p.inputValue('#minSlabLength'),'');
    assert.equal((await data()).plan,undefined);
    assert.equal((await data()).list,undefined);
    assert.equal((await data()).searches,undefined);
    await dismiss(p,'#previewListDialog');
    await type(p,'K5080');
    if(width>=960)assert.equal(await p.getByRole('button',{name:/My List · 0 lots · Hotel East/}).count(),1);
    await p.click('.card-collection-toggle');
    if(width>=960)assert.equal(await p.getByRole('button',{name:/My List · 1 lot · Hotel East/}).count(),1);
    assert.match(await p.innerText('.preview-list-toast'),/Hotel East/);
    await p.click('.card .photo-add');
    assert.match(await p.innerText('.lucra-flight'),/Hotel East/);
    await list();
    await p.click(manage);
    await checkSize(p,'switch-project-'+width);
    await change(button('Villa West'));
    const restored=await data();
    for(const k of ['plan','list','needs','amounts','searches'])assert.equal(restored[k],initial[k]);
    await p.click('#requestPresentationQuote');
    assert.equal(await p.inputValue('[data-quote-quantity]'),'6');
    assert.equal(await p.inputValue('#quoteContactName'),'');
    await dismiss(p,'#shortlistQuoteDialog');
    await p.waitForFunction(()=>!history.state?.__lucraQuote);
    const link=await p.evaluate(()=>publicCustomerCollectionUrl(selectedPresentationProducts(),customerCollectionTitle));
    assert.doesNotMatch(link,/Villa|Hotel/);
    assert.equal(new URL(link).searchParams.get('title'),'Stone options');
    await p.click(manage);
    const [file]=await Promise.all([p.waitForEvent('download'),button('Export').click()]);
    const path=await file.path();
    assert.doesNotMatch(require('node:fs').readFileSync(path,'utf8'),/Never export this/);
    await button('Duplicate').click();await submit();
    assert.match(await p.innerText(manage),/Villa West \(2\)/);
    await p.click(manage);
    await button('Delete').click();
    await change(button('Delete'));
    await change(button('Undo'));
    assert.match(await p.innerText(manage),/Villa West \(2\)/);
    assert.equal((await data()).plan,initial.plan);
    await p.click(manage);
    const upload=p.locator(panel+' input[type=file]');
    await upload.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":9}')});
    await p.getByText(/Invalid or unsupported backup/).waitFor();
    await upload.setInputFiles(path);
    await name.waitFor();
    assert.equal(await name.inputValue(),'Villa West (3)');
    await submit();
    assert.equal((await data()).list,initial.list);
    assert.equal(JSON.parse((await data()).plan).lots[0].id,JSON.parse(initial.plan).lots[0].id);
    await p.click(manage);
    await button('Recover original draft').click();await submit();
    assert.equal((await data()).needs,initial.needs);
    await dismiss(p,'#previewListDialog');
    await type(p,'K5080');
    await list();await p.click('.project-bar .search-library');
    await p.click('.search-row .project-row');
    assert.equal(await p.inputValue('#searchInput'),'Tundra Grey');
    assert.equal(await p.inputValue('#minSlabLength'),'300');
    assert.equal(await p.inputValue('#minSlabWidth'),'180');
    const prior=stock.products.find(lot=>lot.code==='K6136');
    const added={...prior,code:'K7000',folderId:'example-K7000',folderName:'Tundra Grey K7000'};
    stock.products.push(added);
    prior.reserved=true;
    stock.syncedAt='2026-12-23T12:00:00Z';
    await reload();
    await p.click('#savedSearches');
    assert.match(await p.innerText(panel),/1 new · 1 changed/);
    await checkSize(p,'changes-'+width);
    assert.equal((await data()).searches,initial.searches);
    await p.click('.search-row .project-row');
    assert.equal(await p.locator('.search-change').count(),2);
    const seen=(await data()).searches;
    assert.notEqual(seen,initial.searches);
    await p.click('#savedSearches');
    assert.match(await p.innerText(panel),/No changes/);
    await dismiss(p,panel);
    await p.route('**/data/inventory.json*',route=>route.abort(),{times:1});
    await p.evaluate(()=>loadInventory());
    await p.click('#savedSearches');
    assert.match(await p.innerText(panel),/update unavailable/);
    assert.equal((await data()).searches,seen);
    await dismiss(p,panel);
    stock.products=stock.products.filter(lot=>lot!==prior);
    stock.syncedAt='2026-12-24T12:00:00Z';
    await reload();
    await p.click('.card-collection-toggle');
    await list();
    assert.match(await p.innerText('#previewListDialog'),/No longer listed/);
    assert.match((await data()).list,/K6136/);
    stock.products.push(prior);
    await reload();
    await list();
    assert.match(await p.innerText('#previewListDialog'),/K6136/);
    await dismiss(p,'#previewListDialog');
    await p.click('#savedSearches');
    await p.click('.search-row .project-danger');
    await button('Undo').click();
    assert.equal((await data()).searches,seen);
    await dismiss(p,panel);
    await p.goto('http://127.0.0.1:8137/?results=1&q=Grey');
    await ready();
    assert.equal(await p.locator('#projectPanel').count(),0);
    assert.equal((await data()).searches,seen);
    await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError')}}));
    await p.goto('http://127.0.0.1:8137/');
    await ready();
    await list();
    await p.click(manage);
    assert.match(await p.innerText(panel),/Changes may not be saved/);
    assert.ok(await button('New project').isDisabled());
    console.log(width,'migration, isolation, amounts, export/import, Undo, recovery, stock, failure, stale list, shared privacy and storage denial passed');
  }finally{await close()}
}
(async()=>{
  for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium']){
    const browser=await pw[engine].launch();
    try{
      for(const width of [390,1440]){
        await concurrentList(browser,width);
        await changedPlan(browser,width);
      }
      for(const width of [390,1440,320])await journey(browser,width);
    }
    finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
