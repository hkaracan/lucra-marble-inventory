// Offline regression checks for interpreting requirements and sharing public result views.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {open,settle,checkSize,dismiss}=require('./verify-journeys.cjs');
const {show,commit,type,size,fixture}=require('./verify-fit.cjs');

async function run(browser,width,height){
  const stock=structuredClone(fixture);
  const {page:p,close}=await open(browser,width,height,'',stock);
  const applied=()=>p.evaluate(()=>({query:search.value,...catalogueChoices()}));
  const memory=()=>p.evaluate(()=>['lucraResponsiveBrowsing','lucraSlabDimensions','lucraMaterialCategory',
    'lucraCustomerFilters','lucraCustomerCollection','lucraLotRequirements'].map(k=>localStorage.getItem(k)));
  const copied=()=>p.evaluate(()=>window.copied);
  const query='Tundra Grey 300x180 10 slabs';
  const goto=async href=>{
    await p.goto(new URL(href,p.url()).href);
    await p.waitForSelector('body:not(.inventory-loading)');
    await settle(p);
  };
  try{
    await p.focus('#searchInput');
    assert.match(await p.getAttribute('#searchInput','placeholder'),/300×180 10 slabs/);
    await type(p,'K 6136');
    assert.ok(!await p.isVisible('#querySuggestion'));
    assert.equal(await p.locator('.card').count(),1);
    await type(p,'White marble 3m');
    assert.match(await p.innerText('#querySuggestion'),/One side at least 300 cm/);
    await p.click('#keepQuery');
    assert.equal(await p.inputValue('#searchInput'),'White marble 3m');
    assert.equal(await p.inputValue('#minSlabLength'),'');
    await type(p,'Tundra Grey');
    await show(p);await size(p,160);
    await p.fill('#minSlabLength','285');
    await p.selectOption('#sortSelect','area');
    await commit(p);
    assert.match(await p.innerText('.result-minimums'),/285×160/);
    await type(p,query);
    await checkSize(p,'requirements-'+width);
    const before=await applied();
    assert.equal(before.fields.minSlabLength,'285');
    assert.match(await p.innerText('#querySuggestion'),/285 × 160/);
    await p.click('#acceptCriteria');
    assert.equal(await p.inputValue('#searchInput'),'Tundra Grey');
    assert.equal(await p.inputValue('#minSlabs'),'10');
    assert.equal(await p.inputValue('#minSlabLength'),'300');
    await p.click('#acceptCriteria');
    assert.deepEqual(await applied(),before);
    await p.click('#acceptCriteria');
    await p.click('[data-material=marble]');
    await p.click('.card-collection-toggle');
    const sender=await applied();
    assert.equal(sender.category,'marble');
    assert.equal(sender.fields.sortSelect,'area');
    await p.click('#shareResults');
    await checkSize(p,'share-'+width);
    assert.match(await p.innerText('#queryPreview'),/Tundra Grey/);
    await p.uncheck('#queryPreview input');
    await p.click('#copyResultsLink');
    assert.equal(new URL(await copied()).searchParams.has('q'),false);
    await p.check('#queryPreview input');
    await p.click('#copyResultsLink');
    const href=await copied();
    assert.equal(new URL(href).searchParams.get('q'),'Tundra Grey');
    assert.doesNotMatch(href,/title|collection|photo|example-|#plan|fit=/);
    await dismiss(p,'#resultsDialog');
    await p.waitForFunction(()=>!history.state?.lucraShareResults);
    // Visiting a search must not replace this recipient's personal filters.
    await p.click('[data-material=all]');
    await type(p,'K5080');
    await show(p);await p.click('#previewReset');await commit(p);
    const recipient=await applied(),saved=await memory();
    await goto(href);
    assert.deepEqual(await applied(),sender);
    assert.deepEqual(await memory(),saved);
    await checkSize(p,'recipient-'+width);
    assert.match(await p.innerText('#sharedResults'),/Shared results/);
    assert.ok(await p.locator('.card').count()>0);
    assert.doesNotMatch(await p.getAttribute('.card-product-link','href'),/results=|q=Tundra/);
    await type(p,'Grey honed 50 slabs');
    await p.click('#acceptCriteria');
    await p.click('[data-material=all]');
    assert.deepEqual(await memory(),saved);
    await p.click('#sharedResults button');
    await p.waitForURL(u=>!u.searchParams.has('results'));
    await p.waitForSelector('body:not(.inventory-loading)');
    assert.deepEqual(await applied(),recipient);
    await goto('?results=9&q=Old');
    assert.match(await p.innerText('#sharedResults'),/invalid or outdated/);
    assert.deepEqual(await applied(),recipient);
    await goto('?results=1&stock=upcoming&q=Missing');
    assert.equal(await p.locator('.card').count(),0);
    assert.ok(await p.isVisible('#emptyState'));
    assert.equal((await applied()).status,'upcoming');
    await goto('?results=1&material=basalt');
    assert.equal((await applied()).category,'basalt');
    assert.equal(await p.locator('.card').count(),0);
    await goto('?results=1&finish=Honed&media=video');
    assert.equal((await applied()).fields.mediaFilter,'video');
    assert.equal(await p.locator('.card').count(),0);
    await goto('?lang=tr');
    await type(p,'Tundra Grey 3,0 m × 1,80 m 10 plaka');
    await p.click('#acceptCriteria');
    assert.equal(await p.inputValue('#searchInput'),'Tundra Grey');
    await checkSize(p,'tr-search-'+width);
    // Only the link criteria travel. A fresh recipient reevaluates changed stock.
    const fresh=await open(browser,width,height,'',stock);
    try{
      await fresh.page.goto(href);
      await fresh.page.waitForSelector('#sharedResults:not([hidden])');
      assert.deepEqual(await fresh.page.evaluate(()=>({query:search.value,...catalogueChoices()})),sender);
      stock.products=stock.products.filter(lot=>!lot.name.startsWith('Tundra'));
      await fresh.page.reload();
      await fresh.page.waitForSelector('#emptyState');
      assert.equal(await fresh.page.locator('.card').count(),0);
    }finally{await fresh.close()}
    console.log('Search proposals, Undo, share preview, recipient and stock changes passed',width);
  }finally{await close()}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try{for(const [w,h] of [[390,844],[1440,900]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
