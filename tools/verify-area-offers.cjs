// Isolated public buyer journeys. No live stock, messages, or project updates.
const assert=require('node:assert/strict');
const {open,settle,checkSize,dismiss}=require('./verify-journeys.cjs');
const {lot}=require('../tests/size-fixture.cjs');
const pw=require('playwright');

function sample(code,n){
  return {...lot(code,[[1,n,180,300],[2,10,250,180]]),name:'Vanilla Beige',folderName:'Vanilla Beige '+code,
    thicknessMm:20,packingList:'test',dimensions:['300 × 180 cm','250 × 180 cm'],
    images:[{fileId:code,name:'1.jpg',number:1}],videos:[],extraImages:[]};
}
async function test(browser,width){
  const touch=width<960;
  const [a,b,c]=[sample('K8821',5),sample('K8822',4),sample('K8823',3)];
  const stock={syncedAt:new Date().toISOString(),products:[a,b,c]};
  const {page:p,close}=await open(browser,width,touch?844:900,touch?'?lang=tr':'',stock);
  const act=s=>touch?p.tap(s):p.click(s);
  const panel='#quoteStockCheck';
  const submit=async(selector,key='draft')=>{
    await p.evaluate(k=>delete window[k],key);
    await act(selector);
    await p.waitForFunction(k=>!!window[k],key);
    return p.evaluate(k=>window[k],key);
  };
  const contact=async()=>{
    await p.fill('#quoteContactName','Local');
    await p.fill('#quoteEmail','local@example.test');
  };
  try{
    await p.route('**/api/media?*',r=>r.fulfill({path:require.resolve('../public/karmania-0.jpg')}));
    await p.fill('#searchInput','Vanilla Beige 300×180 42 m²');
    await act('#acceptCriteria');
    await p.waitForSelector('#areaOffers[open] .area-option');
    const offers=await p.innerText('#areaOffers');
    assert.match(offers,/43[,.]20 m²/);
    assert.match(offers,/K8821[\s\S]*K8823/);
    assert.doesNotMatch(offers,/K8822/);
    assert.match(await p.innerText('#emptyState'),/No single lot|Tek bir lot/);
    await checkSize(p,'offers-'+width);
    await act('.area-offer-actions button');
    assert.equal(await p.locator('[data-quote-quantity]').count(),0);
    await contact();
    for(const channel of ['whatsapp','email']){
      const url=new URL(await submit('#'+channel+'ShortlistQuote'));
      const body=url.searchParams.get(channel==='email'?'body':'text');
      assert.equal(body.match(/42 m²/g)?.length,1);
      assert.match(body,/43[,.]20 m²/);
      assert.match(body,/tone|tonu/);
    }
    stock.products.push({...c,folderId:'different-folder'});
    await act('#copyQuoteDraft');
    await p.waitForSelector(panel+'[open]');
    assert.match(await p.innerText(panel),/Multiple lots|birden fazla lot/);
    assert.equal(await p.evaluate(()=>window.copied),undefined);
    await dismiss(p,panel);
    stock.products.pop();
    c.reserved=true;
    await act('#copyQuoteDraft');
    const choice=panel+' .stock-choice input';
    await p.waitForSelector(choice);
    assert.equal(await p.locator(choice).count(),1);
    await act(panel+' .slab-preview button');
    assert.match(await p.innerText('.slab-inspect h2'),/K8822/);
    await checkSize(p,'inspect-replacement-'+width);
    await act('.slab-inspect button');
    assert.equal(await p.isChecked(choice),false);
    const revised=await submit(panel+' .primary','copied');
    assert.match(revised,/27[,.]00 m²[\s\S]*15[,.]00 m²/);
    assert.doesNotMatch(revised,/43[,.]20|Target covered|Hedef karşılanıyor/);
    await act('#copyQuoteDraft');
    await act(choice);
    const replacement=await submit(panel+' .primary','copied');
    assert.match(replacement,/48[,.]60 m²/);
    assert.match(replacement,/(Proposed replacement|Önerilen alternatif).*K8822/);
    assert.doesNotMatch(replacement,/43[,.]20|15[,.]00 m²/);
    await dismiss(p,'#shortlistQuoteDialog');
    await act('#advancedFiltersToggle');
    if(!await p.isVisible('#minFitArea'))await act('.size-limits summary');
    await p.fill('#minFitArea','70');
    assert.match(await p.innerText('#previewApply'),/combined|Birleşik/);
    await act('#previewApply');await settle(p);
    assert.match(await p.innerText('#areaOffers'),/5[,.]20 m²/);
    await act('.area-offer-actions button');
    await contact();
    await act('#copyQuoteDraft');
    const partial=await submit(panel+' .primary','copied');
    assert.match(partial,/21[,.]40 m²/); // c is now reserved.
    assert.doesNotMatch(partial,/Target covered|Hedef karşılanıyor/);
    // A buyer who requested all of a small lot is not ordering the larger replacement.
    c.reserved=false;
    await p.goto(new URL(touch?'/?results=1&lang=tr':'/?results=1',p.url()).href);
    await p.locator('.card').filter({hasText:'K8823'}).locator('.card-product-link').click();
    await act('#requestQuote');
    await p.selectOption('[data-quote-mode]','entire');
    await contact();
    c.reserved=true;
    await act('#copyQuoteDraft');
    await act(choice+'[value="drive-K8821"]');
    const whole=await submit(panel+' .primary','copied');
    assert.match(whole,/(Original request|İlk talep).*13 (slabs|plaka).*61[,.]20 m²/);
    assert.match(whole,/13 slabs from K8821|K8821 bloğundan 13 plaka/);
    assert.doesNotMatch(whole,/Entire lot|Lotun tamamı/);
    console.log(width,'area query, email, WhatsApp, duplicate, photo, replacement, and shortfall passed');
  }finally{await close()}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try{for(const w of [1440,390])await test(browser,w)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
