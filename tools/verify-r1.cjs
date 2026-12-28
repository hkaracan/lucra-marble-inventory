// Offline R1 acceptance checks. The harness blocks all non-local traffic.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {handoff,open,settle,dismiss,checkSize}=require('./verify-journeys.cjs');
const {fixture,type,show,commit,size}=require('./verify-fit.cjs');
const list=w=>w<960?'#previewList':'#desktopMyList';
const draft=p=>p.evaluate(()=>localStorage.getItem(LucraContainerCore.draftKey));
const codes=p=>p.locator('.card .card-code').allTextContents();
const aliases=[
  ['marble','mermer'],['travertine','traverten'],['onyx','oniks','oniks taşı','ONİKS TASI'],
  ['traonyx','traoniks'],['dolomite','dolomit'],['honed','honlu','honlanmış'],
  ['polished','cilalı','cilali','parlatılmış'],['brushed','fırçalı','fircali'],
  ['filled','dolgulu'],['raw','ham'],['grey marble honed','gri mermer honlu'],['K6136','K 6136']
];
async function languageTests(browser,w,locale){
  const {page:p,close}=await open(browser,w,844,'?lang='+locale);
  try{
    assert.equal(await p.getAttribute('html','lang'),locale);
    if(locale==='tr'){
      assert.equal(await p.getAttribute('#materialStrip','aria-label'),'Malzeme');
      assert.equal(await p.getAttribute('#catalogView [data-columns="1"]','aria-label'),'Satır başına 1 kart');
      assert.equal(await p.getAttribute('#modeSwitch','aria-label'),'Personel girişi');
      assert.match(await p.innerText('footer [data-i18n="footerTagline"]'),/doğal taşlar/);
    }
    await show(p);
    assert.equal(await p.innerText('#previewFiltersTitle'),locale==='tr'?'Filtreler':'Filters');
    assert.equal(await p.textContent('[data-filter=recent]'),locale==='tr'?'Yeni eklenenler':'Recently added');
    assert.deepEqual(await p.locator('#sortSelect :is([value="newest"],[value="oldest"])').allTextContents(),
      locale==='tr'?['Yeniden eskiye','Eskiden yeniye']:['New to old','Old to new']);
    await dismiss(p,'#previewFilters');
    const sets=await p.evaluate(groups=>groups.map(words=>words.map(query=>
      catalogueSearch().match(query).products.map(productKey).sort())),aliases);
    for(const [i,results] of sets.entries())for(const ids of results)assert.deepEqual(ids,results[0],aliases[i].join(' / '));
    console.log(locale,w,'alias counts',sets.map(group=>group[0].length).join(','));
    await type(p,'K6136');
    await p.click('.card .card-product-link');
    await p.waitForSelector('#productDialog[open]');
    assert.match(await p.innerText('#galleryExpand'),locale==='tr'?/Tam ekran/:/Fullscreen/);
    assert.match(await p.innerText('#galleryZoom'),locale==='tr'?/Yakınlaştır/:/Zoom/);
    assert.match(await p.textContent('.preview-bundle-availability'),locale==='tr'?/Lucra’dan teyit edin/:/confirm current availability/);
    await dismiss(p,'#productDialog');
    await type(p,'mermer');
    if(w>=960){
      await p.evaluate(()=>scrollTo(0,900));
      await p.waitForSelector('#headerSearch:visible');
      await p.focus('#headerSearch');await p.keyboard.press('Enter');
      await p.waitForFunction(()=>document.activeElement.id==='searchInput' && document.querySelector('#headerSearch').hidden);
      assert.equal(await p.inputValue('#searchInput'),'mermer');
    }
    await type(p,'');
    await p.click('[data-material=marble]');
    await type(p,'travertine');
    assert.equal((await codes(p)).length,0);
    const n=Number((await p.innerText('#relatedMaterials .primary')).match(/\d+/)[0]);
    assert.ok(n>0);
    await p.click('#relatedMaterials .primary');
    assert.equal((await codes(p)).length,n);
    assert.equal(await p.inputValue('#searchInput'),'travertine');
    await p.click('#contactSales');
    const mail=new URL(await p.getAttribute('#contactOptions [data-mail]','href'));
    assert.equal(mail.protocol,'mailto:');
    await p.click('#contactOptions [data-chat]');
    const chat=new URL(await p.evaluate(()=>window.draft));
    assert.equal(chat.searchParams.get('text'),mail.searchParams.get('body'));
    await p.goBack();
    await p.waitForSelector('#contactOptions',{state:'hidden'});
    assert.equal(await p.inputValue('#searchInput'),'travertine');
    await type(p,'');await p.click('#cbCartButton');
    for(const [en,tr] of aliases.slice(0,11)){
      const ids=async query=>{
        await p.fill('#cbLotSearch',query);await settle(p);
        return p.locator('#cbRail .cb-material button:first-child[data-photo]').evaluateAll(a=>a.map(e=>e.dataset.photo).sort());
      };
      assert.deepEqual(await ids(en),await ids(tr),en+' picker');
    }
    await p.locator('#cbLotSearch').blur();
    await dismiss(p,'#cbWorkspace');
  }finally{await close()}
}
function samples(){
  const stock=structuredClone(fixture);
  const primary=stock.products.find(l=>l.code==='K4210');
  const gold={...structuredClone(primary),folderId:'example-G1001',name:'Aurora Dolomite',code:'G1001',
    folderName:'Aurora Dolomite G1001',baseColour:'Gold',veinColours:['White'],thicknessMm:30};
  stock.products.push(gold);
  return stock;
}
async function colours(browser,w){
  const {page:p,close}=await open(browser,w,844,'',samples());
  try{
    await type(p,'white dolomite');
    assert.deepEqual(await codes(p),['K4210']);
    await type(p,'white');
    const cards=p.locator('.card').filter({hasText:/K4210|G1001/});
    assert.deepEqual(await cards.locator('.card-code').allTextContents(),['K4210','G1001']);
    assert.doesNotMatch(await cards.first().innerText(),/White veins/);
    assert.match(await cards.last().innerText(),/White veins/);
    await type(p,'dolomite');await show(p);
    await p.click('[data-colour=White]');await commit(p);
    assert.deepEqual(await codes(p),['K4210']);
    await show(p);await p.check('#includeVeins');await commit(p);
    assert.deepEqual(await codes(p),['K4210','G1001']);
    assert.match(await cards.last().innerText(),/White veins/);
    await cards.last().locator('.card-product-link').click();
    assert.match(await p.innerText('#dialogThicknessRow'),/30 mm/);
    assert.match(await p.innerText('#weightModel'),/Weight estimated at 20 mm.*Verify weight/);
    await p.click('#photoPicker .photo-add');
    await p.waitForSelector('.bundle-review[open]');
    assert.match(await p.innerText('.bundle-review'),/30 mm.*20 mm/);
    await dismiss(p,'.bundle-review');assert(!JSON.parse(await draft(p))?.lots.length);
    await dismiss(p,'#productDialog');
    await cards.first().locator('.card-product-link').click();
    assert.equal(await p.innerText('#dialogThickness'),'20 mm');
    assert.match(await p.innerText('#dialogThicknessRow'),/Standard thickness/);
    assert.match(await p.innerText('#weightModel'),/20 mm/);
    console.log(w,'base, vein-only, swatches and thickness review passed');
  }finally{await close()}
}
function packingFixture(){
  // Sample-lots omits packing identifiers. Supply deterministic bundle boundaries
  // for this exercise only. Leave all measurements and counts unchanged.
  const input=structuredClone(fixture);
  const rows=input.products.find(p=>p.code==='K4210').lines;
  for(const [i,start] of [0,4,10,11].entries())rows[start].bundleId='example-'+i;
  return input;
}
async function planner(browser,w,locale){
  const {page:p,close}=await open(browser,w,844,'?lang='+locale,packingFixture());
  const en=locale==='en';
  try{
    await show(p);await size(p);await commit(p);
    await type(p,'K6136');await p.click('.card .photo-add');
    await p.click('.bundle-review [value=accept]');
    await p.click('[data-cb-review]');
    if(w<960)assert.deepEqual(await p.locator('.preview-nav [data-i18n]').allTextContents(),
      en?['Inventory','Search','My List']:['Envanter','Ara','Listem']);
    assert.match(await p.innerText('#cbSettingsTitle'),en?/Equipment & payload/:/Ekipman ve yük kapasitesi/);
    await p.click('#cbSettingsTitle');
    await p.focus('#cbSecuring');
    await p.keyboard.insertText('12,5');
    assert.equal(JSON.parse(await draft(p)).containers[0].securing,12.5);
    await p.fill('#cbSecuring','12,5,1');
    assert.ok(await p.isVisible('#cbFieldError'));
    assert.equal(JSON.parse(await draft(p)).containers[0].securing,12.5);
    await p.fill('#cbSecuring','12.5');
    await p.fill('#cbLimit','25000,5');
    assert.equal(JSON.parse(await draft(p)).containers[0].limit,25000.5);
    await p.click('#cbShare');
    assert.equal(new URL(await p.evaluate(()=>window.copied)).searchParams.get('lang'),en?null:'tr');
    await p.fill('#cbLimit','');
    await p.fill('#cbSecuring','');
    await p.click('#cbSettingsTitle');
    await p.fill('#cbLotSearch','K4210');
    await p.locator('#cbLotSearch').blur();await settle(p);
    const row=p.locator('#cbRail .cb-material').filter({hasText:'K4210'});
    assert.equal(await row.locator('.is-fit').count(),0);
    assert.match(await p.innerText('#cbFitCaption'),/K4210 (found|bulundu)/);
    const current=await draft(p);
    const action=row.locator('[data-suggest]');
    await action.click();
    assert.equal(await p.locator('.bundle-review [value=accept]').count(),0);
    await p.click('.bundle-review [value=cancel]');await settle(p);
    assert.equal(await draft(p),current);
    await action.click();
    await p.click('.bundle-review [value=other]');
    await p.waitForSelector('#cbLots .cb-lot:nth-child(2)');
    const separate=JSON.parse(await draft(p));
    const first={adjustments:[],...JSON.parse(current).lots[0]};
    assert.deepEqual(separate.lots[0],first);
    assert.deepEqual(separate.lots[1].otherUse,[[1,separate.placements.find(p=>p.lotId===separate.lots[1].id).source]]);
    assert.deepEqual(separate.lots[1].needs.slice(0,2),[300,180]);
    await p.click('#cbReviewQuote');
    await handoff(p,'#cbRequest [data-copy]');
    const detail=await p.evaluate(()=>window.copied.split('\n').find(line=>line.includes('K4210')));
    assert.match(detail,en?/6 slabs for another use/:/6 plaka başka kullanım için/);
    assert.doesNotMatch(detail,/alternative|alternatif|300 × 180|estimated match|tahmini uygun/i);
    assert.match(await p.innerText('.cq-total'),/12 slabs|12 plaka/);
    await dismiss(p,'#cbRequest');await p.click('#cbUndo');
    assert.deepEqual(JSON.parse(await draft(p)).lots,[first]);
    await action.click();await p.click('.bundle-review [value=find]');
    await p.waitForSelector('#cbExitAlternatives:visible');
    assert.equal(await row.count(),0);
    await p.click('#cbExitAlternatives');await p.fill('#cbLotSearch','K4210');
    await action.click();await p.click('.bundle-review [value=enquire]');
    await p.waitForSelector('#cbEnquiries article');
    const saved=JSON.parse(await draft(p));
    assert.equal(saved.lots.length,1);
    assert.equal(saved.enquiries[0].slabs,6);
    assert.equal(saved.containers.length,1);
    assert.doesNotMatch(await p.innerText('#cbLots'),/K4210/);
    await p.click('#cbReviewQuote');
    assert.match(await p.innerText('.cq-total'),/6 slabs|6 plaka/);
    assert.equal(await p.locator('.cq-lines article').count(),1);
    await handoff(p,'#cbRequest [data-copy]');
    const copy=await p.evaluate(()=>window.copied);
    assert.doesNotMatch(copy,/Ask Sales|localhost|127\.0\.0\.1/);
    assert.match(copy,/K4210.*6 (slabs|plaka)/);
    assert.match(copy,en?/excluded from load totals/:/yüke dahil değil/);
    for(const channel of ['email','whatsapp']){
      await handoff(p,'#cbRequest [data-'+channel+']');
      const target=new URL(await p.evaluate(()=>window.draft));
      assert.equal(target.searchParams.get(channel==='email'?'body':'text'),copy);
    }
    await p.evaluate(()=>window.print=()=>{window.printed=document.querySelector('#cbRequest .cq-body').textContent});
    await p.click('#cbRequest [data-print]');
    await p.waitForFunction(()=>!!window.printed);
    const print=await p.evaluate(()=>window.printed);
    assert.ok(print.includes('K4210') && print.includes('K6136') && print.includes(copy.split('\n').at(-1)));
    await dismiss(p,'#cbRequest');await p.click('#cbUndo');
    assert.equal(await p.locator('#cbEnquiries article').count(),0);
    assert.deepEqual(JSON.parse(await draft(p)).lots,saved.lots);
    console.log(w,locale,'zero-match rail, alternatives, cancellation, enquiry, copy, print, both channels and Undo passed');
  }finally{await close()}
}
async function listTests(browser,w){
  const h=w===390?844:768, input=packingFixture();
  const ceppo=input.products.find(l=>l.code==='K5567');
  input.products.push({...structuredClone(ceppo),code:'K9000',folderId:'duplicate-ceppo',folderName:'Ceppo Beige K9000'});
  const {page:p,close}=await open(browser,w,h,'',input);
  const items=p.locator('#presentationCollectionItems>span');
  const toggle=code=>p.locator('.card').filter({hasText:code}).locator('.card-collection-toggle').click();
  try{
    await p.click(list(w));
    assert(await p.isVisible('#previewListEmpty'));
    await dismiss(p,'#previewListDialog');
    for(const code of ['K5567','K9000']){
      await toggle(code);
      await p.click(list(w));await settle(p);
      assert.equal(await items.count(),code==='K5567'?1:2);
      const image=items.first().locator('.preview-review-photo img');
      await image.waitFor();
      const first=await image.boundingBox(),block=await items.first().locator('small').first().boundingBox();
      assert.ok(first.y>=0&&first.y+first.height<=h&&block.y+block.height<=h);
      assert.equal(await p.locator('.preview-list-compact-totals:visible').count(),1);
      await checkSize(p,'list '+w);
      if(code==='K5567')await dismiss(p,'#previewListDialog');
    }
    const move=items.first().locator('.preview-review-order button').last();
    assert.match(await move.getAttribute('aria-label'),/K5567/);
    const box=await move.boundingBox(),dialog=await p.locator('#previewListDialog').boundingBox();
    assert.ok(box.x+box.width<=dialog.x+dialog.width && box.width>=44);
    await move.press('Enter');await settle(p);
    assert.match(await items.first().innerText(),/K9000/);
    assert.match(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),/K5567/);
    await items.first().locator('.collection-review-remove').click();
    await p.click('.list-undo .secondary');await settle(p);
    assert.equal(await items.count(),2);
    assert.match(await items.first().innerText(),/K9000/);
    await p.click('.preview-compare-list');
    await p.check('#comparisonDifferences');
    await p.locator('[data-comparison-remove]').first().click();
    assert.equal(await p.locator('[data-comparison-lot]').count(),1);
    await dismiss(p,'.preview-comparison');
    assert.equal(await items.count(),2);
    await p.click('.preview-list-utilities summary');
    await p.evaluate(()=>window.print=()=>{
      window.printed=document.querySelector('#printCollectionSheet').textContent;
      window.dispatchEvent(new Event('afterprint'));
    });
    await p.click('#printPresentationCollection');
    await p.waitForFunction(()=>window.printed?.includes('K9000') && window.printed.includes('K5567'));
    await dismiss(p,'#previewListDialog');
    await p.evaluate(()=>{
      for(const lot of products.filter(l=>!l.sold))togglePresentationSelection(productKey(lot),true);
    });
    await p.mouse.move(0,0);
    await p.waitForSelector('.preview-list-toast',{state:'hidden'});
    await p.click(list(w));await settle(p);
    assert.ok(await items.count()>=8);
    await items.last().locator('.collection-review-remove').focus();
    await settle(p);
    const last=await items.last().locator('.collection-review-remove').boundingBox();
    const footer=await p.locator('#previewListDialog .list-footer').boundingBox();
    assert.ok(last.y>0 && last.y+last.height<=footer.y+1,JSON.stringify({last,footer}));
    console.log(w,'empty, one, duplicate and long lists, keyboard order, Undo, comparison, notification timeout and print passed');
  }finally{await close()}
}
async function selectionTests(browser,w){
  const {page:p,close}=await open(browser,w,844,'',packingFixture());
  try{
    await type(p,'K4210');
    await p.click('.card-collection-toggle');await p.click(list(w));
    await p.click('#previewListDialog .needs-control');
    const fields=p.locator('.requirements-editor input');
    await fields.first().fill('300');await fields.nth(1).fill('180');
    await p.click('.requirements-editor [value=save]');
    await p.waitForSelector('#previewListDialog .needs-control:has-text("300")');
    const before=await draft(p);
    await p.click('#buildContainerFromList');
    await p.waitForSelector('#cbListReview input:visible');
    assert.match(await p.innerText('#cbListTotals'),/No bundles/);
    assert.ok(await p.isDisabled('#cbListConfirm'));
    await p.click('#cbListLots [data-other-use]');
    assert.match(await p.innerText('#cbListTotals'),/1 estimated bundle · 6 slabs/);
    assert.match(await p.innerText('#cbListLots'),/6 slabs for another use/);
    // This fixture needs physical repacking even when the minimum size is waived.
    assert.ok(await p.isDisabled('#cbListConfirm'));
    assert.doesNotMatch(await p.innerText('#cbListReview'),/alternatives/);
    await p.check('#cbListReview input');
    assert.ok(await p.isEnabled('#cbListConfirm'));
    await p.click('#cbListLots [data-other-use]');
    assert.ok(await p.isDisabled('#cbListConfirm'));
    await p.check('#cbListReview input');
    assert.ok(await p.isEnabled('#cbListConfirm'));
    await p.click('#cbListCancel');assert.equal(await draft(p),before);
    await dismiss(p,'#previewListDialog');
    await type(p,'K5080');await show(p);await size(p,190);await commit(p);
    await p.click('.card-collection-toggle');await p.click(list(w));
    await p.click('.preview-compare-list');
    const dolomite=p.locator('[data-comparison-lot]').filter({hasText:'K4210'});
    await dolomite.locator('[data-cb-quantity="1"]').click();
    await p.click('.bundle-review [value=cancel]');await settle(p);
    assert.equal(await draft(p),before);
    await dolomite.locator('[data-compare-gallery]').click();
    await p.click('#photoPicker .photo-add');
    await p.click('.bundle-review [value=cancel]');await settle(p);
    assert.equal(await draft(p),before);
    await dismiss(p,'#productDialog');await dismiss(p,'.preview-comparison');
    await p.click('#buildContainerFromList');
    await p.waitForSelector('#cbListReview input:visible');
    assert.match(await p.innerText('#cbListTotals'),/1 estimated bundle · 4 slabs/);
    assert.match(await p.innerText('#cbListLots'),/Est. 4 slabs · Size-based estimate · Packing group K50800302/);
    await p.check('#cbListReview input');await p.click('#cbListConfirm');
    await p.waitForSelector('#cbWorkspace[open]');
    const original=JSON.parse(await draft(p));
    assert.equal(original.lots.length,1);assert.equal(original.enquiries.length,1);
    assert.deepEqual(original.lots[0].needs.slice(0,2),[300,190]);
    assert.deepEqual(original.enquiries[0].needs.slice(0,2),[300,180]);
    await p.click('#cbLots [data-cb-quantity="1"]');
    await p.waitForSelector('.bundle-review [value=enquire]');
    await p.click('.bundle-review [value=cancel]');await settle(p);
    assert.deepEqual(JSON.parse(await draft(p)),original);
    await p.click('#cbLots [data-requirements]');
    await fields.first().fill('315');await p.click('.requirements-editor [value=save]');
    await p.waitForSelector('#cbLots .needs-review');
    await p.click('#cbUndo');await settle(p);
    assert.deepEqual(JSON.parse(await draft(p)).lots,original.lots);
    console.log(w,'single and bulk selection, comparison, gallery, increment, requirement edits and cancellation passed');
  }finally{await close()}
}
async function resizeTests(browser,w){
  const {page:p,close}=await open(browser,w,844,'',fixture);
  try{
    await show(p);await p.selectOption('#surfaceFilter','Honed');
    for(const [width,height] of [[719,720],[721,720],[844,390],[959,720],[960,720],[961,720],[390,844]]){
      await p.setViewportSize({width,height});await settle(p);
      assert(await p.isVisible('#previewFilters'),'drawer after resizing to '+width);
      assert.equal(await p.inputValue('#surfaceFilter'),'Honed');
      await checkSize(p,'resized '+width);
    }
    await dismiss(p,'#previewFilters');
    await p.waitForFunction(()=>!history.state?.lucraDrawer);
    assert.equal(await p.inputValue('#surfaceFilter'),'all');
    await p.evaluate(()=>{
      const nodes=[...document.querySelectorAll('.discovery-bar :is(input,button),#previewFilters :is(label,summary,button),.card-info :is(.card-name,.card-code,.card-specs,.card-meta)')];
      const sizes=nodes.map(n=>2*parseFloat(getComputedStyle(n).fontSize));
      nodes.forEach((n,i)=>n.style.setProperty('font-size',sizes[i]+'px','important'));
    });
    await checkSize(p,'double text');await show(p);
    await checkSize(p,'double text drawer');
    await p.click('#previewApply');await p.waitForSelector('#previewFilters',{state:'hidden'});
    console.log('open drawer, rotation, breakpoint changes and 200% text passed');
  }finally{await close()}
}
async function capacity(browser,w){
  // A legacy, already placed incompatible bundle remains physical stock until
  // the buyer changes the plan. Test restoration independently of today's add UI.
  const input=packingFixture();
  const {page:p,close}=await open(browser,w,844,'',input);
  try{
    const legacy=await p.evaluate(()=>{
      const state={containers:[LucraContainerCore.standard()],lots:['K6136','K4210'].map(code=>({
        id:productKey(products.find(lot=>lot.code===code)),qty:1,needs:[300,180]
      }))};
      return '#plan='+encodeURIComponent(JSON.stringify(state));
    });
    const fresh=await open(browser,w,844,legacy,input);
    try{
      const page=fresh.page;
      await page.waitForSelector('#cbWorkspace[open]');
      assert.match(await page.innerText('.cb-accounting'),/12 slabs planned · 6 estimated matches · 6 need alternatives/);
      assert.equal(await page.locator('#cbPlan [data-cargo]').count(),2);
      for(const mode of ['Fill','Combine']){
        await page.click('#cb'+mode);
        assert.match(await page.innerText('#cpResult .cp-fit'),/6 need alternatives .*included in estimated weight/);
        assert.doesNotMatch(await page.innerText('#cpResult'),/already loaded/);
        await dismiss(page,'#cbPreview');
      }
      assert.match(await page.innerText('.cb-remaining'),/2 of 8 spaces/);
      assert.match(await page.innerText('.cb-mass'),/14% of payload/);
      await page.click('#cbReviewQuote');
      assert.ok(await page.isDisabled('#cbRequest [data-copy]'));
      await page.check('#cbRequest [data-cq-confirm]');
      await handoff(page,'#cbRequest [data-copy]');
      const text=await page.evaluate(()=>window.copied);
      assert.match(text,/Provisional load · 1 container · 2 bundles · 12 slabs/);
      assert.match(text,/K4210.*0 of 6.*alternatives for 6/);
      assert.equal(text.split('\n\nVisual container plan')[0].match(/K4210/g).length,1);
      assert.doesNotMatch(text,/Ask Sales/);
      await dismiss(page,'#cbRequest');
      await page.click('#cbSettingsTitle');await page.selectOption('#cbType','40');
      assert.match(await page.innerText('.cb-remaining'),/% of floor/);
      assert.match(await page.innerText('.cb-mass'),/28,750 kg/);
      assert.match(await page.innerText('.cb-accounting'),/6 need alternatives/);
      await page.fill('#cbSecuring','120');
      await page.fill('#cbLimit','2700');await page.locator('#cbLimit').blur();
      assert.equal(await page.locator('#cbPlan [data-cargo]').count(),1);
      await page.click('#cbReviewQuote');
      assert.match(await page.innerText('.cq-total'),/1 container · 1 bundle · 6 slabs/);
      assert.match(await page.innerText('#cbRequest'),/Pending review/);
      await dismiss(page,'#cbRequest');
      await page.fill('#cbLimit','3400');await page.locator('#cbLimit').blur();
      await page.click('[data-cb-fit=resize]');
      assert.equal(await page.locator('#cbPlan [data-cargo]').count(),2);
      assert.match(await page.innerText('#cbPlan'),/9 slabs planned/);
      await page.click('#cbUndo');
      assert.equal(await page.locator('#cbPlan [data-cargo]').count(),1);
      await page.click('[data-cb-fit=resize]');
      await page.click('#cbAddContainer');await page.click('#cbOptimize');
      await page.waitForSelector('#cbOptimizeResult:not(:empty)');
      assert.match(await page.innerText('#cbOptimizeResult'),/Use Undo/);
      await page.click('#cbUndo');
      assert.equal(await page.locator('#cbTabs [data-select]').count(),2);
      await page.click('#cbTabs [data-select="0"]');
      assert.match(await page.innerText('#cbPlan'),/9 slabs planned/);
      await page.click('#cbBack');await settle(page);
      assert.ok(!JSON.parse(await draft(page))?.lots.length);
    }finally{await fresh.close()}
    await type(p,'marble');
    await p.evaluate(()=>scrollTo(0,260));await settle(p);
    const y=await p.evaluate(()=>scrollY);
    // Click the visible sticky control directly. A locator click can scroll
    // the document to the button's unstuck position before dispatching input.
    const nav=await p.locator('#cbCartButton').boundingBox();
    const x=nav.x+nav.width/2,center=nav.y+nav.height/2;
    if(w<960)await p.touchscreen.tap(x,center);
    else await p.mouse.click(x,center);
    await p.click('#cbBack');await settle(p);
    assert.equal(await p.inputValue('#searchInput'),'marble');
    assert.ok(Math.abs(y-await p.evaluate(()=>scrollY))<3);
    console.log(w,'legacy link, mixed load, 20/40 ft, securing, pending, partial Undo, optimization Undo and inventory return passed');
  }finally{await close()}
}
async function main(){
  for(const engine of process.argv.slice(2)){
    const browser=engine==='chrome'?await pw.chromium.launch({channel:'chrome'}):await pw[engine].launch();
    let failed=false;
    try{
      console.log(engine,browser.version());
      for(const run of [capacity,resizeTests,listTests,selectionTests]){
        for(const w of run===resizeTests?[390]:[390,1366]){
          try{await run(browser,w)}catch(e){console.error(run.name,w,e);failed=true}
        }
      }
      for(const w of [390,1440])for(const run of [languageTests,colours,planner]){
        for(const lang of run===colours?['en']:['en','tr']){
          try{await run(browser,w,lang)}catch(e){console.error(run.name,w,lang,e);failed=true}
        }
      }
    }finally{await browser.close()}
    if(failed)process.exitCode=1;
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
