// Optional local Playwright regression checks. See UX-UPGRADE-STATUS.md.
// No server, sign-in, external media, analytics or outgoing customer contact.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1:8137/';
const inventory = JSON.parse(fs.readFileSync(process.env.INVENTORY || path.join(root, 'data/inventory.json')));
const customerLots = require('../ui/lot-metadata.js').customerSnapshot(inventory).products;
const widths = [[320,568], [390,844], [430,932], [844,390], [768,1024], [1024,768], [1280,800], [1366,768], [1440,900], [2560,1440]];
const engines = process.argv.slice(2);
const output = process.env.SCREENS;
if (output) fs.mkdirSync(output, {recursive:true});
const gallery = '#productDialog';
const quote = '#shortlistQuoteDialog';
async function open(browser, width, height, entry = '', snapshot = inventory, staff = false) {
  const context = await browser.newContext({viewport:{width,height}, hasTouch:width<=1024, reducedMotion:'reduce', serviceWorkers:'block'});
  const errors = [], requests = [];
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    const publishedFixture = staff && url.origin==='https://inventory.lucramarble.com' &&
      ['/data/inventory.json','/data/sync_history.json','/data/sync_status.json'].includes(url.pathname);
    if (request.method() !== 'GET' || (url.origin+'/' !== origin && !publishedFixture)) return route.abort();
    const name = url.pathname.slice(1) || 'index.html';
    requests.push(name);
    if (name === 'ui/sales-entry.js' && staff) return route.fulfill({path:path.join(root,'.cloudflare/sales-session.js'),contentType:'application/javascript'});
    if (name === 'data/inventory.json') return route.fulfill({json:{syncedAt:'2026-12-01T00:00:00Z',...snapshot}});
    if (name === 'data/sync_history.json') return route.fulfill({json:inventory.syncHistory || []});
    if (name === 'data/sync_status.json') return route.fulfill({json:inventory.syncStatus || {}});
    if (name === 'api/media') {
      // Missing local photos intentionally exercise the Retry path.
      const id = url.searchParams.get('id');
      if (process.env.STOCK_REFERENCE && /^[A-Z]\d+-[AB]$/.test(id)) {
        return route.fulfill({path:path.join(process.env.STOCK_REFERENCE,'photos',id+'.webp'),contentType:'image/webp'});
      }
      if (process.env.PHOTO_CACHE && /^[\w-]+$/.test(id)) {
        for (const prefix of ['v3-700-','v3-1400-','v2-']) {
          const file = path.join(process.env.PHOTO_CACHE, prefix+id+'.jpg');
          if (fs.existsSync(file)) return route.fulfill({path:file,contentType:'image/jpeg'});
        }
      }
      return route.fulfill({status:404,body:''});
    }
    const file = path.resolve(root, name);
    if (!file.startsWith(root+path.sep) || !/^(ui\/|public\/|[\w.-]+$)/.test(name) ||
        !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
    return route.fulfill({path:file});
  });
  await context.addInitScript(() => {
    window.open = url => { window.draft = url; };
    window.print = () => {};
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function() {
      if (this.protocol === 'mailto:') window.draft = this.href;
      else click.call(this);
    };
    Object.defineProperty(navigator,'share',{value:undefined, configurable:true});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text => {window.copied=text;}}});
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin+entry, {waitUntil:'domcontentloaded'});
  await page.locator(staff?'#salesRows .sales-row':'.card').first().waitFor({state:'attached'});
  assert.equal(requests.filter(name=>name==='data/inventory.json').length,1);
  assert.ok(!requests.includes('data/inventory.js'));
  return {page, close:async () => {await context.close(); assert.deepEqual(errors,[]);}};
}
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
async function checkSize(page, name) {
  await settle(page);
  const overflow = await page.evaluate(() => {
    const el = document.activeElement.closest('dialog[open]') || document.documentElement;
    return Math.max(document.documentElement.scrollWidth-innerWidth, el.scrollWidth-el.clientWidth);
  });
  assert.ok(overflow<=1, name+' overflows by '+overflow+'px');
  if (output) await page.screenshot({path:path.join(output,name+'.png')});
}
async function dismiss(page, selector) {
  await page.keyboard.press('Escape');
  await page.locator(selector).waitFor({state:'hidden'});
  await settle(page);
}
async function checkStockFigures(page, lots) {
  const totals = require('../ui/inventory-statistics.js')(lots);
  const format = new Intl.NumberFormat('en', {maximumFractionDigits:2});
  const figures = page.locator('.stock-summary:not([open]) .stock-figures');
  assert.ok(await figures.isVisible());
  assert.deepEqual(await figures.locator('span').allTextContents(), [
    format.format(totals.photos) + (totals.photos===1?' slab photo':' slab photos'),
    totals.area===null?'Area unavailable':format.format(totals.area)+' m²'+(totals.missingArea || totals.available<totals.bundles?' listed':''),
  ]);
}
async function layout(browser, engine, width, height) {
  const {page:p,close} = await open(browser,width,height);
  const label = engine+'-'+width;
  await checkSize(p,label);
  assert.equal(await p.locator('.card').count(),customerLots.length);
  assert.equal(await p.locator('.card').filter({hasText:/bluetta\s+iceberg/i}).count(),0);
  await checkStockFigures(p,customerLots);
  const layoutIssues=await p.locator('.card').evaluateAll(cards=>cards.flatMap(card=>{
    const product=cardProducts.get(card),title=card.querySelector('.card-product-link');
    const code=title.querySelector('.card-code'),line=card.querySelector('.lot-line');
    const status=line.querySelector('.status-badge'),fresh=line.querySelector('.freshness-badge');
    const expected=product.code && product.code!=='—'?product.code:'';
    const right=card.getBoundingClientRect().right;
    const issues=[];
    if(title.querySelector('.card-name')?.textContent!==product.name || code?.textContent!==expected ||
      !!code.hidden!==!expected || line.querySelector('.card-code'))issues.push('heading');
    if(expected && (parseFloat(getComputedStyle(code).fontSize)>=parseFloat(getComputedStyle(title).fontSize) ||
      code.getBoundingClientRect().right>right+1))issues.push('block');
    if(fresh){
      const badge=fresh.getBoundingClientRect();
      if(!fresh.querySelector('svg[aria-hidden="true"]') || badge.left<status.getBoundingClientRect().right ||
        Math.abs(badge.right-right)>1)issues.push('arrival');
    }
    return issues.map(issue=>[product.name,issue]);
  }));
  assert.deepEqual(layoutIssues,[],label);
  const columns = Number(await p.locator('body').getAttribute('data-preview-columns'));
  assert.ok(await p.evaluate(count=>[...document.querySelectorAll('.card')].every((card,i)=>{
    const img = card.querySelector('img');
    return !img || (img.loading === (i<count?'eager':'lazy') && Math.abs(parseInt(img.sizes)-img.width)<=2);
  }), columns));
  const list = width<960 ? '#previewList' : '#desktopMyList';
  for (const selector of [list,'#cbCartButton','#advancedFiltersToggle']) {
    const box = await p.locator(selector).boundingBox();
    assert.ok(box && box.width>=40 && box.height>=40,selector+' too small '+JSON.stringify(box));
  }
  if (width<=1024) {
    await p.locator('#advancedFiltersToggle').focus();
    await p.keyboard.press('Enter');
    await p.locator('#previewFilters[open]').waitFor();
    await checkSize(p,label+'-filters');
    await dismiss(p,'#previewFilters');
    await p.waitForFunction(()=>document.activeElement.id==='advancedFiltersToggle');
  }
  await close();
}
// One click adds, without opening the inspector or requiring confirmation.
// The same millimetre positions must survive each transition.
async function floorJourney(browser, engine, width) {
  const {page:p,close} = await open(browser,width,844);
  const add = p.locator('.card [data-photo-lot][title^="Add one bundle"]').first();
  const footprint = scope => p.locator(scope+' .cb-floor-model [data-shape]').evaluateAll(nodes =>
    nodes.map(node => {
      const frame = node.querySelector('rect');
      return [node.dataset.cargo, ...['x','y','width','height'].map(key=>frame.getAttribute(key))];
    }));
  await add.click();
  await p.locator('.flight-open').waitFor();
  assert.equal(await p.locator('dialog[open]').count(),0);
  const preview = await footprint('.flight-model');
  assert.equal(preview.length,1);
  assert.equal(preview[0][3],'1080');
  await p.click('.flight-undo');
  assert.equal(await p.locator('.lucra-flight:visible').count(),0);
  await add.click();
  await p.click('.flight-open');
  await p.locator('#cbWorkspace[open] #cbPlan .cb-diagram').waitFor();
  assert.equal(await p.locator('#cbSummary,#cbInventory,[data-cb-panel],[data-cb-zoom],#cbDestination').count(),0);
  assert.equal(await p.locator('#cbTabs').isVisible(),false);
  await checkSize(p,engine+'-'+width+'-single-plan');
  assert.deepEqual(await footprint('#cbPlan'),preview);
  assert.equal(await p.locator('#cbPlan select').count(),0);
  const shape = p.locator('#cbPlan [data-shape="1"]');
  await shape.click();
  assert.match(await p.locator('#cbPlan .cb-inspection').innerText(),/Bundle 1/);
  await shape.press('Space');
  assert.equal(await shape.getAttribute('aria-pressed'),'false');
  await p.click('#cbPlan .cb-diagram #cbOptimize');
  assert.match(await p.locator('#cbOptimizeResult').innerText(),/best fit/);
  assert.deepEqual(await footprint('#cbPlan'),preview);
  await p.click('#cbAddContainer');
  await p.click('#cbPlan .cb-diagram #cbOptimize');
  assert.match(await p.locator('#cbOptimizeResult').innerText(),/1 empty container removed/);
  assert.equal(await p.locator('#cbTabs').isVisible(),false);
  assert.deepEqual(await footprint('#cbPlan'),preview);
  await p.click('#cbSettingsTitle');
  await p.fill('#cbLimit','-1');
  await p.click('#cbReviewQuote');
  assert.equal(await p.locator('#cbRequest[open]').count(),0);
  await p.fill('#cbLimit','20000');
  await p.fill('#cbSecuring','120');
  assert.match(await p.locator('.cb-mass').innerText(),/20,000 kg/);
  const fits = await p.locator('#cbRail .cb-fit-label').evaluateAll(nodes=>nodes.map(n=>n.classList.contains('is-fit')));
  assert.ok(fits[0] && !fits.at(-1));
  assert.deepEqual(fits,[...fits].sort().reverse());
  await p.click('#cbAddContainer');
  assert.equal(await p.locator('#cbTabs [data-select]').count(),2);
  await p.click('#cbBrowseInventory');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'cbSuggestionsTitle');
  const materials = p.locator('#cbRail .cb-material');
  assert.equal(await materials.filter({hasText:'Euromosa Garden Production'}).count(),0);
  const code = (await materials.locator('p:first-of-type').filter({hasText:/^[A-Z]\d{3,}/}).first().innerText()).split(' · ')[0];
  await p.fill('#cbLotSearch',code);
  assert.ok(await materials.count() > 0);
  assert.ok((await materials.first().innerText()).includes(code));
  await p.fill('#cbLotSearch','');
  await p.locator('#cbRail [data-photo]').first().click();
  await p.locator('#cbPhoto[open] .cb-hero-photo img').waitFor({state:'attached'});
  await p.click('#cbPhoto [data-suggest]');
  assert.equal((await footprint('#cbPlan')).length,1);
  await checkSize(p,engine+'-'+width+'-two-containers');
  await p.click('#cbReviewQuote');
  await p.locator('#cbRequest[open]').waitFor();
  assert.equal(await p.locator('#cbRequest input').count(),0);
  assert.equal(await p.locator('.cq-load').count(),2);
  const breakdown = await p.locator('.cq-lines').allInnerTexts();
  await checkSize(p,engine+'-'+width+'-request');
  await handoff(p,'#cbRequest [data-whatsapp]');
  const message = new URL(await p.evaluate(()=>window.draft)).searchParams.get('text');
  assert.match(message,/^Hello Lucra, could you confirm pricing and availability\?\nEstimated load · 2 containers · 2 bundles · \d+ slabs · [\d.,]+ m² · [\d,]+ kg\n/);
  assert.match(message,/ · [12] estimated bundle/);
  assert.doesNotMatch(message,/Container [12] ·|• |kg est/);
  await handoff(p,'#cbRequest [data-copy]');
  const detailed = await p.evaluate(()=>window.copied);
  assert.equal(detailed,message);
  assert.doesNotMatch(message,/city|country|destination/i);
  await handoff(p,'#cbRequest [data-email]');
  const mail = new URL(await p.evaluate(()=>window.draft));
  assert.equal(mail.protocol,'mailto:');
  assert.equal(mail.searchParams.get('body'),message);
  const link = new URL(message.split('\n').at(-1));
  assert.equal(link.search,'');
  assert.ok(link.hash.startsWith('#plan=q2.'));
  assert.ok(detailed.endsWith(link.href));
  const other = await open(browser,width,844,link.search+link.hash);
  await other.page.locator('#cbRequest[open]').waitFor();
  assert.deepEqual(await other.page.locator('.cq-lines').allInnerTexts(),breakdown);
  assert.equal(await other.page.evaluate(()=>localStorage.getItem(LucraContainerCore.draftKey)),null);
  await other.close();
  await p.click('#cbRequest [data-close]');
  await p.click('#cbAddContainer');
  assert.equal(await p.locator('#cbTabs [data-select]').count(),3);
  await p.click('#cbRemoveContainer');
  assert.equal(await p.locator('#cbTabs [data-select]').count(),2);
  await p.click('#cbBack');
  await p.locator('#cbWorkspace').waitFor({state:'hidden'});
  await close();
}


// Match the iPhone 16 Pro keyboard bounds. Headless engines have no
// software keyboard and their normal viewport tests miss WebKit's pan.
async function keyboardBounds(p,height,offsetTop){
  await p.evaluate(([height,offsetTop])=>{
    Object.defineProperties(visualViewport,{
      height:{value:height,configurable:true},offsetTop:{value:offsetTop,configurable:true},
    });
    visualViewport.dispatchEvent(new Event('resize'));
    visualViewport.dispatchEvent(new Event('scroll'));
  },[height,offsetTop]);
  await settle(p);
}
async function keyboardJourney(browser,engine) {
  const {page:p,close} = await open(browser,402,780);
  const viewport = async (height,offsetTop) => {
    await keyboardBounds(p,height,offsetTop);
    if (height < 780 && await p.locator('#cbWorkspace[data-entry]').count()) {
      const box = await p.locator('#cbWorkspace').boundingBox();
      assert.equal(box.y,offsetTop);
      // The dialog surface continues behind the floating iOS accessory bar.
      assert.ok(box.y+box.height >= 779,'Exposed backdrop under keyboard');
    }
  };
  async function inside(selectors) {
    const bounds = await p.evaluate(list=>list.map(selector=>{
      const rect=document.querySelector(selector).getBoundingClientRect();
      const box=document.querySelector('#cbWorkspace').getBoundingClientRect();
      return [selector,rect.top-box.top,box.top+visualViewport.height-rect.bottom,rect.width];
    }),selectors);
    for (const [selector,top,bottom,width] of bounds) {
      assert.ok(top>=-1 && bottom>=-1 && width>0,selector+' outside keyboard bounds '+JSON.stringify(bounds));
    }
  }
  await p.locator('.card [data-photo-lot][title^="Add one bundle"]').first().tap();
  await p.tap('.flight-open');
  await p.click('#cbSettingsTitle');
  await p.focus('#cbLimit');
  await viewport(404,94);
  await p.fill('#cbLimit','28000');
  await p.fill('#cbSecuring','130');
  await settle(p);
  await inside(['#cbSettingsTitle','#cbLimit','#cbSecuring','[data-key-done]']);
  await viewport(190,150);
  await inside(['#cbLimit','#cbSecuring','[data-key-done]']);
  await p.tap('[data-key-done]');
  await p.waitForFunction(()=>document.activeElement.id!=='cbSecuring');
  await viewport(780,0);
  assert.equal(await p.inputValue('#cbSecuring'),'130');
  await p.focus('#cbLotSearch');
  await viewport(377,68);
  await p.fill('#cbLotSearch','does-not-exist-999');
  await settle(p);
  await inside(['#cbLotSearch','#cbFitCaption','[data-key-done]']);
  await p.fill('#cbLotSearch','K6235');
  await settle(p);
  await inside(['#cbLotSearch','#cbRail [data-photo]','#cbRail .cb-material-add','[data-key-done]']);
  await checkSize(p,engine+'-keyboard-search');
  await p.press('#cbLotSearch','Enter');
  await viewport(780,0);
  assert.equal(await p.inputValue('#cbLotSearch'),'K6235');
  assert.equal(await p.locator('[data-key-done]').count(),0);
  assert.ok(await p.locator('#cbSaved').isVisible());
  assert.equal((await p.locator('#cbWorkspace').boundingBox()).height,780);
  await p.focus('#cbLotSearch');
  await viewport(377,150);
  await p.tap('#cbRail [data-suggest]');
  await p.waitForFunction(()=>document.querySelectorAll('#cbPlan [data-shape]').length===2);
  await viewport(780,0);
  assert.equal(await p.locator('#cbPlan [data-shape]').count(),2);
  await close();
}

async function formKeyboard(browser,width,height,visible,top) {
  const {page:p,close}=await open(browser,width,height);
  async function checkField(selector,container){
    await p.tap(selector);
    await keyboardBounds(p,visible,top);
    const field=await p.locator(selector).boundingBox(),box=await p.locator(container).boundingBox();
    assert.ok(field.y>=Math.max(box.y,top)-1 && field.y+field.height<=Math.min(box.y+box.height,top+visible)+1,
      selector+' clipped by mobile keyboard at '+width);
    await p.locator(selector).blur();
    await keyboardBounds(p,height,0);
  }
  try{
    await p.fill('#searchInput','K5080');await p.locator('#searchInput').blur();
    await p.tap('#advancedFiltersToggle');
    await p.tap('.size-limits > summary');
    await checkField('#minSlabLength','#previewFilterBody');
    await p.tap('#previewApply');await p.waitForSelector('#previewFilters',{state:'hidden'});
    await p.tap('.card-product-link');await p.tap('#requestQuote');
    for(const selector of ['#shortlistQuoteClose','#shortlistQuoteDialog .needs-control']){
      const box=await p.locator(selector).boundingBox();
      assert.ok(Math.min(box.width,box.height)>=44,selector+' needs a larger touch target');
    }
    await checkField('#quoteEmail','#shortlistQuoteDialog');
    await checkField('#quotePhone','#shortlistQuoteDialog');
  }finally{await close()}
}

async function journey(browser,engine,width,height) {
  const {page:p,close} = await open(browser,width,height);
  const label = engine+'-'+width;
  const list = width<960 ? '#previewList' : '#desktopMyList';
  const search = p.locator('#searchInput');
  const cards = p.locator('.card');
  const lot = cards.filter({hasText:'K6235'}).first();
  await search.fill('missing-lot-999999999');
  await p.locator('#emptyClearFilters').click();
  assert.equal(await cards.count(),customerLots.length);
  const before = await lot.elementHandle();
  await search.fill('K 6235');
  await search.blur();
  assert.equal(await cards.count(),1);
  assert.ok(await before.evaluate(node=>node.isConnected));
  const bookmark = lot.locator('.card-collection-toggle');
  await bookmark.focus();
  await p.keyboard.press('Space');
  assert.equal(await bookmark.getAttribute('aria-pressed'),'true');
  assert.ok(await bookmark.evaluate(el=>el===document.activeElement));
  assert.ok(await before.evaluate(node=>node.isConnected));
  const link = lot.locator('.card-product-link');
  await link.focus();
  await p.keyboard.press('Enter');
  await p.locator(gallery+'[open]').waitFor();
  await p.waitForFunction(()=>document.activeElement.id==='dialogClose');
  const count = p.locator('#galleryCount');
  const first = await count.innerText();
  await p.keyboard.press('ArrowRight');
  assert.notEqual(await count.innerText(), first);
  await checkSize(p,label+'-gallery');
  await p.click('#requestQuote');
  await p.locator(quote+'[open]').waitFor();
  await p.click('#emailShortlistQuote');
  assert.equal(await p.evaluate(()=>window.draft),undefined);
  await p.selectOption('[data-quote-mode]','slabs');
  await p.fill('[data-quote-quantity]','2');
  await p.fill('#quoteContactName','Local review');
  await p.fill('#quoteEmail','buyer@example.test');
  await handoff(p,'#emailShortlistQuote');
  assert.match(decodeURIComponent(await p.evaluate(()=>window.draft)),/Requested: 2 slabs/);
  await handoff(p,'#whatsappShortlistQuote');
  assert.match(await p.evaluate(()=>window.draft),/^https:\/\/wa\.me/);
  await dismiss(p,quote);
  await p.waitForFunction(()=>!history.state?.__lucraQuote);
  await dismiss(p,gallery);
  await p.waitForFunction(()=>document.activeElement.matches('.card-product-link'));
  assert.equal(await p.evaluate(()=>galleryPreloadCache.size),0);
  await search.fill('');
  await search.blur();
  const other = p.locator('.card:has([data-photo-lot]):has(.card-collection-toggle[aria-pressed="false"])').first();
  await other.locator('.card-collection-toggle').click();
  await p.click(list);
  await p.locator('#previewListDialog[open]').waitFor();
  await p.click('#editListTitle');
  await p.fill('#presentationCollectionName','Local review');
  await p.click('#editListTitle');
  await p.click('.preview-list-utilities summary');
  await p.click('.preview-share-list');
  const share = new URL(await p.evaluate(()=>window.copied));
  assert.equal(share.searchParams.getAll('collection').length,2);
  const shared = await open(browser,width,height,share.search);
  assert.equal(await shared.page.locator('.card').count(),2);
  assert.equal(await shared.page.locator('.card-collection-toggle').count(),0);
  await shared.close();
  await p.click('.preview-compare-list');
  await p.locator('.preview-comparison[open]').waitFor();
  assert.equal(await p.locator('[data-comparison-lot]').count(),2);
  await p.check('#comparisonDifferences');
  await checkSize(p,label+'-compare');
  await p.locator('[data-compare-gallery]').first().click();
  await p.locator('#productDialog[open]').waitFor();
  await dismiss(p,gallery);
  await p.waitForFunction(()=>document.activeElement.matches('[data-compare-gallery]'));
  await dismiss(p,'.preview-comparison');
  await p.click('#buildContainerFromList');
  await p.locator('#cbListConfirm:enabled').waitFor();
  await p.click('#cbListConfirm');
  await p.locator('#cbWorkspace[open]').waitFor();
  await p.locator('#cbPlan .cb-diagram').waitFor();
  await checkSize(p,label+'-plan');
  await p.click('#cbAddContainer');
  assert.ok(await p.locator('#cbTabs [data-select]').count()>=2);
  await p.click('#cbShare');
  const plan = new URL(await p.evaluate(()=>window.copied));
  assert.ok(plan.hash.startsWith('#plan=b2.'));
  const reopened = await open(browser,width,height,plan.hash);
  await reopened.page.locator('#cbWorkspace[open]').waitFor();
  assert.equal(await reopened.page.locator('#cbRequest[open]').count(),0);
  assert.equal(await reopened.page.locator('#cbTabs [data-select]').count(),await p.locator('#cbTabs [data-select]').count());
  assert.equal(await reopened.page.evaluate(()=>localStorage.getItem(LucraContainerCore.draftKey)),null);
  await reopened.close();
  await close();
}
async function compactPhotos(browser,engine,width) {
  const {page:p,close} = await open(browser,width,730);
  await p.click('.catalog-view [data-columns="2"]');
  await settle(p);
  const buttons=p.locator('.card-image [data-photo-lot]');
  assert.ok(await buttons.count()>0);
  const collisions=await buttons.evaluateAll(elements=>elements.filter(el=>{
    const frame=el.parentElement.getBoundingClientRect(),card=el.closest('.card');
    const box=el.getBoundingClientRect();
    const others=[...card.querySelectorAll('.preview-photo-position,.card-collection-toggle,.catalog-image-nav')];
    return box.width<44 || box.height<44 || frame.right-box.right>14 || frame.bottom-box.bottom>14 ||
      box.top<frame.top || box.right>frame.right+1 || box.bottom>frame.bottom+1 || others.some(other=>{
        const b=other.getBoundingClientRect();
        return b.width && box.left<b.right && box.right>b.left && box.top<b.bottom && box.bottom>b.top;
      });
  }).map(el=>el.title));
  assert.deepEqual(collisions,[]);
  const yellow=p.locator('.card-image [data-photo-lot][data-reserved][title*="Add one bundle"]').first();
  await yellow.evaluate(el=>el.scrollIntoView({block:'center'}));
  await settle(p);
  await checkSize(p,engine+'-'+width+'-compact');
  // Adding changes the button title. Check the same lot after the update.
  const selectedId=await yellow.getAttribute('data-photo-lot');
  const tapped=p.locator(`.card-image [data-photo-lot="${selectedId}"]`);
  await yellow.tap();
  await p.tap('.cb-reserved-add');
  await p.locator('.flight-open').waitFor();
  assert.ok(await tapped.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2));
  }));
  await checkSize(p,engine+'-'+width+'-compact-added');
  await close();
}
async function photoChecks(browser,width) {
  const {page:p,close} = await open(browser,width,844);
  const reserved = p.locator('.card:has(.status-badge.reserved) [data-photo-lot][title*="Add one bundle"]').first();
  const id = await reserved.getAttribute('data-photo-lot');
  const card = p.locator(`.card[data-product-id="${id}"]`);
  const add = card.locator('[data-photo-lot]');
  const checkButton = async button => {
    const box = await button.evaluate(el => {
      const b=el.getBoundingClientRect(), frame=el.closest('.card-image,.gallery').getBoundingClientRect();
      return {right:frame.right-b.right,bottom:frame.bottom-b.bottom,w:b.width,h:b.height,
        ink:getComputedStyle(el).getPropertyValue('--photo-bg')};
    });
    assert.ok(box.right>=0 && box.right<=14 && box.bottom>=0 && box.bottom<=14 && box.w>=44 && box.h>=44,JSON.stringify(box));
    assert.equal(box.ink.trim(),'#ffda62');
    assert.match(await button.getAttribute('aria-label'),/Reserved.*Availability unconfirmed/);
  };
  await checkButton(add);
  await add.click();
  await p.click('.cb-reserved-add');
  await add.locator('.pin').filter({hasText:'1'}).waitFor();
  assert.equal(await p.locator('dialog[open]').count(),0);
  assert.match(await p.locator('.flight-open .what').innerText(),/Reserved/);
  assert.equal(await add.locator('.pin').innerText(),'1');
  await p.click('.flight-undo');
  assert.equal(await add.locator('.pin').innerText(),'+');
  await card.locator('.card-product-link').click();
  await p.locator('#productDialog[open]').waitFor();
  const picker=p.locator('#photoPicker .photo-add');
  await checkButton(picker);
  assert.equal(await p.locator('#addContainerLot button').count(),0);
  await picker.click();
  await p.click('.cb-reserved-add');
  await picker.locator('.pin').filter({hasText:'1'}).waitFor();
  assert.equal(await picker.locator('.pin').innerText(),'1');
  await p.click('.flight-open');
  assert.match(await p.locator('#cbLots').innerText(),/Reserved/);
  await p.click('#cbReviewQuote');
  assert.match(await p.locator('#cbRequest .cq-lines').innerText(),/Reserved/);
  await handoff(p,'#cbRequest [data-whatsapp]');
  assert.match(new URL(await p.evaluate(()=>window.draft)).searchParams.get('text'),/1 estimated bundle.*Reserved/i);
  await close();
}
async function statusChecks(browser,width) {
  const {page:p,close} = await open(browser,width,844);
  assert.equal(await p.locator('#sortSelect').inputValue(),'recommended');
  const order=await p.locator('.card .status-badge').evaluateAll(nodes=>nodes.map(node=>
    node.classList.contains('production') ? 3 : node.classList.contains('upcoming') ? 2 : node.classList.contains('reserved') ? 1 : 0));
  assert.equal(order[0],0);
  assert.equal(order.at(-1),3);
  assert.deepEqual(order,[...order].sort());
  const expected=customerLots.filter(lot=>/^\s*Z\d+[-–—\s_]/i.test(lot.folderName) && !lot.reserved);
  if(expected.length){
    const upcoming=p.locator('.card:has(.status-badge.upcoming)');
    assert.equal(await upcoming.count(),expected.length);
    assert.equal(await upcoming.locator('[data-cb-id], [data-photo-lot]').count(),0);
    if(!await p.locator('[data-filter=upcoming]').isVisible())await p.click('#advancedFiltersToggle');
    if(!await p.isVisible('[data-filter=upcoming]'))await p.click('.drawer-other > summary');
    await p.click('[data-filter=upcoming]');
    await p.click('#previewApply');
    await settle(p);
    assert.equal(await p.locator('.card').count(),expected.length);
    const link=upcoming.first().locator('.card-product-link');
    await link.click();
    await p.locator('#productDialog[open]').waitFor();
    assert.match(await p.locator('#productionDetails').innerText(),/not in stock/);
    assert.equal(await p.locator('#productDialog [data-photo-lot], #addContainerLot button').count(),0);
    await dismiss(p,'#productDialog');
    if(!await p.locator('[data-filter=all]').isVisible())await p.click('#advancedFiltersToggle');
    if(!await p.isVisible('#inventoryFilters [data-filter=all]'))await p.click('.drawer-other > summary');
    await p.click('#inventoryFilters [data-filter=all]');
    await p.click('#previewApply');
    await settle(p);
  }
  const sort=p.locator('#sortSelect');
  for(const mode of ['name','oldest','area','slabs','newest']) {
    await p.click('#advancedFiltersToggle');
    await sort.selectOption(mode);
    await p.click('#previewApply');
    const groups=await p.locator('.card .status-badge').evaluateAll(nodes=>nodes.map(node=>
      node.classList.contains('production') ? 3 : node.classList.contains('upcoming') ? 2 : 0));
    assert.deepEqual(groups,order.map(rank=>rank>1?rank:0),mode);
  }
  await p.reload();
  await p.locator('.card').first().waitFor({state:'attached'});
  assert.equal(await sort.inputValue(),'newest');
  assert.match(await p.locator('.card').last().innerText(),/In production/);
  await p.fill('#searchInput','Euromosa Garden');
  await p.locator('#searchInput').blur();
  const gardens=customerLots.filter(lot=>/euromosa\s+garden/i.test(lot.name));
  assert.equal(await p.locator('.card').count(),gardens.length);
  await checkStockFigures(p,gardens);
  assert.equal(await p.locator('.card .status-badge.reserved').count(),gardens.filter(lot=>lot.reserved).length);
  // Newer reservations can precede K5955 under "newest". Production stays last.
  assert.equal(await p.locator('.card').filter({hasText:'K5955'}).count(),1);
  assert.match(await p.locator('.card').last().innerText(),/In production/);
  for(const status of ['production','available']) {
    if(!await p.locator('[data-filter='+status+']').isVisible())await p.click('#advancedFiltersToggle');
    if(!await p.isVisible('[data-filter='+status+']'))await p.click('.drawer-other > summary');
    await p.click('[data-filter='+status+']');
    await p.click('#previewApply');
    await settle(p);
    const card=p.locator('.card');
    assert.equal(await card.count(),1);
    assert.match(await card.innerText(),status==='production'?/In production/:/K5955/);
    if(status==='production') {
      assert.equal(await card.locator('[data-cb-id], [data-photo-lot]').count(),0);
      await card.locator('.card-product-link').click();
      await p.locator('#productDialog[open]').waitFor();
      assert.equal(await p.locator('#productDialog [data-photo-lot], #addContainerLot button').count(),0);
      await dismiss(p,'#productDialog');
      await p.reload();
      await card.waitFor();
      assert.match(await card.innerText(),/In production/);
    } else {
      assert.equal(await card.locator('[data-photo-lot]:not([data-reserved])').count(),1);
    }
  }
  await close();
}
// The stock refresh completes asynchronously. Only accept a new intercepted handoff.
async function handoff(page,selector){
  const result=/copy/i.test(selector)?'copied':'draft';
  await page.evaluate(key=>{delete window[key]},result);
  await page.click(selector);
  await page.waitForFunction(key=>!!window[key],result);
}
module.exports = {handoff,open,checkSize,dismiss,settle,inventory,origin};
if (require.main===module) (async()=>{
  for (const engine of engines.length?engines:['chrome']) {
    const browser = engine==='chrome'? await playwright.chromium.launch({channel:'chrome'}):await playwright[engine].launch();
    try {
      console.log(engine,browser.version(),inventory.products.length,'lots');
      for (const [width,height] of widths) {
        await layout(browser,engine,width,height);
        console.log('Layout',width,height);
      }
      if(inventory.products.some(product=>product.reserved && product.pcs)) {
        for(const width of [320,390]) await compactPhotos(browser,engine,width);
      }
      await keyboardJourney(browser,engine);
      await formKeyboard(browser,390,844,392,82);
      await formKeyboard(browser,844,390,181,71);
      console.log('Keyboard bounds, input and dismissal');
      for (const width of [390,1440]) {
        await floorJourney(browser,engine,width);
        await journey(browser,engine,width,844);
        if(inventory.products.some(product=>product.reserved && product.pcs)) await photoChecks(browser,width);
        if (inventory.products.some(product=>product.name==='Euromosa Garden Production')) await statusChecks(browser,width);
        console.log('Journeys',width);
      }
    } finally { await browser.close(); }
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
