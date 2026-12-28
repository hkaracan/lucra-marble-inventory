// Local, intercepted buyer journeys. No Drive access, customer messages or real stock edits.
const assert=require('node:assert/strict');
const path=require('node:path');
const {open,checkSize,dismiss,handoff}=require('./verify-journeys.cjs');
const {lot}=require('../tests/size-fixture.cjs');
const pw=require('playwright');
const fixture=()=>({syncedAt:new Date().toISOString(),products:[
  {...lot('K9876',[[1,8,310,180],[2,6,295,175]]),name:'White marble',folderName:'White marble K9876',
    images:Array.from({length:14},(_,i)=>({fileId:'img'+(i+1),number:i+1,name:(i+1)+'.jpg'})),
    dimensions:['310 × 180 cm','295 × 175 cm'],packingList:'fixture',videos:[],extraImages:[]},
  {folderId:'other',name:'Grey marble',code:'K9875',images:[],videos:[],extraImages:[]}
]});
const panel='#quoteStockCheck';
async function print(p,selector,{photos=false,amounts=false}={}){
  await p.evaluate(()=>{window.printed=false;window.print=()=>{window.printed=true}});
  await p.click(selector);
  if(amounts)await p.check('.sheet-options [data-amounts]');
  if(photos||amounts)await p.click(photos?'.sheet-options .primary':'.sheet-options [data-overview]');
  await p.waitForFunction(()=>window.printed);
  await p.emulateMedia({media:'print'});
  const sheet=p.locator('.print-ready');
  assert.ok(await sheet.isVisible());
  const pages=sheet.locator('.sheet-page');
  assert.equal(await pages.locator('.sheet-bottom svg').count(),await pages.count());
  for(const url of await pages.locator('.sheet-bottom>a').evaluateAll(links=>links.map(a=>a.href))){
    assert.match(url,/^https:\/\/inventory\.lucramarble\.com\/beta\/(?:\?lang=tr)?#bundle-drive-/);
  }
  const text=await sheet.innerText();
  assert.doesNotMatch(text,/example\.test|drive\.google|Secret project|NaN|undefined/);
  const count=await pages.count();
  const photosShown=await pages.locator('figure a').evaluateAll(a=>a.map(el=>new URL(el.href).searchParams.get('photo')));
  await p.emulateMedia({media:'screen'});
  await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await p.locator('.customer-document *').count(),0);
  return {text,count,photosShown};
}
async function run(browser,width,tr){
  const data=fixture(),lot=data.products[0],original=structuredClone(lot);
  const {page:p,close}=await open(browser,width,width<960?844:940,tr?'?lang=tr':'',data);
  const warning=async(selector,pattern)=>{
    await p.evaluate(()=>{delete window.draft;delete window.copied});
    await p.click(selector);
    await p.waitForSelector(panel+'[open] .stock-options .secondary');
    assert.match(await p.innerText(panel),pattern);
    assert.equal(await p.evaluate(()=>window.draft||window.copied),undefined);
  };
  try{
    await p.route('**/api/media?*',route=>route.fulfill({path:path.resolve(__dirname,'../public/karmania-0.jpg')}));
    const card=p.locator('.card').filter({hasText:'K9876'});
    await card.locator('.card-product-link').click();
    await p.click('#browsePhotos');
    for(const n of [7,8,9,10,11])await p.click('[data-pick="'+n+'"]');
    await dismiss(p,'#photoIndex');
    await p.click('#galleryMoreActions summary');
    const pdf=await print(p,'#printProduct',{photos:true});
    assert.deepEqual(pdf.photosShown,['img8','img9','img10','img11','img12']);
    assert.equal(pdf.count,2);
    assert.match(pdf.text,/310 × 180 cm/);
    lot.reserved=true;
    await warning('#whatsappProduct',tr?/Rezerve/:/Reserved/);
    await checkSize(p,'reserved-'+width);
    await dismiss(p,panel);
    delete lot.reserved;
    await handoff(p,'#copyQuestion');
    assert.match(await p.evaluate(()=>window.copied),/K9876/);
    // Cancel a delayed refresh before it can open a draft.
    let resume;
    const delayed=new Promise(resolve=>{resume=resolve});
    await p.route('**/data/inventory.json?*',async route=>{await delayed;await route.fulfill({json:data})},{times:1});
    await p.click('#whatsappProduct');
    await p.waitForSelector(panel+'[open]');
    await dismiss(p,panel);
    resume();
    await p.click('#requestQuote');
    await p.selectOption('[data-quote-mode]','entire');
    await p.fill('#quoteContactName','Local');await p.fill('#quoteEmail','local@example.test');
    await p.fill('#quoteDelivery','Secret project');
    lot.pcs=3;
    await warning('#emailShortlistQuote',/14 .*→ 3/);
    await checkSize(p,'quantity-'+width);
    await p.click(panel+' .primary');
    const alternative=new URL(await p.evaluate(()=>window.draft));
    assert.equal(alternative.protocol,'mailto:');
    assert.match(alternative.searchParams.get('body'),tr?/alternatif/:/alternatives/);
    assert.match(alternative.searchParams.get('body'),/14 (slabs|plaka) → 3 (slabs|plaka)/);
    assert.doesNotMatch(alternative.searchParams.get('body'),/(Entire lot|Lotun tamamı) · 14 |photo=|#plan=/);
    assert.equal(await p.inputValue('#quoteEmail'),'local@example.test');
    lot.pcs=14;
    lot.images[7].fileId='replacement';
    await warning('#copyQuoteDraft',tr?/fotoğraflar değişti/:/photos changed/);
    await dismiss(p,panel);
    lot.images=original.images;
    await p.route('**/data/inventory.json?*',r=>r.fulfill({status:503}),{times:1});
    await warning('#whatsappShortlistQuote',tr?/kontrol edilemedi/:/check stock/);
    await checkSize(p,'network-'+width);
    await p.click(panel+' .primary:first-child');
    await p.waitForFunction(()=>window.draft);
    assert.match(await p.evaluate(()=>window.draft),/^https:\/\/wa.me/);
    await dismiss(p,'#shortlistQuoteDialog');await dismiss(p,'#productDialog');
    await p.click(width<960?'#previewList':'#desktopMyList');
    await p.click('#requestPresentationQuote');
    await p.selectOption('[data-quote-mode]','slabs');
    await p.fill('[data-quote-quantity]','9');
    await p.fill('#quoteContactName','Local');await p.fill('#quoteEmail','local@example.test');
    lot.folderName+=' SOLD';
    await warning('#copyQuoteDraft',tr?/Satıldı/:/Sold/);
    await dismiss(p,panel);
    lot.folderName=original.folderName;
    data.products.shift();
    await warning('#copyQuoteDraft',tr?/listelenmiyor/:/No longer listed/);
    await dismiss(p,panel);
    data.products.unshift(lot);
    await handoff(p,'#copyQuoteDraft');
    assert.match(await p.evaluate(()=>window.copied),/9 (slabs|plaka)/);
    await dismiss(p,'#shortlistQuoteDialog');
    await p.click('.preview-list-utilities summary');
    const list=await print(p,'#printPresentationCollection',{amounts:true});
    assert.equal(list.count,1);
    assert.match(list.text,/9 (slabs|plaka)/);
    assert.doesNotMatch(list.text,/Preferred|Tercih/);
    await p.click('#buildContainerFromList');await p.click('#cbListConfirm');await p.click('#cbReviewQuote');
    const plan=await print(p,'#cbRequest [data-print]');
    assert.equal(plan.count,2);
    assert.match(plan.text,tr?/Planlanan/:/Planned/);
    lot.sqm=null;
    await warning('#cbRequest [data-copy]',tr?/Belirtilmemiş/:/Unlisted/);
    await p.click(panel+' .primary');
    assert.match(await p.evaluate(()=>window.copied),/m² → (Unlisted|Belirtilmemiş)/);
    assert.doesNotMatch(await p.evaluate(()=>window.copied),/#plan=|kg|Estimated load|Tahmini yük/);
    lot.sqm=original.sqm;
    await handoff(p,'#cbRequest [data-email]');
    assert.match(decodeURIComponent(await p.evaluate(()=>window.draft)),/#plan=/);
    // A request saved before the stock dropped must still explain the shortage after a reload.
    lot.pcs=3;
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('.card');
    await p.click(width<960?'#previewList':'#desktopMyList');
    await p.click('#requestPresentationQuote');
    assert.equal(await p.inputValue('[data-quote-quantity]'),'9');
    await p.fill('#quoteContactName','Local');await p.fill('#quoteEmail','local@example.test');
    await handoff(p,'#copyQuoteDraft');
    assert.match(await p.evaluate(()=>window.copied),tr?/9 plaka.*3 plaka/:/9 slabs.*3 slabs/);
    console.log(width,tr?'TR':'EN','stock, retry, preferences, lot/list/plan PDF and draft checks passed');
  }finally{await close()}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try{for(const w of [1440,390])await run(browser,w,w===390)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
