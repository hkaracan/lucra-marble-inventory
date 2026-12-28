// Isolated desktop/touch journeys. Change only the fixture returned by the next stock read.
const assert=require('node:assert/strict');
const {open,checkSize,dismiss,settle}=require('./verify-journeys.cjs');
const {lot}=require('../tests/size-fixture.cjs');
const playwright=require('playwright');

function sample(code,n,thicknessMm=20){
  return {...lot(code,[[1,n,180,300],[2,10,250,180]]),name:'Vanilla Beige',folderName:'Vanilla Beige '+code,
    thicknessMm,packingList:'test',dimensions:['300 × 180 cm','250 × 180 cm'],
    images:[{fileId:code,name:'1.jpg',number:1}],videos:[],extraImages:[]};
}
async function check(browser,width,tr){
  const [source,alternate,small,thick]=[sample('K8810',5),sample('K8811',6),sample('K8812',4),sample('K8813',8,30)];
  const data={syncedAt:new Date().toISOString(),products:[source,alternate,small,thick]};
  const {page:p,close}=await open(browser,width,width<960?844:900,tr?'?lang=tr':'',data);
  const tap=s=>width<960?p.tap(s):p.click(s);
  const card=id=>p.locator('.card').filter({hasText:id});
  const apply=async()=>{await tap('#previewApply');await settle(p)};
  const panel='#quoteStockCheck';
  const choice=panel+' .stock-replacements input[value="drive-K8811"]';
  const start=async()=>{
    await tap('#copyQuoteDraft');
    await p.waitForSelector(choice);
    assert.equal(await p.locator(panel+' .stock-replacements input').count(),2);
    assert.equal(await p.isChecked(choice),false);
  };
  try{
    await p.route('**/api/media?*',r=>r.fulfill({path:require.resolve('../public/karmania-0.jpg')}));
    await tap('#advancedFiltersToggle');
    await tap('.size-limits summary');
    await p.fill('#minSlabLength','300');
    await p.fill('#minSlabWidth','180');
    await p.fill('#minFitArea','27,01');
    await checkSize(p,'matching-filters-'+width);
    await apply();
    assert.equal(await card('K8810').count(),0);
    assert.equal(await card('K8811').count(),1);
    await tap('#advancedFiltersToggle');
    await p.fill('#minFitArea','27');
    await tap('.size-limits details summary');
    await p.fill('#minArea','70');
    await apply();
    assert.equal(await card('K8810').count(),1);
    assert.equal(await card('K8812').count(),0);
    assert.match(await card('K8810').locator('.fit-label').innerText(),/27[,.]00 m²/);
    await checkSize(p,'matching-results-'+width);
    await p.selectOption('#buyerUnits','imperial');
    await p.reload();
    await p.waitForSelector('.card');
    assert.equal(await p.inputValue('#minFitArea'),'290.63');
    assert.equal(await card('K8810').count(),1);
    await tap('#shareResults');
    await tap('#copyResultsLink');
    const url=new URL(await p.evaluate(()=>window.copied));
    assert.equal(url.searchParams.get('matching'),'27');
    assert.equal(url.searchParams.get('area'),'70');
    if(await p.isVisible('#resultsDialog'))await dismiss(p,'#resultsDialog');
    await p.selectOption('#buyerUnits','metric');
    await p.goto(new URL(url.search,p.url()).href);
    await p.waitForSelector('.card');
    assert.equal(await p.inputValue('#minFitArea'),'27');
    await card('K8810').locator('.card-product-link').click();
    assert.match(await p.innerText('#fitSummary'),/27[,.]00 m²/);
    await tap('#galleryMoreActions summary');
    await tap('#printProduct');
    await p.waitForSelector('.print-ready',{state:'attached'});
    assert.match(await p.textContent('.sheet-fit'),/27[,.]00 m²/);
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await tap('#requestQuote');
    await p.selectOption('[data-quote-mode]','slabs');
    await p.fill('[data-quote-quantity]','5');
    await p.fill('#quoteContactName','Local');
    await p.fill('#quoteEmail','local@example.test');
    source.reserved=true;
    await start();
    await tap(choice);
    await checkSize(p,'matching-recovery-'+width);
    // A second stock change must stop a stale draft.
    alternate.folderName+=' SOLD';
    await tap(panel+' .primary');
    await p.waitForSelector(panel+'[open] .stock-replacements');
    assert.equal(await p.locator(choice).count(),0);
    assert.equal(await p.evaluate(()=>window.copied),undefined);
    await dismiss(p,panel);
    alternate.folderName=alternate.folderName.replace(' SOLD','');
    await start();
    await tap(choice);
    await tap(panel+' .primary');
    await p.waitForFunction(()=>window.copied);
    const body=await p.evaluate(()=>window.copied);
    assert.match(body,/K8810[\s\S]*(Proposed replacement|Önerilen alternatif).*K8811/);
    assert.doesNotMatch(body,/K881[23]|#plan=|photo=/);
    assert.equal(await p.inputValue('#quoteEmail'),'local@example.test');
    assert.equal(await p.inputValue('[data-quote-quantity]'),'5');
    // Returning to a reserved saved lot must still offer alternatives. This
    // is not a change relative to the newly loaded in-memory catalogue.
    await p.goto(new URL('/?results=1&matching=70'+(tr?'&lang=tr':''),p.url()).href);
    await p.waitForSelector('.card');
    await card('K8810').locator('.card-product-link').click();
    await tap('#galleryMoreActions summary');
    await tap('#printProduct');
    await p.waitForSelector('.print-ready',{state:'attached'});
    assert.match(await p.textContent('.sheet-fit'),/≥ 70 m²/);
    assert.equal(await p.locator('.sheet-match').count(),0);
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await tap('#requestQuote');
    const href=new URL(await p.getAttribute('.quote-reserved .available-matches','href'));
    assert.equal(href.searchParams.get('matching'),'70');
    assert.equal(href.searchParams.get('stock'),'available');
    assert.equal(href.searchParams.get('material'),'marble');
    assert.doesNotMatch(href.href,/example|email|K8810|photo=|fit=|title=/);
    await p.selectOption('[data-quote-mode]','slabs');
    await p.fill('[data-quote-quantity]','5');
    await p.fill('#quoteContactName','Local');await p.fill('#quoteEmail','local@example.test');
    await start();
    await tap(panel+' .primary');
    await p.waitForFunction(()=>window.copied);
    assert.match(await p.evaluate(()=>window.copied),/full request|talebin tamamı/);
    console.log(width,'area thresholds, units, sharing, PDF, revalidation and selected alternative passed');
  }finally{await close()}
}
(async()=>{
  const browser=await playwright[process.argv[2]||'chromium'].launch();
  try{for(const w of [1440,390])await check(browser,w,w<960)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
