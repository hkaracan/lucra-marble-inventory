// Offline only. Same STOCK_REFERENCE as verify-fit. No mail, analytics or live requests.
const assert=require('node:assert/strict');
const pw=require('playwright');
const {handoff,open,settle,checkSize,dismiss}=require('./verify-journeys.cjs');
const {fixture,type,show,commit,size}=require('./verify-fit.cjs');
const {lot}=require('../tests/size-fixture.cjs');
const records=structuredClone(fixture);
records.products=records.products.filter(p=>['K5080','K6136','K4987'].includes(p.code));
for(const p of records.products) {
  Object.assign(p,lot(p.code,[[1,p.code==='K5080'?8:10,310,185]]),{
    name:'Ceppo Beige',folderName:'Ceppo Beige '+p.code,materialCategory:'marble',
    reserved:p.code==='K4987',thicknessMm:20
  });
}
const draft=p=>p.evaluate(()=>localStorage.getItem(LucraContainerCore.draftKey));
const pick=async(p,code)=>p.selectOption('#cpBase',await p.locator('#cpBase option').filter({hasText:code}).getAttribute('value'));
async function accept(p) {
  if(await p.isVisible('#cpConsent')){
    assert.ok(await p.isDisabled('#cpApply'));
    await p.check('#cpMix');
  }
  await p.click('#cpApply');
  await p.waitForSelector('#cbPreview',{state:'hidden'});
}
async function run(browser,width) {
  const {page:p,close}=await open(browser,width,width===320?568:width===390?844:900,'',records);
  try {
    await p.click('#cbCartButton');await p.waitForSelector('#cbWorkspace[open]');
    const before=await draft(p);
    await p.click('#cbFill');
    await checkSize(p,'fill-'+width);
    assert.match(await p.innerText('#cpResult'),/18 slabs/);
    assert.doesNotMatch(await p.innerText('#cpResult'),/K4987/);
    await p.selectOption('#cpScope','selected');
    assert.ok(await p.isDisabled('#cpApply'));
    await p.selectOption('#cpScope','all');
    await dismiss(p,'#cbPreview');
    assert.equal(await draft(p),before);
    await p.click('#cbFill');await accept(p);
    assert.ok(await p.isVisible('#cbUndo'));
    await p.click('#cbUndo');
    assert.equal(await draft(p),before);
    await p.click('#cbCombine');await pick(p,'K5080');
    await p.fill('#cpTarget','22');await p.fill('#cpLength','330');
    assert.ok(await p.isDisabled('#cpApply'));
    assert.match(await p.innerText('#cpResult'),/22 unfilled/);
    await p.fill('#cpLength','300');await p.fill('#cpWidth','180');
    await checkSize(p,'combine-'+width);
    assert.match(await p.innerText('#cpResult'),/18 \/ 22 slabs planned/);
    assert.equal(await p.locator('.cp-line').count(),2);
    await p.check('#cpMix');
    await p.locator('[data-inspect]').first().click();
    assert.equal(await p.locator('#cbPhoto [data-suggest]').count(),0);
    await p.click('#cbPhoto [data-done]');
    assert.ok(await p.isChecked('#cpMix'));
    assert.equal(await p.inputValue('#cpTarget'),'22');
    await p.fill('#cpTarget','21');
    assert.ok(await p.isDisabled('#cpApply'),'Edited mixed proposal needs new consent');
    await p.fill('#cpTarget','22');await accept(p);
    await checkSize(p,'accepted-'+width);
    const saved=await draft(p);
    assert.match(await p.innerText('#cbAllocations'),/4 unfilled/);
    await p.click('#cbShare');
    const link=await p.evaluate(()=>window.copied);
    assert.ok(new URL(link).hash.startsWith('#plan=b2.'));
    await p.click('#cbReviewQuote');await handoff(p,'#cbRequest [data-copy]');
    const message=await p.evaluate(()=>window.copied);
    assert.match(message,/22 slabs requested · K5080 · 8 estimated · K6136 · 10 estimated · 4 unfilled/);
    await dismiss(p,'#cbRequest');
    await p.click('#cbUndo');
    assert.equal(await draft(p),before);
    await dismiss(p,'#cbWorkspace');
    await p.goto(link);await p.waitForSelector('#cbWorkspace[open]');
    assert.match(await p.innerText('#cbAllocations'),/4 unfilled/);
    assert.equal(await draft(p),before,'Shared plan changed the recipient draft');
    await dismiss(p,'#cbWorkspace');
    await p.evaluate(raw=>localStorage.setItem(LucraContainerCore.draftKey,raw),saved);
    await p.reload();await p.waitForSelector('.card');await p.click('#cbCartButton');
    assert.match(await p.innerText('#cbAllocations'),/4 unfilled/);
    await p.click('#cbCombine');await p.fill('#cpLength','300');await p.fill('#cpWidth','180');
    assert.ok(await p.isDisabled('#cpApply'),'Allocated stock cannot be reused');
    await dismiss(p,'#cbPreview');await dismiss(p,'#cbWorkspace');
    console.log(width,'Cancel, Undo, empty, mix consent, unfilled, exact quote, shared link, reload and stock limits passed');
  }finally{await close();}
}

async function shortfall(browser) {
  const {page:p,close}=await open(browser,390,844,'',records);
  try{
    await type(p,'K5080');await show(p);await size(p);
    if(!await p.isVisible('#minSlabs'))await p.click('.size-limits .drawer-more summary');
    await p.fill('#minSlabs','14');await commit(p);
    await p.click('.partial-match .lot-combine');await settle(p);
    assert.equal(await p.inputValue('#cpTarget'),'14');
    assert.equal(await p.inputValue('#cpLength'),'300');
    assert.match(await p.innerText('#cpResult'),/14 \/ 14 slabs planned/);
    await accept(p);
    const saved=await draft(p);
    await p.click('#cbFill');
    if(await p.isEnabled('#cpApply') || await p.isVisible('#cpConsent')){
      await accept(p);await p.click('#cbUndo');
    }else await dismiss(p,'#cbPreview');
    assert.equal(await draft(p),saved);
    console.log('Partial match opens a targeted allocation with the original requirements');
  }finally{await close();}
}
(async()=>{
  const browser=await pw[process.argv[2]||'chromium'].launch();
  try {
    for(const w of [390,1440,320])await run(browser,w);
    await shortfall(browser);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
