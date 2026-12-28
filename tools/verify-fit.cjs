// Deterministic buyer journeys. All requests are intercepted by verify-journeys.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright');
const {handoff,open,settle,checkSize,dismiss}=require('./verify-journeys.cjs');
const {tundra,roots}=require('../tests/size-fixture.cjs');
const fixture=JSON.parse(fs.readFileSync(path.join(process.env.STOCK_REFERENCE,'Sample-lots.json')));
for(const p of fixture.products){
  const {base,veins}=p.unverifiedExampleColors;
  delete p.unverifiedExampleColors;
  delete p.expectedMaterialType;
  if(p.code===tundra.code)Object.assign(p,tundra);
  if(p.code===roots.code)Object.assign(p,roots);
  Object.assign(p,{folderId:'example-'+p.code,baseColour:base,veinColours:veins,packingList:'fixture',dimensions:[],extraImages:[],videos:[],
    images:p.samplePhotos.map(name=>({fileId:path.basename(name,'.webp'),name}))});
}
const out=process.env.FIT_SCREENS;
if(out)fs.mkdirSync(out,{recursive:true});
const shot=async (p,name)=>{
  await settle(p);
  if(!out)return;
  await p.mouse.move(0,0);
  await p.evaluate(async()=>{await document.fonts.ready;document.querySelector('.preview-list-toast:popover-open')?.hidePopover()});
  await p.screenshot({path:path.join(out,name+'.png')});
};
async function type(p,value){
  await p.fill('#searchInput',value);await p.locator('#searchInput').blur();await settle(p);
}
async function show(p){
  await p.click('#advancedFiltersToggle');
  await p.waitForSelector('#previewFilters[open]');
}
async function closed(p){
  await p.waitForFunction(()=>!document.querySelector('#previewFilters').open && !history.state?.lucraDrawer);
  await settle(p);
}
async function commit(p){
  await p.locator('#previewFilters input:focus').evaluateAll(inputs=>inputs.forEach(input=>input.blur()));
  await settle(p);
  await p.click('#previewApply');await closed(p);
}
async function size(p,w=180){
  if(!await p.isVisible('#minSlabLength'))await p.click('.size-limits > summary');
  await p.fill('#minSlabLength','300');await p.fill('#minSlabWidth',String(w));await p.locator('#minSlabWidth').blur();
}
const saved=p=>p.evaluate(()=>JSON.stringify(localStorage));
const nCards=p=>p.locator('.card:not(.partial-match)').count();
async function badge(p,n){
  const counter=p.locator('.preview-filter-count');
  assert.equal(await counter.isVisible(),n>0);
  if(n)assert.equal(await counter.innerText(),String(n));
  assert.equal(await p.evaluate(()=>LucraDrawer.count()),n);
}
async function position(p){
  await p.evaluate(async()=>{document.activeElement?.blur();window.scrollTo(0,0);await document.fonts.ready});
  await settle(p);
  await p.waitForTimeout(70);
  const result=await p.evaluate(()=>{
    const first=document.querySelector('.card-image').getBoundingClientRect();
    const header=getComputedStyle(document.querySelector('.site-header'));
    return {y:first.top,header:header.backgroundColor,scroll:scrollY,width:document.documentElement.scrollWidth-innerWidth,
      hidden:!document.querySelector('#presentationCollection').getClientRects().length};
  });
  assert.equal(result.scroll,0);assert.ok(result.width<=1);assert.equal(result.header,'rgb(255, 255, 255)');assert(result.hidden);
  return result.y;
}
async function matrix(b,engine,w,dark){
  const h=({320:568,390:844,430:932,844:390,768:1024,1024:768,1366:768,1440:900})[w];
  const {page:p,close}=await open(b,w,h,'',fixture);
  const tag=engine+'-'+w+(dark?'-dark':'-light');
  try{
    if(dark)await p.click('#buyerTheme');
    await p.evaluate(()=>scrollTo(0,0));
    await p.click('[data-material=marble]');
    const offsets=[];
    for(const bookmarks of [0,2]){
      if(bookmarks){
        for(const code of ['K6136','K5567'])await p.locator('.card').filter({hasText:code}).locator('.card-collection-toggle').click();
        assert.equal(await p.locator('dialog[open]').count(),0);
        await show(p);await p.click('#previewReset');await commit(p);
      }
      await badge(p,0);
      offsets.push(await position(p));
      const baseline=await nCards(p),stored=await saved(p);
      await show(p);
      const box=await p.locator('#previewFilters').boundingBox();
      assert(w<=720?Math.abs(box.y+box.height-h)<2:Math.abs(box.x+box.width-w)<2&&box.width<500,JSON.stringify(box));
      assert.equal(await p.locator('#bookmatchFilter').count(),0);
      const finish=await p.locator('#surfaceFilter').boundingBox();
      const panel=await p.locator('#advancedFilters').boundingBox();
      assert(Math.abs(panel.width-finish.width)<2);
      await p.selectOption('#surfaceFilter','Honed');
      assert.equal(await nCards(p),baseline);assert.equal(await saved(p),stored);
      await commit(p);
      await badge(p,1);offsets.push(await position(p));
      await show(p);
      await p.click('[data-filter=available]');await p.click('[data-colour=Grey]');await p.click('[data-colour=Beige]');
      await commit(p);
      await badge(p,3);
      await show(p);await size(p);await p.selectOption('#sortSelect','name');
      const prospective=await p.innerText('#previewApply');
      await commit(p);
      assert.equal(prospective,'Show '+(await nCards(p))+' lots');
      await badge(p,4);offsets.push(await position(p));
      if(bookmarks){
        await shot(p,tag+'-closed');
        await show(p);
        await p.evaluate(()=>document.querySelector('#previewFilterBody').scrollTop=0);
        await shot(p,tag+'-open');
        await p.click('[data-colour=Beige]');await commit(p);await badge(p,4);
        await show(p);await p.click('[data-colour=Grey]');await commit(p);await badge(p,3);
        await show(p);await p.click('[data-colour=Grey]');await p.selectOption('#sortSelect','area');await commit(p);await badge(p,4);
        await p.click('#catalogView [data-columns="2"]');await badge(p,4);
      }
    }
    const drift=Math.max(...offsets)-Math.min(...offsets);
    console.log(tag,'photo',JSON.stringify(offsets),'range',drift);
    assert(drift<=2,tag+' photo moved '+drift);
    await p.addStyleTag({content:'body .discovery-bar *,body #previewFilters :is(label,summary,button,input,select), body #productGrid .card-info :is(.card-name,.card-code,.card-specs,.card-meta,.fit-label){font-size:20px!important} #catalogView button {font-size:0!important}'});
    await checkSize(p,tag+'-enlarged');
    await show(p);await checkSize(p,tag+'-enlarged-drawer');
    const btn=await p.locator('#previewApply').boundingBox();
    assert(btn.y+btn.height<=h+1 && btn.width>=44);
    await p.keyboard.press('Escape');await closed(p);
    await p.reload();await p.waitForSelector('.card');
    assert.equal(await p.getAttribute('#buyerTheme','aria-pressed'),String(dark));
    await badge(p,4);
  }finally{await close()}
}

const codes=p=>p.locator('.card:not(.partial-match) .card-code').allTextContents();
const list=w=>w<960?'#previewList':'#desktopMyList';
const plan=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(LucraContainerCore.draftKey)));
async function quoteCheck(p,tag) {
  const mode='[data-quote-mode]',amount='[data-quote-quantity]';
  const consent='[data-confirm-fit]',warning='.quote-stock-warning';
  const text='Only 37 slabs meet 300 × 180 cm. Ask Sales about the remaining 3.';
  await p.click('#requestQuote');
  await p.selectOption(mode,'slabs');
  await p.fill(amount,'37');assert(!await p.isVisible(warning));
  await p.fill(amount,'38');assert.match(await p.innerText(warning),/remaining 1\./);
  await p.check(consent);
  await p.fill(amount,'40');assert(!await p.isChecked(consent));
  assert.equal(await p.innerText(warning),text);
  await p.locator(amount).blur();
  await checkSize(p,tag+'-quote');
  await shot(p,tag+'-warning');
  await p.selectOption(mode,'entire');
  assert.match(await p.innerText(warning),/remaining 20\./);
  await p.selectOption(mode,'bundles');await p.fill(amount,'1');
  assert.match(await p.innerText(warning),/confirm the bundle/);
  await p.selectOption(mode,'slabs');await p.fill(amount,'40');
  await p.fill('#quoteContactName','Local review');
  await p.fill('#quoteEmail','review@example.test');
  await p.evaluate(()=>{window.draft=null});
  await p.click('#emailShortlistQuote');
  assert.equal(await p.evaluate(()=>window.draft),null);
  await p.check(consent);
  await handoff(p,'#emailShortlistQuote');
  const mail=new URL(await p.evaluate(()=>window.draft));
  const body=mail.searchParams.get('body');
  assert.doesNotMatch(body,/Ask Sales/);assert.match(body,/remaining 3/);assert.match(body,/Requested: 40 slabs/);
  assert.match(body,/K6136/);assert.match(body,/fit=/);
  await handoff(p,'#whatsappShortlistQuote');
  assert.equal(new URL(await p.evaluate(()=>window.draft)).searchParams.get('text'),body);
  await handoff(p,'#copyQuoteDraft');
  assert.equal(await p.evaluate(()=>window.copied),body);
  await p.click('.quote-item .needs-control');await p.click('.requirements-editor [value=clear]');
  await p.waitForSelector(warning,{state:'hidden'});
  await dismiss(p,'#shortlistQuoteDialog');await p.waitForFunction(()=>!history.state?.__lucraQuote);
  await dismiss(p,'#productDialog');
}
async function fitPlan(b,engine,w){
  const {page:p,close}=await open(b,w,w<960?818:900,'',fixture);
  const tag=engine+'-'+w;
  try{
    const title=await p.title();
    if(w<960){
      await p.tap('#previewSearch');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'searchInput');
    }
    await type(p,'K 6136');
    assert.match(await p.getAttribute('.card .photo-add','title'),/Whole-lot estimate/);
    await show(p);await size(p);await commit(p);
    assert.deepEqual(await codes(p),['K6136']);
    assert.equal(await p.innerText('.fit-label'),'37 of 57 slabs fit · 207.98 m²');
    assert.match(await p.innerText('.card-meta'),/57 slabs/);
    const estimate=await p.getAttribute('.card .photo-add','title');
    assert.match(estimate,/Size-based estimate · Packing group K6136/);
    assert.equal(await p.locator('.photo-add').evaluate(el=>Math.min(el.offsetWidth,el.offsetHeight)),44);
    await p.click('.card-collection-toggle');
    await p.click('.preview-list-toast button');
    assert.equal(await p.getAttribute('.card-collection-toggle','aria-pressed'),'false');
    await p.click('.card-collection-toggle');
    assert(!await p.isVisible('#productDialog'));
    await p.click('.card-product-link');
    assert.equal(await p.getAttribute('#photoPicker .photo-add','title'),estimate);
    assert.match(await p.innerText('#fitSummary'),/300 × 180 cm.*37 of 57/);
    await p.click('#technicalDetails summary');
    assert.equal(await p.innerText('#dialogPairing dd'),'Bookmatched');
    assert.equal(await p.innerText('#dialogSurface'),'Honed');
    await handoff(p,'#whatsappProduct');
    const ask=new URL(await p.evaluate(()=>window.draft)).searchParams.get('text');
    assert.match(ask,/300 × 180 cm/);assert.match(ask,/photo=.*fit=|fit=.*photo=/);
    await quoteCheck(p,tag);
    await p.waitForFunction(old=>document.title===old,title);
    await p.click('.photo-add');
    await p.click('.bundle-review [value=cancel]');
    assert(!(await plan(p))?.lots.length);
    await p.click('.photo-add');
    await p.click('.bundle-review [value=accept]');
    assert(!await p.isVisible('#productDialog'));
    assert.match(await p.innerText('.cb-notice-explanation'),/37 of 57 slabs fit.*Confirm packing.*Provisional/i);
    await shot(p,tag+'-added');
    await p.click('[data-cb-undo]');assert(!(await plan(p))?.lots.length);
    await p.click('.photo-add');
    await p.click('.bundle-review [value=accept]');
    await p.click('[data-cb-review]');
    await p.waitForSelector('#cbWorkspace[open]');
    assert.match(await p.innerText('#cbLots'),/300 × 180 cm.*37 of 57/);
    await checkSize(p,tag+'-plan');
    await p.click('#cbLots [data-requirements]');
    await p.locator('.requirements-editor input').first().fill('295');
    await p.click('.requirements-editor [value=save]');
    await p.waitForFunction(()=>document.querySelector('#cbLots').innerText.includes('295 × 180'));
    await p.click('#cbLots [data-requirements]');
    await p.locator('.requirements-editor input').first().fill('300');
    await p.click('.requirements-editor [value=save]');
    await p.waitForFunction(()=>document.querySelector('#cbLots').innerText.includes('300 × 180'));
    await p.click('#cbReviewQuote');
    await handoff(p,'#cbRequest [data-whatsapp]');
    const message=new URL(await p.evaluate(()=>window.draft)).searchParams.get('text');
    assert.match(message,/300 × 180 cm/);assert.match(message,/K6136.*6 of 6.*confirm packing/i);
    await p.click('#cbRequest [data-close]');
    await p.click('#cbShare');
    const sharedPlan=new URL(await p.evaluate(()=>window.copied));
    assert.match(sharedPlan.hash,/^#plan=/);
    await dismiss(p,'#cbWorkspace');
    await p.reload();await p.waitForSelector('.card');
    assert.deepEqual((await plan(p)).lots[0].needs.slice(0,2),[300,180]);
    await type(p,'K5080');await show(p);await size(p,190);
    if(!await p.isVisible('#minSlabs'))await p.click('.size-limits .drawer-more summary');
    await p.fill('#minSlabs','10');await commit(p);
    assert.equal(await nCards(p),0);
    assert.equal(await p.innerText('.partial-match .fit-label'),'4 of 24 slabs fit · 22.80 m²');
    await show(p);await p.fill('#minSlabs','4');await commit(p);
    assert.deepEqual(await codes(p),['K5080']);
    await p.click('.card-collection-toggle');
    await p.click('.photo-add');
    assert.match(await p.innerText('.cb-notice-explanation'),/Selected load: 4 of 4 fit/);
    await p.click('[data-cb-review]');
    await p.click('#cbReviewQuote');await handoff(p,'#cbRequest [data-copy]');
    const copied=await p.evaluate(()=>window.copied);
    assert.match(copied,/K6136.*300 × 180/);assert.match(copied,/K5080.*300 × 190/);
    await p.click('#cbRequest [data-close]');
    await dismiss(p,'#cbWorkspace');
    await show(p);await p.click('#previewReset');await commit(p);
    await p.click(list(w));
    await p.waitForSelector('#previewListDialog[open]');
    assert.match(await p.innerText('#presentationCollectionItems'),/300 × 180 cm/);
    const first=p.locator('#previewListDialog .needs-control').first();
    await first.click();
    await p.locator('.requirements-editor input').first().fill('287');
    await p.keyboard.press('Escape');
    assert.match(await first.innerText(),/300 × 180/);
    await p.click('.preview-list-utilities summary');
    await p.click('.preview-share-list');
    const link=new URL(await p.evaluate(()=>window.copied));
    assert.equal(link.searchParams.getAll('fit').length,2);
    const other=await open(b,w,844,link.search,fixture);
    try{
      assert.equal(await nCards(other.page),2);
      assert.match(await other.page.innerText('#productGrid'),/37 of 57/);
      assert.match(await other.page.innerText('#productGrid'),/4 of 24/);
    }finally{await other.close()}
    await p.click('.preview-compare-list');
    assert.match(await p.innerText('.preview-comparison'),/37 of 57/);
    await dismiss(p,'.preview-comparison');
    await p.click('#requestPresentationQuote');
    assert.equal(await p.locator('.quote-item').count(),2);
    for(const item of await p.locator('.quote-item').all())await item.locator('select').selectOption('entire');
    assert.match(await p.innerText('#shortlistQuoteItems'),/remaining 20/);
    await dismiss(p,'#shortlistQuoteDialog');
    await p.waitForFunction(()=>!history.state?.__lucraQuote);
    await p.click('#buildContainerFromList');
    await p.waitForSelector('#cbListReview input:visible');
    assert.ok(await p.isDisabled('#cbListConfirm'));
    await p.check('#cbListReview input');
    await p.waitForSelector('#cbListConfirm:enabled');
    assert.match(await p.innerText('#cbListLots'),/300 × 180/);
    await dismiss(p,'#cbListSelection');
    await dismiss(p,'#previewListDialog');
    const own=await plan(p);
    assert.deepEqual(own.lots.map(entry=>entry.needs.slice(0,2)),[[300,180],[300,190]]);
    await p.goto(new URL('/?test=shared'+sharedPlan.hash,p.url()).href);
    await p.waitForSelector('#cbWorkspace[open]');
    assert.match(await p.innerText('#cbLots'),/37 of 57/);
    assert.doesNotMatch(await p.innerText('#cbLots'),/K5080/);
    await dismiss(p,'#cbWorkspace');
    assert.deepEqual(await plan(p),own);
    console.log(tag,'fit, Undo, quote consent and drafts, My List, shared selection and protected plan passed');
  }catch(e){await shot(p,tag+'-fit-error');throw e}finally{await close()}
}

async function filterInputs(b,w){
  const {page:p,close}=await open(b,w,844,'?lang=en',fixture);
  try{
    const all=await nCards(p);
    await show(p);
    await p.click('.drawer-other > summary');
    await p.selectOption('#materialFilter','onyx');
    assert.equal(await p.innerText('#previewApply'),'Show 1 lot');
    await p.click('#previewReset');
    assert.equal(await p.inputValue('#materialFilter'),'all');
    assert.equal(await p.innerText('#previewApply'),'Show '+all+' lots');
    await commit(p);
    assert.equal(await nCards(p),all);

    await p.click('[data-material=onyx]');
    await show(p);await p.click('#previewReset');
    assert.equal(await nCards(p),1,'reset is a draft until applied');
    await p.keyboard.press('Escape');await closed(p);
    assert.equal(await p.inputValue('#materialFilter'),'onyx');
    await show(p);await p.click('#previewReset');await commit(p);
    await p.reload();await p.waitForSelector('.card');
    assert.equal(await nCards(p),all);
    assert.equal(await p.getAttribute('[data-material=all]','aria-pressed'),'true');

    await p.click('#buyerLanguage');await p.waitForSelector('html[lang=tr] .card');
    await type(p,'K5080');
    await show(p);await p.click('.size-limits > summary');
    const length=p.locator('#minSlabLength');
    // Type one character at a time to catch browsers silently dropping the comma.
    await length.pressSequentially('299,5');
    assert.equal(await length.inputValue(),'299.5');
    await p.fill('#minSlabWidth','189,5');
    assert.equal(await p.innerText('#previewApply'),'1 lot göster');
    await length.fill('300,1');
    assert.equal(await p.innerText('#previewApply'),'0 lot göster');
    await length.fill('299.5');
    await p.click('.size-limits .drawer-more > summary');
    await p.fill('#minArea','1,25');
    await p.fill('#maxArea','500,123');
    await p.click('#previewApply');
    assert.ok(await p.isVisible('#previewFilters[open]'),'area precision is still validated');
    await p.fill('#maxArea','500,50');
    await commit(p);
    assert.deepEqual(await codes(p),['K5080']);
    await p.reload();await p.waitForSelector('.card');
    assert.equal(await length.inputValue(),'299.5');
    assert.equal(await p.inputValue('#minSlabWidth'),'189.5');
    assert.equal(await p.inputValue('#minArea'),'1.25');
    assert.equal(await p.inputValue('#maxArea'),'500.50');
    console.log(w,'material reset, cancel, decimal inputs, precision and reload passed');
  }finally{await close()}
}

async function filters(b,engine,w){
  const tag=engine+'-'+w;
  const stock=structuredClone(fixture);
  const sample=stock.products.find(l=>l.code==='K3619');
  sample.lines[1].finish=sample.lines[1].surfaceType='Polished';
  sample.lines[0].widthCm=null;
  stock.products.find(l=>l.code==='L1010').folderName='Red Jasper L1010 Sold';
  const {page:p,close}=await open(b,w,844,'',stock);
  try{
    const all=await nCards(p);
    await show(p);
    await p.click('.drawer-other > summary');
    await p.click('[data-filter=sold]');await commit(p);
    assert.deepEqual(await codes(p),['L1010']);
    assert.equal(await p.locator('.card .photo-add').count(),0);
    await p.click('.card-product-link');assert(!await p.isVisible('#whatsappProduct'));
    await p.click('#requestQuote');
    assert(!await p.isVisible('#shortlistQuoteDialog'));
    assert.match(new URL(await p.evaluate(()=>window.draft)).searchParams.get('text'),/similar/i);
    await dismiss(p,'#productDialog');
    await show(p);await p.click('#previewReset');await commit(p);
    await p.evaluate(()=>localStorage.setItem('lucraResponsiveBrowsing',JSON.stringify({fields:{surfaceFilter:'Bookmatched',bookmatchFilter:'bookmatched'}})));
    await p.reload();await p.waitForSelector('.card');
    assert.equal(all,await nCards(p));await badge(p,0);
    assert.doesNotMatch(await p.innerText('#productGrid'),/bookmatch/i);
    for(const [q,result] of [['K 6136',['K6136']],['white dolomite',['K4210']],['grey marble honed',['K5080','K5567','K6136']],['gray marble honed',['K5080','K5567','K6136']],['onyx',['K3653']],['traonyx',['K6210']]]){
      await type(p,q);
      const found=await codes(p);
      if(q.endsWith('marble honed'))assert.equal(found.at(-1),'K5567','grey veins follow base matches');
      assert.deepEqual(found.sort(),result,q);
    }
    for(const [code,pair] of [['K4210','Bookmatched'],['K5301',''],['K3619','Bookmatching varies by bundle']]){
      await type(p,code);
      assert.doesNotMatch(await p.innerText('.card'),/bookmatch/i);
      await p.click('.card-product-link');
      if(pair)await p.click('#technicalDetails summary');
      assert.equal(await p.innerText('#dialogPairing dd'),pair);
      assert.equal(await p.isVisible('#dialogPairing'),!!pair);
      if(code==='K4210')assert(!await p.isVisible('#dialogSurface'));
      await dismiss(p,'#productDialog');
    }
    await show(p);await size(p);await commit(p);
    await p.click('.card-product-link');await p.click('#requestQuote');
    await p.selectOption('[data-quote-mode]','entire');
    assert.match(await p.innerText('.quote-stock-warning'),/incomplete/);
    await dismiss(p,'#shortlistQuoteDialog');await p.waitForFunction(()=>!history.state?.__lucraQuote);
    await dismiss(p,'#productDialog');
    await type(p,'');await show(p);await p.click('#previewReset');await commit(p);
    await p.goto(new URL('/?bookmatchFilter=bookmatched&surfaceFilter=Honed&status=available&tracking=ok',p.url()).href);
    await p.waitForSelector('.card');await badge(p,2);
    assert(!p.url().includes('bookmatch'));assert(p.url().includes('tracking=ok'));
    assert.deepEqual((await codes(p)).sort(),['K5080','K5567','K6136']);
    const before=await saved(p),url=p.url();
    for(const method of ['x','back','outside','escape','swipe']){
      await p.focus('#advancedFiltersToggle');await p.keyboard.press('Enter');
      await p.waitForSelector('#previewFilters[open]');
      await p.click('#previewReset');
      assert.equal(await p.inputValue('#surfaceFilter'),'all');
      assert.equal(p.url(),url);
      assert.equal(await saved(p),before);
      assert.equal(await nCards(p),3);
      if(method==='x')await p.click('#previewFilters [data-preview-close]');
      if(method==='back')await p.goBack();
      if(method==='outside')await p.mouse.click(2,2);
      if(method==='escape')await p.keyboard.press('Escape');
      if(method==='swipe')await p.locator('#previewFilters header').evaluate(el=>{
        for(const [name,x,y] of [['touchstart',0,0],['touchend',innerWidth>720?100:0,innerWidth<=720?100:0]]){
          const e=new Event(name,{bubbles:true});
          e.changedTouches=e.touches=[{clientX:x,clientY:y}];el.dispatchEvent(e);
        }
      });
      await closed(p);await badge(p,2);
      await p.waitForFunction(()=>document.activeElement.id==='advancedFiltersToggle');
      assert.equal(await p.inputValue('#surfaceFilter'),'Honed');
      assert.equal(await p.getAttribute('[data-filter=available]','aria-pressed'),'true');
      assert.equal(await saved(p),before);
    }
    await show(p);await p.selectOption('#surfaceFilter','all');
    await p.selectOption('#sortSelect','name');await commit(p);
    await p.click('[data-material=marble]');
    await type(p,'Travertine');
    assert.equal(await nCards(p),0);
    assert.equal(await p.inputValue('#materialFilter'),'marble');
    await p.getByRole('button',{name:'Show 1 Travertine lot',exact:true}).click();
    await p.locator('#searchInput').blur();
    assert.equal(await p.inputValue('#searchInput'),'Travertine');
    assert.deepEqual(await codes(p),['K5301']);await badge(p,1);
    await p.click('[data-material=travertine]');
    await p.click('.card-collection-toggle');
    await show(p);await p.click('#previewReset');await commit(p);
    assert.equal(await p.inputValue('#sortSelect'),'name');
    assert.equal(await p.inputValue('#materialFilter'),'all');
    assert.equal(await p.inputValue('#searchInput'),'Travertine');
    await type(p,'no such material 922222');
    await p.click('#editFilters');await p.keyboard.press('Escape');await closed(p);
    await p.click('#emptyClearFilters');await p.locator('#searchInput').blur();
    assert.equal(await p.inputValue('#sortSelect'),'name');
    assert.equal(await p.inputValue('#searchInput'),'');
    assert.equal(await nCards(p),all);
    assert.equal(await p.locator('.card-collection-toggle[aria-pressed=true]').count(),1);
    await p.click('#buyerLanguage');await p.waitForSelector('html[lang=tr] .card');
    await show(p);assert.match(await p.innerText('#previewFilters'),/Yüzey işlemi/);
    assert.doesNotMatch(await p.innerText('#previewFilters'),/bookmatch|kitap eşleme/i);
    await p.click('.drawer-other > summary');
    assert(!await p.isVisible('#packingFilter'));
    for(const id of ['mediaFilter','dimensionFilter','materialFilter'])assert(await p.isVisible('#'+id),id);
    await checkSize(p,tag+'-tr-drawer');
    await p.selectOption('#surfaceFilter','Honed');await commit(p);await badge(p,1);
    await checkSize(p,tag+'-tr');
    console.log(tag,'legacy filters, mixed lots, missing dimensions, dismissal, conflict, reset and Turkish passed');
  }catch(e){await shot(p,tag+'-filters-error');throw e}finally{await close()}
}

async function journeys(b,engine) {
  for(const w of [390,1440]){
    await filterInputs(b,w);
    await fitPlan(b,engine,w);
    await filters(b,engine,w);
  }
}

async function start(){
  for(const engine of process.argv.slice(2)){
    const b=engine==='chrome'?await pw.chromium.launch({channel:'chrome'}):await pw[engine].launch();
    try{
      if(!process.env.SKIP_MATRIX)for(const w of [390,1440,320,430,1366,1024,768,844])for(const dark of [false,true])await matrix(b,engine,w,dark);
      if(!process.env.ONLY_MATRIX)await journeys(b,engine);
    }finally{await b.close()}
  }
}
module.exports={fixture,type,show,commit,size};
if(require.main===module)start().catch(e=>{console.error(e);process.exitCode=1});
