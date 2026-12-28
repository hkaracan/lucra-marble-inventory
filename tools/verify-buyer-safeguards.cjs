// Isolated buyers on synthetic stock. All handoffs are intercepted by verify-journeys.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {open,checkSize,handoff,dismiss,origin}=require('./verify-journeys.cjs');
const {lot}=require('../tests/size-fixture.cjs');

function sample(code,materialCategory='marble',width=180){
  return {...lot(code,[[1,64,300,width]]),materialCategory,name:materialCategory==='marble'?'White Marble':'Silver Travertine',
    thicknessMm:20,dimensions:['300 × '+width+' cm'],packingList:'fixture',
    images:[{fileId:code,name:'1.jpg',number:1}],videos:[],extraImages:[]};
}

async function run(browser,width){
  const touch=width<500,height=touch?844:900;
  const data={products:[sample('K8101'),sample('K8102'),sample('K8103','travertine')]};
  const {page:p,close}=await open(browser,width,height,'',data);
  const act=(page,selector)=>touch?page.tap(selector):page.click(selector);
  const list=page=>act(page,touch?'#previewList':'#desktopMyList');
  const save=async code=>{
    const card=p.locator('.card').filter({hasText:code});
    if(!touch)await card.hover();
    const button=card.locator('.card-collection-toggle');
    await (touch?button.tap():button.click());
    return button.getAttribute('aria-pressed');
  };
  let shared;
  try{
    await act(p,'[data-material="marble"]');
    await act(p,'#quickAvailable');
    await act(p,'#advancedFiltersToggle');
    await act(p,'.size-limits summary');
    await p.fill('#minFitArea','300');
    await act(p,'#previewApply');
    assert.equal(await save('K8101'),'true');
    await list(p);
    await act(p,'#editListTitle');
    await p.fill('#presentationCollectionName','Home kitchen');
    await act(p,'#editListTitle');
    await act(p,'#requestPresentationQuote');
    await p.selectOption('[data-quote-mode]','slabs');
    await p.fill('[data-quote-quantity]','2');
    await act(p,'#quoteOptional summary');
    const fields={quoteContactName:'Local Buyer',quoteEmail:'buyer@example.test',quoteDelivery:'Miami',quoteNotes:'Pair for vanity'};
    for(const [id,value] of Object.entries(fields))await p.fill('#'+id,value);
    await p.goBack();
    await p.waitForSelector('#shortlistQuoteDialog',{state:'hidden'});
    await p.goForward();
    await p.waitForSelector('#shortlistQuoteDialog[open]');
    assert.equal(await p.inputValue('[data-quote-quantity]'),'2');
    for(const [id,value] of Object.entries(fields))assert.equal(await p.inputValue('#'+id),value);
    assert.ok(await p.isVisible('#quoteNotes'));
    const persisted=await p.evaluate(()=>JSON.stringify([history.state,location.href,localStorage,sessionStorage]));
    for(const value of Object.values(fields))assert.ok(!persisted.includes(value));
    await p.goto(origin+'?collection=drive-K8102&title=Hotel');
    await p.waitForSelector('#clearCollection');
    await Promise.all([p.waitForURL(origin),act(p,'#clearCollection')]);
    await p.waitForSelector('.card');
    await list(p);
    assert.equal(await p.textContent('#presentationCollectionTitle'),'Home kitchen');
    await p.waitForSelector('#previewListDialog .project-switch:visible');
    assert.doesNotMatch(await p.innerText('#previewListDialog'),/K8102|Hotel/);
    await dismiss(p,'#previewListDialog');
    assert.equal(await save('K8102'),'true');
    await list(p);
    await act(p,'#buildContainerFromList');
    await act(p,'#cbListConfirm');
    await p.waitForSelector('#cbWorkspace[open]');
    assert.match(await p.innerText('#cbFitCaption'),/Marble/);
    assert.doesNotMatch(await p.innerText('#cbRail'),/K8103/);
    const gap='118.8 of 300 m² planned · 181.2 m² short';
    assert.ok((await p.innerText('#cbShipmentTotal')).includes(gap));
    await act(p,'#cbReviewQuote');
    await p.waitForSelector('#cbRequest[open]');
    assert.ok((await p.innerText('#cbRequest')).includes(gap));
    await handoff(p,'#cbRequest [data-copy]');
    const copy=await p.evaluate(()=>window.copied);
    assert.ok(copy.includes(gap));
    shared=new URL(copy.split('\n').find(line=>line.includes('#plan='))).hash;
  }finally{await close()}

  for(const changed of [false,true]){
    if(changed)data.products[0]=sample('K8101','marble',165);
    const recipient=await open(browser,width,height,shared,data);
    const q=recipient.page;
    try{
      await q.waitForSelector('#cbRequest[open]');
      assert.equal(await q.locator('#cbRequest footer button:disabled').count(),changed?4:0);
      if(changed){
        assert.match(await q.innerText('#cbRequest'),/packing changed/);
        await checkSize(q,'updated-shared-plan-'+width);
        await act(q,'[data-cq-confirm]');
      }
      await handoff(q,'#cbRequest [data-copy]');
      assert.equal((await q.evaluate(()=>window.copied)).includes(shared),!changed);
    }finally{await recipient.close()}
  }

  const stale=await open(browser,width,height,'',data);
  try{
    const a=stale.page,b=await a.context().newPage();
    await a.route('**/api/media?*',r=>r.fulfill({path:require.resolve('../public/karmania-0.jpg')}));
    if(!touch)await a.locator('.card').first().hover();
    await act(a,'.card-collection-toggle');
    await act(a,'.card-product-link');
    await b.goto(origin);
    await b.waitForSelector('.card');
    await list(b);
    await act(b,'.project-bar .project-switch');
    await act(b,'#projectPanel button:text-is("New project")');
    await b.fill('#projectPanel input:not([type=file])','New buyer');
    await Promise.all([b.waitForEvent('load'),act(b,'#projectPanel button:text-is("Save")')]);
    await a.bringToFront();
    await act(a,'#preferPhoto');
    assert.equal(await a.getAttribute('#preferPhoto','aria-pressed'),'false');
    assert.match(await a.innerText('#pickStatus'),/Not saved/);
    await act(a,'#dialogClose');
    await list(a);
    await act(a,'#requestPresentationQuote');
    assert.equal(await a.locator('[data-include-picks]').count(),0);
    await dismiss(a,'#shortlistQuoteDialog');
    await dismiss(a,'#previewListDialog');
    const toggle=a.locator('.card-collection-toggle').nth(1);
    if(!touch)await a.locator('.card').nth(1).hover();
    await (touch?toggle.tap():toggle.click());
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    assert.match(await a.innerText('.preview-list-toast'),/not saved/);
    assert.equal(await a.isVisible('.preview-list-toast button'),false);
  }finally{await stale.close()}
  console.log(width,'Private and shared lists, draft recovery, stale tab, material scope, area totals and repacked links passed');
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try{for(const width of [1440,390])await run(browser,width)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
