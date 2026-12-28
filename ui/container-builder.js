(() => {
  const core = window.LucraContainerCore;
  const {say,summary,totals,weight,review,propose}=window.LucraReview;
  let alternativeNeeds, undoPlan, inventoryPosition;
  const { issueLabel, decimalInput, decimalText, escape, automaticContainerTitle, bundleMoveDecision, confirmReservedLot, bundleEstimates, fitDecision, longSlabNote, lotLabel, plural, quantityMarkup, floorDiagram } = window.LucraContainerDisplay;
  const $ = id => document.getElementById(id);
  const format = new Intl.NumberFormat(say('en-GB','tr-TR'), { maximumFractionDigits: 2 });
  const areaLabel = sqm => format.format(LucraUnits.areaValue(sqm))+' '+LucraUnits.area;
  const roundKg = kg => format.format(Math.round(kg)) + ' kg';
  const symbol = path => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const back = symbol('M14.5 5 7.5 12l7 7');
  const next = symbol('M9 5l7 7-7 7');
  const plus = symbol('M5 12h14M12 5v14');
  const cross = symbol('M6 6l12 12M6 18 18 6');
  const chat = symbol('M21 12a8 8 0 0 1-8 8H4l1.8-4.3A8.3 8.3 0 1 1 21 12ZM8.5 11.5h7M8.5 14.5H13');
  const workspace = document.createElement('dialog');
  workspace.id = 'cbWorkspace';
  workspace.className = 'container-builder';
  workspace.setAttribute('aria-labelledby', 'cbWorkspaceTitle');
  workspace.innerHTML = `
    <header class="cb-bar"><div>
      <button id="cbBack" autofocus>${back} ${say('Inventory','Envanter')}</button>
      <button id="cbShare">${symbol('M9 5l3-3 3 3M12 2v13M6 9H4v12h16V9h-2')}<span>${say('Copy plan link','Plan bağlantısını kopyala')}</span></button>
    </div></header>
    <main class="cb-main">
      <span id="cbShareFeedback" role="status"></span>
      <div class="cb-titlerow"><h1 id="cbWorkspaceTitle">${say('Container plan','Konteyner planı')}</h1>
        <button class="cb-action" id="cbAddContainer">${plus} ${say('Add container','Konteyner ekle')}</button></div>
      <p class="cb-message" id="cbStatus" role="status" hidden></p>
      <button class="cb-link" id="cbUndo" hidden>${say('Undo','Geri al')}</button>
      <p class="cb-sr-only" id="cbLive" role="status"></p>
      <div id="cbTabs" role="group" aria-label="${say('Choose a container','Konteyner seçin')}"></div>
      <div id="cbPlacement" tabindex="-1"></div>
      <div id="cbBuilder">
        <section id="cbPlanPanel" aria-label="${say('Container layout','Konteyner yerleşimi')}">
          <div id="cbPlan" tabindex="-1"></div>
          <div id="cbProposals" hidden>
            <button class="cb-action" id="cbFill">${say('Fill container','Konteyneri doldur')}</button>
            <button class="cb-action" id="cbCombine">${say('Combine lots','Lotları birleştir')}</button>
          </div>
        </section>
        <section class="cb-selection" aria-labelledby="cbLotsTitle">
          <div class="cb-row"><h2 id="cbLotsTitle">${say('Selected lots','Seçili lotlar')}</h2><button id="cbBrowseInventory" class="cb-link">${plus} ${say('Add lots','Lot ekle')}</button></div>
          <div id="cbLots"></div><div id="cbEnquiries"></div>
          <div id="cbAllocations"></div>
          <div id="cbMove"></div>
        </section>
        <details class="cb-options">
          <summary id="cbSettingsTitle">${say('Equipment &amp; payload','Ekipman ve yük kapasitesi')} <span id="cbConfig"></span></summary>
          <div id="cbSettings"></div>
        </details>
      </div>
      <section id="cbSuggestions" aria-labelledby="cbSuggestionsTitle">
        <div class="cb-row">
          <h2 id="cbSuggestionsTitle" tabindex="-1">${say('Complete your container','Konteynerinizi tamamlayın')}</h2>
          <div class="cb-arrows"><button data-scroll="-1" aria-label="${say('Previous materials','Önceki malzemeler')}">${back}</button><button data-scroll="1" aria-label="${say('Next materials','Sonraki malzemeler')}">${next}</button></div>
        </div>
        <div class="cb-tools">
          <p id="cbFitCaption" role="status"></p>
          <div class="cb-filter">
            <label>${symbol('M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM16 16l5 5')}
              <input id="cbLotSearch" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${say('Material or block','Malzeme veya blok')}" aria-label="${say('Search material or block','Malzeme veya blok ara')}"></label>
            <button id="cbSaved" aria-pressed="false">${symbol('M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z')} ${say('My List','Listem')}</button>
          </div>
        </div>
        <button type="button" class="cb-link" id="cbExitAlternatives" hidden></button>
        <div id="cbRail" role="list" aria-label="${say('Inventory bundles','Stoktaki bandıllar')}" tabindex="0"></div>
      </section>
      <footer class="cb-bottom">
        <p id="cbPackingDetails"></p>
        <div class="cb-request">
          <div id="cbShipmentTotal"></div>
          <button class="cb-action cb-dark" id="cbReviewQuote">${chat} ${say('Request quote','Teklif iste')}</button>
        </div>
      </footer>
    </main>`;
  document.body.append(workspace);
  window.LucraContainerDisplay.bindDiagram($('cbPlan'));
  const detail = document.createElement('dialog');
  detail.id = 'cbPhoto';
  detail.className = 'container-builder';
  detail.setAttribute('aria-label', say('Material photos','Malzeme fotoğrafları'));
  document.body.append(detail);
  let products = new Map();
  let pickerSearchIndex, state, shipment;
  let active = 0, highlighted = null;
  let saveToLocalDraft = true, savedOnly = false, sharedPlan = false, stockNotice = '';
  let savedDraft, requirementEditor;
  // The cart follows storage changes, but the open editor and quote are snapshots.
  // Check the stored value again at action time in case the storage event is late.
  const conflict = document.createElement('dialog');
  conflict.id = 'cbDraftConflict';
  conflict.className = 'container-builder';
  conflict.setAttribute('aria-labelledby','cbConflictTitle');
  conflict.innerHTML = `<h2 id="cbConflictTitle">${say('Plan changed in another tab','Plan başka bir sekmede değişti')}</h2>
    <p>${say('Review the latest saved quantities before editing or requesting a quote.','Düzenlemeden veya teklif istemeden önce son kaydedilen miktarları kontrol edin.')}</p>
    <button type="button" class="cb-action cb-dark">${say('Reload saved plan','Kayıtlı planı yeniden yükle')}</button>`;
  document.body.append(conflict);
  conflict.querySelector('button').onclick=()=>{
    const url=new URL(location.href);
    url.hash='container';
    history.replaceState(history.state,'',url);
    location.reload();
  };
  function draftCurrent(){
    if(!saveToLocalDraft || savedDraft===undefined || readLocalDraft()===savedDraft)return true;
    if(workspace.open && !conflict.open){
      if(requirementEditor?.open)requirementEditor.close('cancel');
      $('cbRequest')?.close();
      conflict.showModal();
    }
    return false;
  }
  function protectDraft(event){
    if(!workspace.open || event.target.closest('#cbBack') || draftCurrent())return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  for(const type of ['click','input','change'])workspace.addEventListener(type,protectDraft,true);
  $('cbRequest').addEventListener('click',protectDraft,true);
  window.addEventListener('storage',event=>{
    if(workspace.open && (event.key===core.draftKey || event.key===null))draftCurrent();
  });
  window.addEventListener('pageshow',()=>{if(workspace.open)draftCurrent()});
  const quantity = id => core.quantity(state, id, products.get(id));
  const sum = (units, key) => units.reduce((n, unit) => n + (unit[key] || 0), 0);

  function open(records, requested = [], { hash = '', quote = false, prepared, container = 0, arrival = '', alternatives = null, combine = null } = {}) {
    if (!records) return;
    if(!workspace.open)inventoryPosition={left:scrollX,top:scrollY,behavior:'instant'};
    alternativeNeeds=alternatives;
    undoPlan=null;
    $('cbUndo').hidden=true;
    workspace.querySelector('.cb-options').open=false;
    products = core.indexLots(records);
    pickerSearchIndex = inventoryIndex([...products.values()].filter(p=>!sharedCollectionActive||sharedCollectionKeys.has(productKey(p))));
    sharedPlan = hash.startsWith('#plan=');
    saveToLocalDraft = !sharedPlan && !prepared?.separate;
    if(saveToLocalDraft && !prepared)window.LucraContainerCart.reload();
    savedDraft=readLocalDraft();
    workspace.toggleAttribute('data-temporary-plan',!saveToLocalDraft);
    if (prepared) state = prepared.state;
    else if (sharedPlan) state = window.LucraPlanQuote.read(hash.slice(6),products);
    else state = structuredClone(window.LucraContainerCart.snapshot().state);
    const review=sharedPlan && window.LucraContainerLinks.stockReview(hash.slice(6),state,products);
    stockNotice=review==='changed'
      ? say('Stock or packing changed since this plan was shared. Check the updated quantities and totals.',
        'Plan paylaşıldıktan sonra stok veya paketleme değişti. Güncel adet ve toplamları kontrol edin.')
      : review==='legacy'?say('This older link has no stock snapshot. Check the quantities and totals against the original.',
        'Bu eski bağlantıda stok kaydı yok. Adet ve toplamları ilk planla karşılaştırın.'):'';
    active = container;
    highlighted = null;
    savedOnly = false;
    $('cbLotSearch').value = '';
    $('cbSaved').setAttribute('aria-pressed','false');
    const entering = arrival ? [arrival] : [];
    let skipped = 0, reserved = 0;
    for (const id of [...new Set(requested)].slice(0, 100)) {
      if (state.lots.some(item => item.id === id)) continue;
      const lot = products.get(id);
      if (lot?.reserved && lot.units.length) reserved++;
      else if (lot && (needsFor(id) || lot.thicknessMm && lot.thicknessMm!==core.packing.slabThicknessMm)) {
        const test=propose(state,products,id,needsFor(id));
        if(test?.facts.action==='add'){state=test.state;entering.push(id+':1')}
        else skipped++;
      }else if (core.setQuantity(state, id, lot, 1,false,needsFor(id))) entering.push(id + ':1');
      else skipped++;
    }
    const saved = !prepared || !saveToLocalDraft || saveDraft();
    $('cbStatus').textContent = [
      sharedPlan && !state.lots.length && !state.enquiries?.length ? say('This link is incomplete or a lot is unavailable. Ask the sender for a new link or PDF.','Bağlantı eksik veya bir lot artık mevcut değil. Gönderenden yeni bağlantı veya PDF isteyin.') :
        sharedPlan ? say('Shared plan · Changes here won’t replace your saved plan.','Paylaşılan plan · Buradaki değişiklikler kayıtlı planınızı etkilemez.') : '',
      stockNotice,
      prepared?.separate ? say('Separate plan. Copy the link to keep it.','Ayrı plan. Saklamak için bağlantıyı kopyalayın.') : '',
      !saved ? say('Could not save this plan on this device. Copy the link to keep it.','Plan bu cihaza kaydedilemedi. Saklamak için bağlantıyı kopyalayın.') : '',
      skipped ? say(`${plural(skipped, 'unavailable lot')} skipped.`,`Mevcut olmayan ${skipped} lot atlandı.`) : '',
      reserved ? say(`${plural(reserved, 'reserved lot')} need confirmation.`,`${reserved} rezerve lot için teyit gerekli.`) : '',
    ].filter(Boolean).join(' ');
    $('cbStatus').hidden = !$('cbStatus').textContent;
    const previousCount = state.containers.length;
    const nextShipment = prepared?.shipment ?? (requested.length && entering.length
      ? persist(core.planAfterBundleChange(state, products, { entering })) : core.planSavedShipment(state, products));
    if (!workspace.open) workspace.showModal();
    render({ enteringBundles: prepared?.entering ?? entering, nextShipment,
      automaticAdded: prepared?.automaticAdded ?? state.containers.length - previousCount });
    workspace.scrollTop = 0;
    if(alternatives)showAlternatives(alternatives);
    if(combine)previewProposal(true,combine);
    $('cbRail').scrollLeft = 0;
    if (sharedPlan && (state.lots.length || state.enquiries?.length) && (hash.startsWith('#plan=q2.') || new URLSearchParams(location.search).get('view') === 'quote')) {
      window.LucraPlanQuote.open({state, shipment, products, sharedPlan, stockNotice, draftCurrent});
    } else if (quote) openQuote();
  }

  function lotThumbnail(lot, lazy = false) {
    const photo = lot && productThumbnailImage(lot);
    const src = photo?.thumbSrc || photo?.src;
    return `<span class="cb-lot-photo" aria-hidden="true"><span class="cb-photo-placeholder">${say('No photo','Fotoğraf yok')}</span>
      ${src ? `<img src="${escape(src)}" alt="" loading="${lazy ? 'lazy' : 'eager'}" referrerpolicy="no-referrer">` : ''}</span>`;
  }
  function needsFor(id){
    const item=state.lots.find(entry=>entry.id===id);
    return item ? item.needs : alternativeNeeds || (savedOnly ? LucraNeeds.list(id) : LucraNeeds.current(id));
  }
  function renderLots() {
    const multi = shipment.plans.length > 1;
    const loaded = shipment.plans[active].units;
    $('cbAllocations').innerHTML=window.LucraPlanQuote.splitNotes(state,shipment,products)
      .map(note=>`<p>${escape(note)}</p>`).join('');
    $('cbEnquiries').innerHTML=(state.enquiries||[]).map((e,i)=>`
      <article><b>${escape(lotLabel(products.get(e.id)))}</b>
      <p>${e.slabs} ${say('slabs · Alternatives requested, excluded from load','plaka · Alternatif isteği, yüke dahil değil')}</p>
      <p>${escape(LucraSizing.describe(e.needs,language==='tr'))}</p>
      <button class="cb-link" data-drop-enquiry="${i}">${say('Remove request','İsteği kaldır')}</button></article>`).join('');
    const relevant = state.lots.filter(item => loaded.some(u => u.lotId === item.id) || placementIssues.has(item.id));
    $('cbLots').innerHTML = relevant.map(item => {
      const lot = products.get(item.id);
      const qty = lot ? quantity(item.id) : 0;
      const units = loaded.filter(u => u.lotId === item.id);
      const issues = placementIssues.get(item.id);
      const name = escape(lotLabel(lot));
      const code = lot?.code && lot.code !== '—' ? escape(lot.code) : '';
      const confirm = core.needsReservedConfirmation(state, item.id, lot);
      const shared = multi && qty !== units.length;
      const measure = units.length ? `${plural(sum(units,'slabs'),'slab')} · ${areaLabel(sum(units,'sqm'))} · ${roundKg(sum(units,'kg'))}` : say('Needs review','Kontrol gerekli');
      const {facts:decisions,matched,otherUse,slabs}=core.bundleFacts(item,lot,units);
      const primary=slabs-otherUse;
      const discrepancy=decisions.some(f=>f.rank===3);
      const pending=decisions.some(f=>f.rank>0);
      const status=units.length && (item.needs || otherUse) ? [
        primary && item.needs && decisions.every(f=>f.matching!=null) && say(matched+' of '+primary+' estimated matches',primary+' plakadan '+matched+' tahmini uygun'),
        otherUse && say(plural(otherUse,'slab')+' for another use',otherUse+' plaka başka kullanım için'),
        discrepancy?say('Needs alternatives','Alternatif gerekli'):pending?say('Provisional','Geçici'):'',
        !discrepancy && [...new Set(decisions.map(LucraReview.reason).filter(Boolean))].join(' · ')
      ].filter(Boolean).join(' · '):'';
      const plannedSources = lot && core.sources(lot,item.needs,item.packingSize);
      const controls = !plannedSources?.length ? '' : confirm
        ? `<button class="cb-link" data-review-reserved>${say('Review reserved lot','Rezerve lotu incele')}</button>`
        : quantityMarkup(qty, plannedSources.length, lotLabel(lot), lot.reserved, !plannedSources[0].length);
      return `<article class="cb-lot" data-id="${escape(item.id)}">
        <div class="cb-lot-row">
          <button class="cb-visual" data-photo="${escape(item.id)}" aria-label="${say(`View ${name}`,`Görüntüle · ${name}`)}" ${lot?.images?.length ? '' : 'disabled'}>${lotThumbnail(lot)}</button>
          <div class="cb-lot-identity">
            <h3><button data-highlight aria-pressed="${highlighted===item.id}" ${units.length?'':'disabled'} aria-label="${say(`Highlight ${name}`,`Vurgula · ${name}`)}">${escape(lot?.name || say('Unavailable lot','Mevcut olmayan lot'))}</button></h3>
            <p>${code}${lot?.reserved ? say(' · Reserved',' · Rezerve') : ''}${multi ? ' · '+plural(units.length,'bundle')+say(' here',' bu konteynerde') : ''}</p>
          </div>
          ${shared ? `<button class="cb-link" data-manage>${say(`${plural(qty,'bundle')} total`,`Toplam ${qty} bandıl`)}</button>` : !confirm ? controls : ''}
          <p class="cb-lot-measure">${measure}</p>
        </div>
        ${lot && (!otherUse || primary) ? `<button class="needs-control" data-requirements aria-label="${escape(say('Edit requirements','Koşulları düzenle')+' · '+lotLabel(lot))}">${escape(LucraNeeds.report(lot,item.needs) || say('Add requirements','Ölçü ekle'))}</button>` : ''}
        ${status?`<p class="cb-suitability ${pending?'needs-review':''}">${escape(status)}</p>`:''}
        ${units.length?`<p class="cb-model">${escape(LucraReview.basis(units))}<br>${escape(weight(lot))}</p>`:''}
        ${issues ? `<p class="cb-lot-issue">${escape([...issues.reasons].join(' · '))}</p>` : ''}
        ${confirm ? controls : ''}
        <details class="cb-bundle-details"><summary>${say('Bundle details','Bandıl ayrıntıları')}</summary>
          ${shared && !confirm ? `<p>${say('Quantity across all containers','Tüm konteynerlerdeki toplam adet')}</p>${controls}` : ''}
          ${bundleEstimates(units)}
          ${units.map((unit,i)=>decisions[i].otherUse || decisions[i].suitability==='incompatible'
            ? `<button class="cb-link" data-use="${unit.number}">${say('Bundle ','Bandıl ')+unit.number} · ${decisions[i].otherUse
              ? say('Return to main use','Asıl kullanıma döndür') : say('Use for another purpose','Başka bir amaçla kullan')}</button>` : '').join('')}
          ${units.filter(u => u.slabs < u.originalSlabs).map(u =>
            `<button class="cb-link" data-restore-size="${u.number}">${say(`Restore bundle ${u.number} to ${u.originalSlabs} slabs`,`${u.number}. bandılı yeniden ${u.originalSlabs} plakaya çıkar`)}</button>`).join('')}
          <button class="cb-link cb-remove" data-remove aria-label="${say(`Remove all bundles of ${name}`,`Tüm bandılları kaldır · ${name}`)}">${say('Remove lot from plan','Lotu plandan kaldır')}</button>
        </details>
      </article>`;
    }).join('') || `<p class="cb-empty">${say('Choose a photo below to see the stone and add your first bundle.','Taşı incelemek ve ilk bandılı eklemek için aşağıdan bir fotoğraf seçin.')}</p>`;
  }

  let placementIssues = new Map();
  function renderPlacement(automaticAdded, feedback) {
    placementIssues = new Map();
    for (const issue of shipment.unplaced) {
      const lot = products.get(issue.lotId);
      if (!placementIssues.has(issue.lotId)) placementIssues.set(issue.lotId, { count: 0, unknown: false, reasons: new Set() });
      const item = placementIssues.get(issue.lotId);
      item.count += issue.count ?? 0;
      item.unknown ||= issue.count == null;
      const reason = issue.reason === 'Slab length unavailable' && lot?.sqm == null ? 'Missing slab dimensions and area' :
        issue.reason === 'Slab length unavailable' ? 'Missing slab dimensions' :
        issue.reason === 'Bundle weight unavailable' && lot?.sqm == null ? 'Missing slab area' : issue.reason;
      item.reasons.add(issueLabel(reason));
    }
    const pending = [...placementIssues.values()].reduce((sum, issue) => sum + issue.count, 0);
    const unknown = [...placementIssues.values()].some(issue => issue.unknown);
    $('cbPlacement').innerHTML = [
      automaticAdded ? automaticContainerTitle(shipment.plans.length - automaticAdded + 1, automaticAdded) + '.' : '',
      feedback, placementIssues.size ? `${unknown ? plural(placementIssues.size,'lot') : plural(pending,'bundle')} ${say('pending review.','kontrol bekliyor.')}` : ''
    ].filter(Boolean).map(msg => `<p>${escape(msg)}</p>`).join('');
  }

  // Ask the same placement engine that commits the next bundle. The first
  // eligible source in the pool is the one planShipment will actually use.
  const candidates = new Map();
  function suggestedMaterial(lot) {
    return (salesUnlocked || !window.lucraMatchesMaterialCategory || window.lucraMatchesMaterialCategory(lot)) &&
      (salesUnlocked || currentFilter!=='available' || lotStatus(lot)==='available');
  }
  function buildCandidates() {
    candidates.clear();
    const checks = shipment.plans.map(plan => core.suggestionCheck(plan));
    const empty = core.planShipment({containers:[core.nextContainerConfig(state)], lots:[]},products).plans[0];
    const fitsNew = core.suggestionCheck(empty);
    for (const [id, lot] of products) {
      if(!suggestedMaterial(lot))continue;
      const sources=core.sources(lot,needsFor(id),state.lots.find(item=>item.id===id)?.packingSize);
      if (core.enquiryOnly(lot) || !sources.length || quantity(id) >= sources.length) continue;
      const pool = shipment.available.get(id) ?? sources.slice(quantity(id));
      if (!pool.length) continue;
      const needs=needsFor(id);
      const {unit,target,facts}=core.candidate(lot,needs,pool,checks,active,shipment.plans.length<100 && fitsNew);
      if(alternativeNeeds && (JSON.stringify(needs)!==JSON.stringify(alternativeNeeds) ||
        facts.suitability==='incompatible' || lot.reserved || !unit))continue;
      const reserved=core.needsReservedConfirmation(state,id,lot);
      const fits=facts.rank===0 && facts.placement==='active' && !lot.reserved;
      const mismatch=facts.suitability==='incompatible';
      const label=lot.reserved ? say('Reserved','Rezerve') : !unit ? say('Needs space','Yer gerekli')
        : mismatch ? say('Doesn’t match','Uygun değil') : facts.rank ? say('Needs confirmation','Teyit gerekli')
        : fits ? needs?say('Meets requirements','Koşullara uygun'):say('Fits here','Buraya sığar')
        : target<0 ? say('New container','Yeni konteyner'):say('Container ','Konteyner ')+(target+1);
      const action=!unit ? say('Review details','Detaylar') : reserved ? say('Check availability','Stok sor')
        : mismatch ? say('Review options','Seçenekleri incele')
        : facts.rank ? say('Review bundle','Bandılı incele')
        : target<0 ? say('Add to new container','Yeni konteynere ekle')
        : target!==active ? say('Add to Container ','Konteynere ekle ')+(target+1) : say('Add bundle','Bandıl ekle');
      candidates.set(id,{id,lot,target,unit,fits,reserved,label,action,facts});
    }
  }

  function renderRail(reset = false) {
    const rail = $('cbRail');
    const scroll = rail.scrollLeft;
    const query = $('cbLotSearch').value.trim();
    const result = query ? pickerSearchIndex.match(query) : null;
    const matches = result ? new Set(result.nameMatches || result.products) : null;
    const accents = result?.accentMatches;
    const saved = savedOnly ? new Set(selectedPresentationProducts().map(productKey)) : null;
    const items = [...candidates.values()].filter(row => (!sharedCollectionActive || sharedCollectionKeys.has(row.id)) && (!saved || saved.has(row.id)) && (!matches || matches.has(row.lot)));
    items.sort((a,b) => Number(b.fits)-Number(a.fits) || Number(a.lot.reserved)-Number(b.lot.reserved)
      || Number(!a.unit)-Number(!b.unit) || a.facts.rank-b.facts.rank || Number(a.target!==active)-Number(b.target!==active)
      || window.LucraInventorySearch.compareColours(accents,a.lot,b.lot));
    const count=items.filter(row=>row.fits).length;
    const common=alternativeNeeds || (!savedOnly && LucraNeeds.applied());
    const exact=items.length===1 && items[0].facts.suitability==='incompatible' &&
      query && query.replace(/\s/g,'').toUpperCase()===items[0].lot.code;
    const category=window.LucraMaterialCategory?.get();
    $('cbFitCaption').textContent = [
      !salesUnlocked && category && category!=='all' && $('materialFilter')?.selectedOptions[0]?.textContent,
      exact ? items[0].lot.code+say(' found · Doesn’t meet ',' bulundu · Koşullara uymuyor · ')+LucraSizing.describe(items[0].facts.needs,language==='tr')
        : count ? say(plural(count,'lot')+' '+(count===1?'fits':'fit')+' Container '+(active+1),count+' lot uygun')
        : say('No confirmed matches','Teyitli eşleşme yok'),
      !exact && common && LucraSizing.describe(common,language==='tr'),
      result?.nameMatches && say('Name matches only. Colors unverified.','Yalnızca ad eşleşiyor. Renkler teyit edilmedi.'),
      count>0 && count<items.length && say('Other options follow','Diğer seçenekler aşağıda'),
      !items.length && say('No matching bundles.','Uygun bandıl yok.')
    ].filter(Boolean).join(' · ');
    $('cbExitAlternatives').hidden=!alternativeNeeds;
    $('cbExitAlternatives').textContent=say('Showing alternatives · Show all','Alternatifler · Tümünü göster');
    rail.innerHTML = items.map(({id,lot,unit,label,fits,action,facts}) => `
      <article class="cb-material" role="listitem">
        <button type="button" data-photo="${escape(id)}" aria-label="${say(`View photos of ${escape(lotLabel(lot))}`,`Fotoğrafları gör · ${escape(lotLabel(lot))}`)}">
          ${lotThumbnail(lot,true)}
          <span class="cb-fit-label ${fits?'is-fit':''}">${escape(label)}</span>
        </button>
        <h3>${escape(lot.name)}</h3>
        <p>${escape(lot.code || '—')}${unit ? ' · ' + plural(unit.slabs,'slab') : ''}${accents?.has(lot)?' · '+escape(result.parts.filter(part=>part.kind==='colour' && lot.veinColours?.includes(part.value)).map(part=>visualTagLabel(part.value)).join(', ')+say(' veins',' damar')):''}</p>
        <p>${unit ? areaLabel(unit.sqm)+' · '+roundKg(unit.kg) : say('Packing details needed','Paketleme bilgileri gerekli')}</p>
        ${facts.needs || facts.reason ? `<details class="cb-fit-note"><summary>${escape(summary(facts)||label)}</summary>
          ${escape([JSON.stringify(common)!==JSON.stringify(facts.needs) && LucraSizing.describe(facts.needs,language==='tr'),
            facts.lotCount!=null && facts.needs && say(facts.lotCount+' qualifying in lot',facts.lotCount+' uygun plaka'),weight(lot)].filter(Boolean).join(' · '))}</details>`:''}
        ${!facts.needs && !facts.reason && unit ? `<small class="cb-model">${escape(weight(lot))}</small>`:''}
        <button class="cb-material-add" ${unit?'data-suggest':'data-photo'}="${escape(id)}" aria-label="${escape(action+' · '+lotLabel(lot))}">${fits?plus:''}${escape(action)}</button>
      </article>`).join('');
    rail.scrollLeft = reset ? 0 : scroll;
    updateArrows();
  }
  function updateArrows() {
    const rail = $('cbRail');
    $('cbSuggestions').querySelector('[data-scroll="-1"]').disabled = rail.scrollLeft <= 2;
    $('cbSuggestions').querySelector('[data-scroll="1"]').disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth-2;
  }
  $('cbRail').addEventListener('scroll',updateArrows,{passive:true});
  new ResizeObserver(updateArrows).observe($('cbRail'));
  $('cbLotSearch').addEventListener('input',()=>renderRail(true));
  $('cbSaved').addEventListener('click', () => {
    savedOnly = !savedOnly;
    $('cbSaved').setAttribute('aria-pressed',String(savedOnly));
    buildCandidates();
    renderRail(true);
  });
  $('cbSuggestions').addEventListener('click',event=>{
    const arrow = event.target.closest('[data-scroll]');
    const card = $('cbRail').firstElementChild;
    if (!arrow || !card) return;
    const width = card.getBoundingClientRect().width + 16;
    const visible = Math.max(1, Math.floor(($('cbRail').clientWidth+16)/width));
    $('cbRail').scrollBy({left:Number(arrow.dataset.scroll)*width*visible,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  });

  // iOS can pan the visual viewport after it reveals the keyboard. Keep
  // the active section in the dialog's own scroll area, including after a
  // payload edit moves bundles between containers and changes the list height.
  const viewport = window.visualViewport;
  const keyboardFields = '#cbLimit, #cbSecuring, #cbLotSearch';
  const done = document.createElement('button');
  done.type = 'button';
  done.dataset.keyDone = '';
  done.textContent = say('Done','Bitti');
  let keyboardFrame = 0;
  function positionEditor() {
    if (workspace.dataset.entry) workspace.style.setProperty('--cb-key-top',Math.max(0,Math.round(viewport.offsetTop))+'px');
  }
  function updateEditor() {
    keyboardFrame = 0;
    const field = document.activeElement;
    const editing = workspace.open && workspace.contains(field) && field.matches(keyboardFields);
    const keyboard = viewport && viewport.scale === 1 && innerWidth <= 1024 &&
      (document.body.classList.contains('mobile-keyboard-open') || innerHeight - viewport.height > 100);
    const previous = workspace.dataset.entry;
    if (!editing || !keyboard) {
      if (!previous) return;
      delete workspace.dataset.entry;
      workspace.removeAttribute('data-short-view');
      workspace.style.removeProperty('--cb-key-top');
      workspace.style.removeProperty('--cb-key-height');
      done.remove();
      if (workspace.open && (editing || field === done || field === document.body || field === workspace)) {
        const anchor = previous === 'search' ? $('cbSuggestions') : $('cbSettingsTitle');
        anchor.scrollIntoView({block:'start',behavior:'instant'});
      }
      return;
    }
    const search = field.id === 'cbLotSearch';
    const mode = search ? 'search' : 'weight';
    workspace.style.setProperty('--cb-key-height',Math.round(viewport.height)+'px');
    workspace.toggleAttribute('data-short-view',viewport.height < 240);
    if (mode !== previous) {
      workspace.dataset.entry = mode;
      workspace.querySelector(search ? '.cb-filter' : '.cb-options').append(done);
    }
    positionEditor();
    const anchor = search ? workspace.querySelector('.cb-tools') : $('cbSettingsTitle');
    const top = workspace.getBoundingClientRect().top;
    const offset = anchor.getBoundingClientRect().top - top - (search ? 0 : 20);
    if (Math.abs(offset) > 1) workspace.scrollTop += offset;
  }
  function queueEditor() {
    if (!keyboardFrame) keyboardFrame = requestAnimationFrame(updateEditor);
  }
  function finishEntry() {
    const field = document.activeElement;
    if (field?.matches(keyboardFields)) field.blur();
    queueEditor();
  }
  done.addEventListener('click',finishEntry);
  workspace.addEventListener('keydown', event=>{
    if (!workspace.dataset.entry || event.key !== 'Enter' || event.isComposing || !event.target.matches(keyboardFields)) return;
    event.preventDefault();
    finishEntry();
  });
  for (const type of ['focusin','focusout','input','close']) workspace.addEventListener(type,queueEditor);
  viewport?.addEventListener('resize',()=>{if(workspace.open) queueEditor()});
  viewport?.addEventListener('scroll',positionEditor);

  function showPhotos(id,inspectOnly=false) {
    const lot = products.get(id);
    if (!lot) return;
    const row = inspectOnly ? null : candidates.get(id);
    const images = lot.images || [];
    const finish=language==='tr' && productSurfaceTypes(lot).length ? productSurfaceLabel(lot) : lot.finish;
    let at = Math.max(0, images.indexOf(productThumbnailImage(lot)));
    detail.innerHTML = `<div class="cb-row"><h2>${escape(lot.name)}</h2><button aria-label="${say('Close photos','Fotoğrafları kapat')}" data-done>${cross}</button></div>
      <div class="cb-hero-photo">
        <img alt="" referrerpolicy="no-referrer"><span role="status"></span>
        ${images.length>1 ? `<button data-skip="-1" aria-label="${say('Previous photo','Önceki fotoğraf')}">${back}</button><button data-skip="1" aria-label="${say('Next photo','Sonraki fotoğraf')}">${next}</button>` : ''}
      </div>
      <p>${escape(lot.code)} · ${escape([finish,lot.reserved?say('Reserved','Rezerve'):''].filter(Boolean).join(' · ')||say('Slab photos','Plaka fotoğrafları'))}</p>
      ${row?.unit?`<div class="cb-row"><p>${plural(row.unit.slabs,'slab')} · ${areaLabel(row.unit.sqm)} · ${roundKg(row.unit.kg)}</p>
        <button class="cb-action cb-dark" data-suggest="${escape(id)}">${escape(row.action)}</button></div>`
        : row ? `<p>${say('Check measurements and payload before adding this bundle.','Bandılı eklemeden önce ölçüleri ve yük sınırını kontrol edin.')}</p>` : ''}`;
    const image=detail.querySelector('img');
    const caption=detail.querySelector('[role=status]');
    function load() {
      const photo = images[at];
      image.hidden = !photo;
      caption.textContent = photo ? (at+1)+' / '+images.length : say('No photo available','Fotoğraf yok');
      if (photo) {
        image.alt=lot.name+' · '+(at+1);
        image.onerror=()=>{image.hidden=true;caption.textContent=say('Photo unavailable','Fotoğraf yüklenemedi')};
        image.src = photo.src || photo.thumbSrc;
      }
    }
    detail.onclick = event => {
      const step=event.target.closest('[data-skip]');
      if (step) { at=(at+Number(step.dataset.skip)+images.length)%images.length; load(); }
      if (event.target.closest('[data-done]')) detail.close();
      if (event.target.closest('[data-suggest]')) { detail.close(); suggest(id); }
    };
    load();
    detail.showModal();
  }
  function showAlternatives(needs){
    alternativeNeeds=needs;
    savedOnly=false;
    $('cbSaved').setAttribute('aria-pressed','false');
    $('cbLotSearch').value='';
    buildCandidates();renderRail(true);
    $('cbSuggestionsTitle').focus();
    $('cbSuggestions').scrollIntoView({block:'start'});
  }
  $('cbExitAlternatives').onclick=()=>showAlternatives(null);
  function previewProposal(split,origin) {
    if(!window.LucraContainerPreview || salesUnlocked)return;
    if(!settingsValid())return;
    const allowed=[...products.keys()].filter(id=>suggestedMaterial(products.get(id)) && (!sharedCollectionActive || sharedCollectionKeys.has(id)));
    const saved=new Set(selectedPresentationProducts().map(productKey));
    const start=JSON.stringify(state);
    const previous=readLocalDraft();
    window.LucraContainerPreview.open({state,shipment,active,products,allowed,saved,split,origin,needsFor,savedOnly,
      inspect:id=>showPhotos(id,true),
      commit(proposal) {
        if(!workspace.open || JSON.stringify(state)!==start || previous!==readLocalDraft())return false;
        const label=split?say('lot allocation','lot dağılımı'):say('fill','doldurma');
        remember(label);
        state=proposal.state;
        core.rememberPlacements(state,proposal.shipment.plans);
        const saved=saveDraft();
        if(saved && previous!==undefined)undoPlan.storage={previous,applied:JSON.stringify(state)};
        const message=say(proposal.slabs+' estimated slabs added.',proposal.slabs+' tahmini plaka eklendi.')+
          (saveToLocalDraft && !saved?say(' Could not save. Copy the plan link.',' Kaydedilemedi. Plan bağlantısını kopyalayın.'):'');
        render({nextShipment:proposal.shipment,feedback:message});
        return true;
      }
    });
  }
  if(window.LucraContainerPreview && !salesUnlocked){
    $('cbProposals').hidden=false;
    $('cbFill').onclick=()=>previewProposal(false);
    $('cbCombine').onclick=()=>previewProposal(true);
  }
  function remember(action){
    undoPlan={state:structuredClone(state),active};
    $('cbUndo').hidden=false;
    $('cbUndo').textContent=say('Undo ','Geri al · ')+action;
  }
  $('cbUndo').onclick=()=>{
    if(!undoPlan)return;
    const {storage}=undoPlan;
    if(storage) {
      if(readLocalDraft()!==storage.applied){
        $('cbUndo').hidden=true;
        $('cbStatus').hidden=false;
        $('cbStatus').textContent=say('Draft changed. Reopen the plan before editing.','Taslak değişti. Düzenlemeden önce planı yeniden açın.');
        return;
      }
      try {
        const saved=window.LucraProjects||localStorage;
        if(storage.previous===null)saved.removeItem(core.draftKey);
        else saved.setItem(core.draftKey,storage.previous);
        savedDraft=storage.previous;
      } catch {
        $('cbStatus').hidden=false;
        $('cbStatus').textContent=say('Could not restore the saved draft.','Kayıtlı taslak geri yüklenemedi.');
        return;
      }
    }
    ({state,active}=undoPlan);
    undoPlan=null;$('cbUndo').hidden=true;
    render({nextShipment:storage?core.planShipment(state,products):persist(),feedback:say('Plan restored','Plan geri alındı')});
    $('cbPlan').focus({preventScroll:true});
  };
  $('cbEnquiries').onclick=event=>{
    const drop=event.target.closest('[data-drop-enquiry]');
    if(!drop)return;
    remember(say('removal','silme'));
    state.enquiries.splice(+drop.dataset.dropEnquiry,1);
    render({nextShipment:persist()});
  };
  async function increase(id,needs=needsFor(id)){
    if(!settingsValid())return false;
    const lot=products.get(id),grant=core.needsReservedConfirmation(state,id,lot);
    if(grant && !await confirmReservedLot(lot))return false;
    const before=JSON.stringify(state);
    const proposal=propose(state,products,id,needs,active,grant);
    if(!proposal)return false;
    const response=await review(proposal,!quantity(id));
    if(!workspace.open || before!==JSON.stringify(state) || !draftCurrent())return false;
    if(response==='find'){showAlternatives(needs);return false}
    if(response==='edit'){
      requirementEditor=LucraNeeds.editor(lot,needs,value=>{
        if(workspace.open && draftCurrent())increase(id,value);
      });
      return false;
    }
    if(response==='enquire'){
      remember(say('request','istek'));
      core.addEnquiry(state,id,proposal.unit.slabs,needs);
      render({nextShipment:persist()});
      $('cbEnquiries').scrollIntoView({block:'center'});
      return false;
    }
    if(response!=='accept')return false;
    remember(say('addition','ekleme'));
    const automaticAdded=proposal.state.containers.length-state.containers.length;
    state=proposal.state;
    render({nextShipment:persist(proposal.shipment),enteringBundles:proposal.entering,showNewBundle:true,automaticAdded});
    $('cbLive').textContent=lotLabel(lot)+' · '+plural(quantity(id),'bundle');
    return true;
  }
  async function suggest(id) {
    if(!candidates.get(id)?.unit || !await increase(id))return;
    $('cbPlan').focus({preventScroll:true});
    $('cbPlanPanel').scrollIntoView({block:'start',behavior:'instant'});
  }
  workspace.addEventListener('click',event=>{
    const button=event.target.closest('[data-photo],[data-suggest]');
    if (!button) return;
    if (button.dataset.photo) showPhotos(button.dataset.photo);
    else suggest(button.dataset.suggest);
  });
  workspace.addEventListener('error',event=>{
    if (event.target.matches?.('.cb-lot-photo img')) event.target.hidden=true;
  },true);

  const optimize = document.createElement('button');
  optimize.id = 'cbOptimize';
  optimize.type = 'button';
  optimize.className = 'cb-action';
  optimize.innerHTML = `${symbol('M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4')} ${say('Optimize load','Yükü optimize et')}`;
  function addOptimizer() {
    if (!shipment.used.length && !shipment.waiting.length) return;
    const diagram = $('cbPlan').querySelector('.cb-diagram');
    diagram.append(optimize);
    diagram.insertAdjacentHTML('beforeend','<p class="cb-how">'+say('Tries other layouts for selected bundles, placing more in fewer containers.','Seçili bandıllar için daha az konteynerle farklı yerleşimler dener.')+'</p>');
    diagram.insertAdjacentHTML('beforeend','<p id="cbOptimizeResult" role="status"></p>');
  }

  function renderPlan(updateControls, enteringBundles = [], exiting = null) {
    const plan = shipment.plans[active];
    const {config, spec, units, kg, limit, area, layout} = plan;
    const percent = Math.round(kg / limit * 100);
    const tabs = $('cbTabs');
    const multi = shipment.plans.length > 1;
    $('cbWorkspaceTitle').textContent = multi ? say('Container plan','Konteyner planı') : say('Container 1','Konteyner 1');
    $('cbAddContainer').title = say(`Add a ${config.type} ft container`,`${config.type} ft konteyner ekle`);
    tabs.hidden = !multi;
    tabs.innerHTML = multi ? shipment.plans.map((p,i) =>
      `<button data-select="${i}" aria-pressed="${i===active}"><strong>${say('Container','Konteyner')} ${i+1}</strong>
       <small>${p.config.type} ft · ${p.units.length?plural(p.units.length,'bundle'):say('Empty','Boş')}</small></button>`).join('') : '';
    const tab = tabs.querySelector('[aria-pressed=true]');
    if (tab) {
      const t = tab.getBoundingClientRect(), r = tabs.getBoundingClientRect();
      if (t.right > r.right) tabs.scrollLeft += t.right-r.right+3;
      else if (t.left < r.left) tabs.scrollLeft -= r.left-t.left+3;
    }
    const warnings = [];
    if (config.limit > spec.payload) warnings.push(say(`The planning limit is capped at ${roundKg(spec.payload)} for this equipment.`,`Bu konteyner için en fazla ${roundKg(spec.payload)} yük planlanabilir.`));
    if (kg > limit) warnings.push(say('The securing allowance exceeds the payload limit.','Sabitleme ağırlığı yük sınırını aşıyor.'));
    if (longSlabNote(plan)) warnings.push(longSlabNote(plan));
    const diagram = exiting ? floorDiagram(exiting.plan.spec, exiting.plan.layout, products, [], 'MainExit', exiting.keys)
      : floorDiagram(spec, layout, products, enteringBundles);
    const capacity = spec.bundleSpaces ? say(`${units.length} of ${spec.bundleSpaces} spaces`,`${units.length} / ${spec.bundleSpaces} alan dolu`) : say(Math.round(layout.fill*100)+'% of floor','Taban alanı %'+Math.round(layout.fill*100));
    $('cbPlan').innerHTML = `${diagram}
      <div class="cb-row cb-mass"><strong>${roundKg(kg)}<span> / ${roundKg(limit)}</span></strong><b>${say(percent+'% of payload','Yük kapasitesi %'+percent)}</b></div>
      <progress id="cbPayloadBar" aria-label="${say('Weight capacity used','Kullanılan yük kapasitesi')}" max="100" value="${Math.min(100,kg/limit*100)}"></progress>
      <div class="cb-row cb-remaining"><span>${roundKg(Math.floor(Math.max(0,limit-kg)))} ${say('remaining','kalan')}</span><span>${capacity}</span></div>
      <p class="cb-totals">${plural(units.length,'bundle')} <i>·</i> ${plural(sum(units,'slabs'),'slab')} <i>·</i> ${areaLabel(area)}</p>
      ${units.length ? `<p class="cb-weight-note">${escape(window.LucraContainerDisplay.frameNote(units.length,config.securing))}</p>` : ''}
      ${warnings.map(w=>`<p class="cb-warning">${escape(w)}</p>`).join('')}
      ${fitDecision(shipment,products)}`;
    addOptimizer();
    $('cbMove').innerHTML = bundleMoveDecision(core.findBundleMove(shipment.plans));
    $('cbConfig').textContent=config.type+' ft · '+roundKg(limit);
    if(config.limit>spec.payload || kg>limit) workspace.querySelector('.cb-options').open=true;
    if (updateControls) $('cbSettings').innerHTML = `
      <label>${say('Container size','Konteyner boyutu')}<select id="cbType">
        ${['20','40'].map(type=>`<option value="${type}" ${config.type===type?'selected':''}>${type}${say(' ft standard',' ft standart')}</option>`).join('')}
      </select></label>
      <label>${say('Payload limit','Yük sınırı')}<span class="cb-number"><input id="cbLimit" type="text" inputmode="decimal" enterkeyhint="done" placeholder="${spec.payload}" value="${decimalText(config.limit)}" aria-label="${say('Payload limit in kilograms','Kilogram cinsinden yük sınırı')}"><span>kg</span></span></label>
      <label>${say('Securing weight','Sabitleme ağırlığı')}<span class="cb-number"><input id="cbSecuring" type="text" inputmode="decimal" enterkeyhint="done" placeholder="${say('Optional','İsteğe bağlı')}" value="${decimalText(config.securing)}" aria-label="${say('Securing weight in kilograms','Kilogram cinsinden sabitleme ağırlığı')}"><span>kg</span></span></label>
      <p class="cb-field-error" id="cbFieldError" role="status" hidden></p>
      <p>${decimalText(spec.length/1000)} × ${decimalText(spec.width/1000)}${say(' m interior · Max payload ',' m iç ölçüler · Azami yük ')}${roundKg(spec.payload)}</p>
      ${multi && !units.length ? `<button class="cb-link cb-remove" id="cbRemoveContainer">${say('Remove empty container','Boş konteyneri kaldır')}</button>` : ''}`;
    const {slabThicknessMm, addedDepthMm, frameLengthMm, clearanceMm, frameKg, kgPerSqm} = core.packing;
    $('cbPackingDetails').textContent = say(`Estimates use ${slabThicknessMm} mm slabs at ${kgPerSqm} kg/m², ${frameKg} kg per frame and any securing weight entered. The ${frameLengthMm/10} cm centered frame adds ${addedDepthMm/20} cm on each side. Minimum clearance is ${clearanceMm/10} cm. Final packing and route limits need confirmation.`,
      `Tahminlerde ${slabThicknessMm} mm plakalar için ${kgPerSqm} kg/m², her çerçeve için ${frameKg} kg ve varsa girilen sabitleme ağırlığı kullanılır. Ortalanmış ${frameLengthMm/10} cm çerçeve her iki yanda ${addedDepthMm/20} cm ek yer kaplar. Asgari boşluk ${clearanceMm/10} cm’dir. Nihai paketleme ve güzergâh sınırları teyit edilmelidir.`);
    const loaded = shipment.used;
    const accounting=core.loadFacts(state,shipment,products);
    if(accounting.placed!==accounting.unrestricted)
      $('cbPlan').insertAdjacentHTML('beforeend','<p class="cb-accounting">'+escape(totals(accounting))+'</p>');
    $('cbShipmentTotal').innerHTML = loaded.length ? `<b>${plural(loaded.length,'container')} · ${plural(loaded.reduce((n,p)=>n+p.units.length,0),'bundle')}</b><span>${areaLabel(sum(loaded,'area'))} · ${roundKg(sum(loaded,'kg'))} ${say('est.','tahmini')}</span>` : `<b>${say('No bundles loaded','Bandıl yüklenmedi')}</b>`;
    const progress=window.LucraPlanQuote.areaProgress(state,accounting,products);
    if(progress.length){
      const notice=document.createElement('strong');
      if(progress[0].short)notice.className='cb-shortfall';
      notice.textContent=progress.length===1?progress[0].label:
        say('Area targets met','Ulaşılan alan hedefi')+' · '+progress.filter(goal=>!goal.short).length+'/'+progress.length+
        say(' · See quote for details',' · Detaylar teklifte');
      $('cbShipmentTotal').append(notice);
    }
    if(accounting.alternatives){
      const warning=document.createElement('strong');
      warning.className='cb-shortfall';
      warning.textContent=say(plural(accounting.alternatives,'slab')+(accounting.alternatives===1?' needs':' need')+' alternatives',
        accounting.alternatives+' plaka için alternatif gerekli');
      $('cbShipmentTotal').append(warning);
    }
    highlightBundles();
  }

  function persist(nextShipment = core.planShipment(state, products)) {
    core.rememberPlacements(state, nextShipment.plans);
    saveDraft();
    return nextShipment;
  }

  function readLocalDraft() {
    if(saveToLocalDraft)try {return localStorage.getItem(core.draftKey);} catch {}
  }
  function saveDraft() {
    if (!saveToLocalDraft || !draftCurrent()) return false;
    try {
      const raw=JSON.stringify(state);
      (window.LucraProjects||localStorage).setItem(core.draftKey, raw);
      savedDraft=raw;
      return true;
    } catch { return false; }
  }

  function highlightBundles() {
    const shapes = [...$('cbPlan').querySelectorAll('[data-bundle-lot]')];
    const hasMatch = shapes.some(shape => shape.dataset.bundleLot === highlighted);
    for (const shape of shapes) {
      shape.classList.toggle('cb-bundle-muted', hasMatch && shape.dataset.bundleLot !== highlighted);
    }
  }

  $('cbBrowseInventory').addEventListener('click', () => {
    $('cbSuggestionsTitle').focus({preventScroll:true});
    $('cbSuggestions').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  });

  let exitTimer;
  function render({ enteringBundles = [], updateControls = true, showNewBundle = false, exiting = null,
    nextShipment = core.planSavedShipment(state, products), automaticAdded = 0, feedback = '' } = {}) {
    clearTimeout(exitTimer);
    shipment = nextShipment;
    window.LucraContainerDisplay.prepareShipment(shipment,state);
    core.rememberPlacements(state, shipment.plans);
    if (automaticAdded) active = shipment.plans.length - 1;
    else if (showNewBundle) {
      const index = shipment.plans.findIndex(plan => plan.units.some(unit => enteringBundles.includes(unit.lotId + ':' + unit.number)));
      if (index >= 0) active = index;
    }
    active = Math.max(0, Math.min(active, shipment.plans.length - 1));
    if (exiting?.index !== active || matchMedia('(prefers-reduced-motion: reduce)').matches) exiting = null;
    if (!state.lots.some(item => item.id === highlighted)) highlighted = null;
    $('cbShareFeedback').replaceChildren();
    renderPlacement(automaticAdded, feedback);
    buildCandidates();
    renderRail();
    renderLots();
    renderPlan(updateControls, enteringBundles, exiting);
    if (exiting) {
      exitTimer = setTimeout(() => {
        const { spec, layout } = shipment.plans[active];
        const diagram = $('cbPlan').querySelector('.cb-diagram');
        if (diagram?.querySelector('.cb-bundle-out')) {
          diagram.outerHTML = floorDiagram(spec, layout, products);
          addOptimizer();
          highlightBundles();
        }
      }, 560 + Math.min((exiting.keys.length - 1) * 90, 220));
    }
    $('cbAddContainer').disabled = shipment.plans.length >= 100;
    $('cbShare').disabled = !state.lots.length && !state.enquiries?.length;
    const canQuote = !!state.enquiries?.length || state.lots.some(item => products.has(item.id) && !core.needsReservedConfirmation(state, item.id, products.get(item.id)));
    $('cbReviewQuote').disabled = !canQuote;
  }

  function setBundleCount(id, requested, includeReserved = false, target = active) {
    const before = quantity(id);
    const plan = shipment.plans[active];
    if (!core.setQuantity(state, id, products.get(id), requested, includeReserved,needsFor(id))) return false;
    const after = quantity(id);
    const leaving = plan.units.filter(unit => unit.lotId === id && unit.number > after)
      .map(unit => id + ':' + unit.number);
    const exiting = leaving.length ? { plan, index: active, keys: leaving } : null;
    const enteringBundles = Array.from({ length: Math.max(0, after - before) }, (_, index) => id + ':' + (before + index + 1));
    const containerCount = state.containers.length;
    const nextShipment = core.planAfterBundleChange(state, products, {
      entering: enteringBundles, removing: after < before,
      preferred: enteringBundles.length ? { lotId: id, first: before + 1, container: target } : null,
    });
    const automaticAdded = Math.max(0, state.containers.length - containerCount);
    const removed = containerCount - state.containers.length;
    if (removed > 0) active = nextShipment.plans.length - 1;
    render({ enteringBundles, showNewBundle: enteringBundles.length > 0, exiting: removed > 0 ? null : exiting, nextShipment: persist(nextShipment), automaticAdded,
      feedback: removed > 0 ? `${plural(removed, 'empty container')} ${say('removed.','kaldırıldı.')}` : '' });
    $('cbLive').textContent = `${lotLabel(products.get(id))} · ${plural(after, 'bundle')} ${say('selected.','seçildi.')}`;
    return true;
  }
  const changeQuantity = (id, delta) => setBundleCount(id, quantity(id) + delta);

  $('cbLots').addEventListener('click', async event => {
    const delta = event.target.closest('[data-cb-quantity]');
    const remove = event.target.closest('[data-remove]');
    const id = event.target.closest('[data-id]')?.dataset.id;
    const slot=Number(event.target.closest('[data-use]')?.dataset.use);
    if(id && slot){
      const item=state.lots.find(entry=>entry.id===id);
      const marked=item.otherUse||[];
      remember(say('bundle use','bandıl kullanımı'));
      const unit=shipment.selected.get(id).find(u=>u.number===slot);
      core.setOtherUse(item,core.isOtherUse(item,slot)?marked.filter(([n])=>n!==slot):[...marked,[slot,unit.source]]);
      render({nextShipment:persist()});
      const row=[...$('cbLots').children].find(row=>row.dataset.id===id);
      row?.querySelector('summary')?.focus({preventScroll:true});
      return;
    }
    if (id && event.target.closest('[data-requirements]')) {
      const item=state.lots.find(entry=>entry.id===id);
      requirementEditor=LucraNeeds.editor(products.get(id),item.needs,needs=>{
        if(!workspace.open || !draftCurrent() || !state.lots.includes(item))return;
        if(JSON.stringify(item.needs??null)===JSON.stringify(needs))return;
        remember(say('requirements change','koşul değişikliği'));
        if(item.otherUse?.length)item.packingSize??=item.needs?.slice(0,2)||[];
        if(needs)item.needs=needs;else delete item.needs;
        if(!item.packingSize){
          item.adjustments=[];
          state.placements=state.placements?.filter(p=>p.lotId!==id);
        }
        render({nextShipment:persist(),feedback:language==='tr'?'Yük güncellendi.':'Requirements updated. Review the new load.'});
      },true);
      return;
    }
    if (id && event.target.closest('[data-manage]')) {
      const details = event.target.closest('[data-id]').querySelector('details');
      details.open = !details.open;
      return;
    }
    if (id && event.target.closest('[data-review-reserved]')) {
      if (await confirmReservedLot(products.get(id))) {
        setBundleCount(id, quantity(id), true);
        $('cbPlacement').focus({ preventScroll: true });
      }
      return;
    }
    const restoreSize = event.target.closest('[data-restore-size]');
    if (id && restoreSize) {
      const item = state.lots.find(lot => lot.id === id);
      remember(say('restore','geri yükleme'));
      item.adjustments = item.adjustments.filter(change => change.slot !== Number(restoreSize.dataset.restoreSize));
      render({ nextShipment: persist() });
      $('cbPlacement').focus({ preventScroll: true });
      return;
    }
    if (id && event.target.closest('[data-highlight]')) {
      highlighted = highlighted === id ? null : id;
      if (highlighted && !shipment.plans[active].units.some(unit => unit.lotId === id)) {
        active = shipment.plans.findIndex(plan => plan.units.some(unit => unit.lotId === id));
      }
      $('cbShareFeedback').replaceChildren();
      renderPlacement(0, '');
      renderLots();
      renderPlan(true);
      [...$('cbLots').children].find(item => item.dataset.id === id)?.querySelector('[data-highlight]')?.focus({ preventScroll: true });
      return;
    }
    if (!id || (!delta && !remove) || delta?.getAttribute('aria-disabled') === 'true') return;
    if(remove || +delta?.dataset.cbQuantity<0)remember(say('removal','silme'));
    if (remove) {
      state.lots = state.lots.filter(item => item.id !== id);
      const nextShipment = persist(core.planAfterBundleChange(state, products, { removing: true }));
      const removed = shipment.plans.length - nextShipment.plans.length;
      if (removed > 0) active = nextShipment.plans.length - 1;
      render({ nextShipment, feedback: removed ? `${plural(removed, 'empty container')} ${say('removed.','kaldırıldı.')}` : '' });
    } else if (+delta.dataset.cbQuantity>0 ? !await increase(id) : !changeQuantity(id,-1))return;
    const row = [...$('cbLots').children].find(item => item.dataset.id === id);
    (row?.querySelector(`[data-cb-quantity="${delta?.dataset.cbQuantity}"]`) ??
      $('cbBrowseInventory')).focus({ preventScroll: true });
  });
  $('cbTabs').addEventListener('click', event => {
    const tab = event.target.closest('[data-select]');
    if (!tab) return;
    active = Number(tab.dataset.select);
    highlighted = null;
    render({nextShipment:shipment});
    $('cbRail').scrollLeft = 0;
    $('cbTabs').querySelector('[aria-pressed="true"]').focus();
  });
  function addContainer(template = active) {
    if (state.containers.length >= 100) return;
    remember(say('container','konteyner'));
    active = state.containers.push(core.nextContainerConfig(state, template)) - 1;
    render({ nextShipment: persist() });
    $('cbTabs').querySelector('[aria-pressed="true"]').focus();
  }
  $('cbAddContainer').addEventListener('click', () => addContainer());
  optimize.addEventListener('click', () => {
    if (!settingsValid()) return;
    const previous=structuredClone(state);
    const result = core.optimizeShipment(state, products, shipment);
    const removed = shipment.plans.length - result.shipment.plans.length;
    const count = result.shipment.used.reduce((sum, plan) => sum + plan.units.length, 0);
    const feedback = result.changed ? `${say('Load optimized.','Yük optimize edildi.')} ${plural(count, 'bundle')} ${say('placed','yerleştirildi')}${removed ? `. ${plural(removed, 'empty container')} ${say('removed','kaldırıldı')}` : ''}.` :
      say('The current arrangement is the best fit found.','Bulunan en uygun yerleşim zaten kullanılıyor.');
    if (result.changed) {
      remember(say('optimization','optimizasyon'));
      undoPlan.state=previous;
      active = 0;
      render({ nextShipment: persist(result.shipment) });
      optimize.focus({preventScroll:true});
    }
    $('cbOptimizeResult').textContent = feedback+' '+(result.shipment.unplaced.length?
      result.shipment.unplaced.some(r=>r.count==null)?say('Some quantities need review.','Bazı adetler teyit edilmeli.'):
        result.shipment.unplaced.reduce((n,r)=>n+r.count,0)+say(' pending.',' beklemede.'):say('Nothing pending.','Bekleyen yok.'))+
      (result.changed?say(' Use Undo to restore the previous layout.',' Önceki plana dönmek için Geri al seçin.'):'');
  });
  $('cbBuilder').addEventListener('click', event => {
    const action = event.target.closest('[data-cb-fit]')?.dataset.cbFit;
    if (action === 'move') {
      const move = core.findBundleMove(shipment.plans);
      if (!move) return;
      remember(say('move','taşıma'));
      const config = shipment.plans[move.to].config;
      const nextShipment = persist(core.moveBundles(state, products, shipment, move));
      const removed = shipment.plans.length - nextShipment.plans.length;
      active = nextShipment.plans.findIndex(plan => plan.config === config);
      const feedback = `${plural(move.units.length, 'bundle')} ${say('moved','taşındı')}${removed ? `. ${plural(removed, 'empty container')} ${say('removed','kaldırıldı')}` : ''}.`;
      render({ nextShipment, feedback, enteringBundles: move.units.map(unit => unit.lotId + ':' + unit.number) });
      $('cbPlacement').focus({ preventScroll: true });
    } else if (action === 'add-container') {
      addContainer(state.containers.length - 1);
    } else if (action === 'resize') {
      const waiting = shipment.waiting[0];
      const trial=structuredClone(state);
      if (!core.applyFitAlternative(trial, waiting)) return;
      remember(say('partial bundle','kısmi bandıl'));
      state=trial;
      const { slot, container } = waiting.alternative;
      const id = waiting.unit.lotId;
      active = container;
      render({ enteringBundles: [id + ':' + slot], showNewBundle: true, nextShipment: persist() });
      $('cbPlacement').focus({ preventScroll: true });
    }
  });
  function editConfig(field, value, updateControls) {
    if (state.containers[active][field] === value) return;
    remember(say('equipment change','ayar değişikliği'));
    state.containers[active][field] = value;
    render({ updateControls, nextShipment: persist() });
  }
  $('cbSettings').addEventListener('input', event => {
    const control = event.target;
    if (control.tagName !== 'INPUT') return;
    const limit=control.id==='cbLimit';
    const value=limit?decimalInput(control,1,100000):decimalInput(control,0,10000);
    const invalid = $('cbSettings').querySelector('input:invalid');
    $('cbFieldError').hidden = !invalid;
    $('cbFieldError').textContent = !invalid ? '' : invalid.id === 'cbLimit'
      ? say('Enter a payload from 1 to 100,000 kg or clear the field to use the default.','1 ile 100.000 kg arasında bir yük sınırı girin veya varsayılan değer için alanı boş bırakın.')
      : say('Enter a securing weight from 0 to 10,000 kg or clear the field.','0 ile 10.000 kg arasında bir sabitleme ağırlığı girin veya alanı boş bırakın.');
    if (!control.validity.valid) return;
    editConfig(limit?'limit':'securing',value,false);
  });
  $('cbSettings').addEventListener('change', event => {
    if (event.target.id !== 'cbType') return;
    editConfig('type', event.target.value, true);
    $('cbType').focus();
  });
  $('cbSettings').addEventListener('click', event => {
    if (event.target.id !== 'cbRemoveContainer' || shipment.plans[active].units.length) return;
    const removed = active;
    remember(say('removal','silme'));
    state.containers.splice(removed, 1);
    state.placements = state.placements.filter(entry => entry.container !== removed)
      .map(entry => ({ ...entry, container: entry.container > removed ? entry.container - 1 : entry.container }));
    active = Math.max(0, active - 1);
    render({ nextShipment: persist(), feedback: say('Empty container removed.','Boş konteyner kaldırıldı.') });
    ($('cbTabs').hidden ? $('cbAddContainer') : $('cbTabs').querySelector('[aria-pressed="true"]')).focus();
  });


  function settingsValid() {
    const invalid = $('cbSettings').querySelector('input:invalid');
    if (invalid){workspace.querySelector('.cb-options').open=true;invalid.reportValidity()}
    return !invalid;
  }
  const shareUrl = () => window.LucraPlanQuote.link(state,false,products);
  $('cbShare').addEventListener('click', async () => {
    if (!settingsValid()) return;
    if (stockNotice && !window.confirm(stockNotice+' '+say('Share these current estimates?','Güncel tahminler paylaşılsın mı?')))return;
    const url = shareUrl();
    const feedback = $('cbShareFeedback');
    try {
      await navigator.clipboard.writeText(url);
      if (workspace.open && shareUrl() === url) feedback.textContent = say('Plan link copied.','Plan bağlantısı kopyalandı.');
    } catch {
      if (workspace.open && shareUrl() === url) feedback.replaceChildren(say('Share this link ','Bağlantıyı paylaşın · '), Object.assign(document.createElement('a'), {
        href: url, textContent: say('Open shared plan','Paylaşılan planı aç'),
      }));
    }
  });


  function openQuote() {
    if (!$('cbReviewQuote').disabled && settingsValid()) window.LucraPlanQuote.open({state, shipment, products, sharedPlan, stockNotice, draftCurrent});
  }
  $('cbReviewQuote').addEventListener('click', openQuote);
  $('cbBack').addEventListener('click', () => workspace.close());
  workspace.addEventListener('close', () => {
    if(workspace.open)return;
    // Locking the document while the modal is open can shift a sticky header.
    if(inventoryPosition)window.scrollTo(inventoryPosition);
    inventoryPosition=null;
    if (/^#(?:plan=|container(?:-quote)?$)/.test(location.hash)) {
      const url = new URL(location.href);
      url.hash = '';
      url.searchParams.delete('view');
      history.replaceState(history.state, '', url);
    }
    window.LucraContainerCart.reload();
  });
  window.LucraContainerBuilder = { open };
})();
