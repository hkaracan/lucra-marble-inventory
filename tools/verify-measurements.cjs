// Local browser checks for stock thresholds, unit preferences and shared results.
const assert=require('node:assert/strict');
const playwright=require('playwright');
const {open,settle,checkSize,dismiss}=require('./verify-journeys.cjs');
const {lot}=require('../tests/size-fixture.cjs');

function sample(code,length,width,pcs,reserved=false){
  const item=lot(code,[[1,pcs,length,width]]);
  return {...item,name:'White marble',reserved,dimensions:[length+' × '+width+' cm'],
    packingList:'fixture',images:[{fileId:code,name:'1.jpg',number:1}],videos:[],extraImages:[]};
}
const stock={products:[sample('K8101',254,152.4,24),sample('K8102',300,180,25),
  sample('K8103',254,152.39,26),sample('K8104',300,180,33,true)]};
stock.products[0].sqm=92.90304; // Exactly 1,000 ft².
async function check(browser,width,height){
  const {page:p,close}=await open(browser,width,height,'',stock);
  const codes=async()=> (await p.locator('.card:not(.partial-match) .card-code').allTextContents()).sort();
  const firstPhotoTop=async()=>{
    await settle(p);
    return p.locator('.card-image').first().evaluate(el=>el.getBoundingClientRect().top+scrollY);
  };
  const tap=selector=>width<500?p.tap(selector):p.click(selector);
  const checkUnit=async u=>{
    assert.equal(await p.inputValue('#buyerUnits'),u);
    assert.equal(await p.innerText('#buyerUnitLabel'),u==='metric'?'Metric':'Imperial');
  };
  const unit=async u=>{await p.selectOption('#buyerUnits',u);await settle(p);await checkUnit(u)};
  const same=async()=>assert.deepEqual(await codes(),['K8101','K8102']);
  try{
    await p.route('**/api/media?*',r=>r.fulfill({path:require.resolve('../public/karmania-0.jpg')}));
    await checkUnit('metric');
    assert.deepEqual(await p.locator('#buyerUnits option').allTextContents(),['Metric (cm, m²)','Imperial (in, ft²)']);
    assert.deepEqual(await p.locator('#buyerUnits').boundingBox(),await p.locator('#buyerUnitLabel').boundingBox());
    const top=await firstPhotoTop();
    await tap('#quickAvailable');
    assert.equal(await p.getAttribute('#quickAvailable','aria-pressed'),'true');
    assert.equal((await codes()).length,3);
    await unit('imperial');
    await tap('#advancedFiltersToggle');
    await tap('.size-limits summary');
    await p.fill('#minSlabLength','100');
    await p.fill('#minSlabWidth','60,0');
    await tap('.size-limits details summary');
    await p.locator('#minArea').pressSequentially('1,000');
    await tap('#previewApply');
    await settle(p);
    await same();
    assert.match(await p.innerText('#stockSummaryLabel'),/100×60 in/);
    assert.ok(Math.abs(await firstPhotoTop()-top)<=2,'Size filters moved the first photo at '+width);
    await checkSize(p,'available-inches-'+width);
    await tap('#savedSearches');
    await p.waitForSelector('#projectPanel .search-row');
    await tap('#projectPanel .project-close');
    await unit('metric');
    await same();
    await tap('#savedSearches');
    const label=await p.innerText('#projectPanel .search-row strong');
    assert.match(label,/254 × 152.4 cm/);
    assert.match(label,/92.9/);
    assert.doesNotMatch(label,/ft²/);
    await tap('#projectPanel .project-close');
    assert.equal(await p.inputValue('#minSlabLength'),'254');
    assert.equal(await p.inputValue('#minSlabWidth'),'152.4');
    await unit('imperial');
    await p.reload();
    await p.waitForSelector('.card');
    await checkUnit('imperial');
    assert.equal(await p.inputValue('#minArea'),'1000');
    await same();
    await tap('#shareResults');
    await tap('#copyResultsLink');
    const url=new URL(await p.evaluate(()=>window.copied));
    assert.equal(url.searchParams.get('area'),'92.90304');
    assert.equal(url.searchParams.get('width'),'152.4');
    assert.equal(url.searchParams.get('stock'),'available');
    if(await p.isVisible('#resultsDialog'))await dismiss(p,'#resultsDialog');
    await unit('metric');
    await p.goto(new URL(url.search,p.url()).href);
    await p.waitForSelector('.card');
    await same();
    await checkUnit('metric');
    await unit('imperial');
    await same();
    const card=p.locator('.card').filter({hasText:'K8101'});
    await card.locator('.card-product-link').click();
    assert.equal(await p.innerText('#dialogSize'),'100 × 60 in');
    assert.match(await p.innerText('#dialogSqm'),/1000\.00 ft²/);
    assert.equal(await p.innerText('#dialogThickness'),'0.787 in');
    await p.click('#galleryMoreActions summary');
    await p.click('#printProduct');
    await p.waitForSelector('.print-ready',{state:'attached'});
    const text=await p.locator('.print-ready').textContent();
    assert.match(text,/100 × 60 in/);
    assert.match(await p.textContent('.sheet-fit'),/100 × 60 in/);
    assert.equal(await p.locator('.sheet-match').count(),1);
    assert.match(text,/1000\.00 ft²/);
    assert.doesNotMatch(text,/\bcm\b|m²/);
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await tap('#dialogClose');
    await tap('#quickAvailable');
    assert.ok((await codes()).includes('K8104'));
    console.log('Availability, exact size and area thresholds, shared results, gallery and PDF passed',width);
  }finally{await close()}
}
(async()=>{
  const browser=await playwright[process.argv[2]||'chromium'].launch();
  try{for(const [w,h] of [[390,844],[1440,900]])await check(browser,w,h)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
