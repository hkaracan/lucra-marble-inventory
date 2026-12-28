(() => {
  const core = window.LucraContainerCore;
  const summary = window.LucraContainerSummary;
  const { say, issueLabel, escape, icon, capacityIcon, automaticContainerTitle, confirmReservedLot, fitReason, lotLabel, plural, quantityMarkup, floorDiagram } = window.LucraContainerDisplay;
  const chip = document.querySelector('#cbCartButton');
  if (!chip) return;
  const notice = document.createElement('aside');
  notice.className = 'cb-cart-notice';
  notice.setAttribute('popover', 'manual');
  notice.hidden = true;
  const live = document.createElement('p');
  live.className = 'cb-sr-only';
  live.role = 'status';
  document.body.append(notice, live);
  let records;
  let filterSnapshot;
  let placementChecks=[],fitsNew;
  let products = new Map();
  let state = load();
  let shipment;
  let suggestedMove;
  let noticeTimer;
  let undo;
  let noticeAnchor;

  function load(fallback) {
    try { return core.restoreDraft(localStorage.getItem(core.draftKey)); }
    catch { return fallback ?? core.restoreDraft(); }
  }
  function persist(nextShipment = core.planShipment(state, products)) {
    core.rememberPlacements(state, nextShipment.plans);
    try { (window.LucraProjects||localStorage).setItem(core.draftKey, JSON.stringify(state)); } catch {}
    return nextShipment;
  }
  const qty = id => {
    const lot = products.get(id);
    return lot ? core.quantity(state, id, lot) : 0;
  };
  const packingHelp = () => say('This lot needs a bundle estimate before it can be added to a container plan.',
    'Bu lotu plana eklemek için önce tahmini bandıl sayısı gerekli.');

  function unitsFor(id,lot){
    const item=state.lots.find(entry=>entry.id===id);
    return core.sources(lot,item ? item.needs : LucraNeeds.current(id),item?.packingSize);
  }
  function lotControl(id, lot, detail) {
    const units=unitsFor(id,lot);
    const hasBundles = units.length > 0;
    if (hasBundles && !core.needsReservedConfirmation(state, id, lot)) {
      return quantityMarkup(qty(id), units.length, lotLabel(lot), lot.reserved, !units[0].length, detail);
    }
    const title = hasBundles ? say('Reserved lot','Rezerve lot') : say('Packing details needed','Paketleme bilgileri gerekli');
    const label = hasBundles ? say('Review availability before adding to a container','Konteynere eklemeden önce stok durumunu kontrol edin') : packingHelp();
    const action = hasBundles ? say('Add to container','Konteynere ekle') : say('Packing details','Paketleme bilgileri');
    return `<button type="button" class="cb-quick-add cb-lot-status${lot.reserved ? ' cb-lot-reserved' : ''}" data-cb-status
      aria-label="${escape(`${detail ? `${action}. ` : ''}${lotLabel(lot)}. ${title}. ${label}`)}" title="${escape(title)}">
      ${icon}${detail ? `<span>${action}</span>` : ''}<span aria-hidden="true">${hasBundles ? '!' : '?'}</span></button>`;
  }

  function photoStatus(id) {
    const lot = products.get(id);
    const count = qty(id);
    const units=unitsFor(id,lot);
    const missing = !units[0]?.kg || !units[0].length;
    const confirm = count && core.needsReservedConfirmation(state, id, lot);

    const action = missing ? say('Check packing details','Paketleme bilgilerini kontrol edin')
      : confirm ? say(`Include ${plural(count, 'bundle')} in estimate`,count+' bandılı tahmine dahil et')
      : count === units.length ? say('All bundles selected','Tüm bandıllar seçildi')
      : count ? say(`Add another bundle · ${plural(count, 'bundle')} in plan`,'Bir bandıl daha ekle · Planda '+count+' bandıl')
      : say('Add one bundle to container','Konteynere bir bandıl ekle');
    const item=state.lots.find(i=>i.id===id);
    const needs=item?item.needs:LucraNeeds.current(id);
    const pool=shipment?.available.get(id)??units.slice(count);
    // Use the planner's ranking and space checks. The first remaining
    // packing group is not necessarily the one that fits the current load.
    const next=pool.length && !missing && !confirm?
      core.candidate(lot,needs,pool,placementChecks,0,fitsNew).unit??pool[0]:pool[0];
    const facts=next && core.decision(lot,needs,next);
    const prompt = lot.reserved ? say(`Reserved · ${action} · Availability unconfirmed`,`Rezerve · ${action} · Stok teyidi gerekli`) :
      facts?.rank ? say('Review bundle','Bandılı inceleyin')+' · '+LucraReview.reason(facts):action;
    const preview=next && !missing && !confirm && count<units.length;
    const title=preview?prompt+' · '+LucraReview.basis([next],true):prompt;
    const estimate=preview?'≈'+next.slabs+say(' slabs',' plaka'):'';
    return {title, estimate, label: title + ' · ' + lotLabel(lot), pin: count || (missing ? '?' : '+')};
  }

  function photo(id) {
    const lot = products.get(id);
    if (!lot || core.enquiryOnly(lot)) return '';
    const { title, label, pin, estimate } = photoStatus(id);
    return `<button type="button" class="photo-add"${qty(id)?' data-planned':''}${lot.reserved ? ' data-reserved' : ''} data-photo-lot="${escape(id)}" data-estimate="${escape(estimate)}" title="${escape(title)}" aria-label="${escape(label)}">${icon}<span class="pin" aria-hidden="true">${pin}</span></button>`;
  }

  function markup(id, { detail = false } = {}) {
    const lot = products.get(id);
    if (!lot || core.enquiryOnly(lot)) return '';
    return `<div class="cb-card-control" data-cb-id="${escape(id)}"${detail ? ' data-cb-detail' : ''}>${lotControl(id, lot, detail)}</div>`;
  }

  function syncControls(changedId) {
    for (const button of document.querySelectorAll('[data-photo-lot]')) {
      const id = button.dataset.photoLot;
      const lot = products.get(id);
      if (!lot || core.enquiryOnly(lot)) { button.remove(); continue; }
      const { title, label, pin, estimate } = photoStatus(id);
      button.dataset.estimate=estimate;
      button.toggleAttribute('data-reserved', Boolean(lot.reserved));
      button.toggleAttribute('data-planned',qty(id)>0);
      button.title = title;
      button.setAttribute('aria-label', label);
      button.querySelector('.pin').textContent = pin;
    }
    for (const control of document.querySelectorAll('[data-cb-id]')) {
      const id = control.dataset.cbId;
      if (changedId && id !== changedId) continue;
      const lot = products.get(id);
      control.innerHTML = lot && !core.enquiryOnly(lot) ? lotControl(id, lot, control.hasAttribute('data-cb-detail')) : '';
    }
  }

  function refreshPlan(changedId, nextShipment = core.planSavedShipment(state, products)) {
    shipment = nextShipment;
    placementChecks=shipment.plans.map(core.suggestionCheck);
    const empty=core.planShipment({containers:[core.nextContainerConfig(state)],lots:[]},products).plans[0];
    fitsNew=shipment.plans.length<100 && core.suggestionCheck(empty);
    window.LucraContainerDisplay.prepareShipment(shipment,state);
    suggestedMove = core.findBundleMove(shipment.plans);
    const { fill, bundleSpaces } = core.spaceUsage(shipment.plans);
    const needsReview = core.loadFacts(state,shipment,products).review;
    const count = shipment.plans.length;
    const hasSelection = state.lots.length > 0 || state.enquiries?.length;
    const selectedBundles = state.lots.reduce((total, item) => total + qty(item.id), 0);
    renderNavigation({fill, bundleSpaces, needsReview, count, hasSelection, selectedBundles, canMove: Boolean(suggestedMove)});
    // The space left for other lots can also change which bundle comes next.
    syncControls(changedId);
  }

  const responsive = chip.hasAttribute('data-cb-navigation');
  const compactNav = responsive && window.matchMedia('(max-width:959px)');
  let navigationSummary = '';
  function updateNavigationLabel() {
    // Keep the accessible name in sync with the visible label on both navigation bars.
    const compact = responsive && compactNav.matches && navigationSummary;
    chip.setAttribute('aria-label',compact ? say('Container ','Konteyner ')+navigationSummary.replace(/^Selected lots need review/,'Review selected lots') :
      navigationSummary ? say('Container Builder ','Konteyner planı ')+navigationSummary : say('Container Builder','Konteyner planı'));
  }
  if (responsive) compactNav.addEventListener('change',updateNavigationLabel);
  function renderNavigation({fill=0, bundleSpaces=0, needsReview=false, count=0, hasSelection=false, selectedBundles=0, canMove=false}={}) {
    const symbol = hasSelection ? capacityIcon(fill, 0, needsReview, canMove) : icon;
    chip.innerHTML = responsive ? `<span class="catalogue-container-icon" aria-hidden="true">${symbol}</span>
      <span class="catalogue-container-label" aria-hidden="true">${say('Container','Konteyner')} <span>${say('Builder','planı')}</span></span>` : symbol;
    if (responsive && hasSelection) {
      const badge = selectedBundles
        ? `<span class="catalogue-container-number">${selectedBundles}</span><span class="catalogue-container-unit"> ${say(selectedBundles===1?'bundle':'bundles','bandıl')}</span>`
        : `<span class="catalogue-container-review">${say('Review','İncele')}</span>`;
      chip.insertAdjacentHTML('beforeend', ` <span class="catalogue-container-total" aria-hidden="true">${badge}</span>`);
    }
    if (!responsive && hasSelection) {
      chip.insertAdjacentHTML('beforeend', `<span class="cb-cart-count" aria-hidden="true">${selectedBundles||'!'}</span>`);
    }
    const used=Math.round(fill*100);
    const usage=say(used+(bundleSpaces?'% of 20 ft bundle spaces used':'% floor used'),
      (bundleSpaces?'20 ft konteynerde bandıl doluluğu %':'Taban doluluğu %')+used);
    const summary = [
      hasSelection ? selectedBundles ? say(`${plural(selectedBundles, 'bundle')} selected`,`${selectedBundles} bandıl seçildi`) : say('Selected lots need review','Seçilen lotları kontrol edin') : '',
      count ? `${plural(count, 'planned container')}, ${usage}` : '',
      needsReview && selectedBundles ? say('Selections need review','Seçimleri kontrol edin') : '',
      canMove ? say('Bundles can move to an earlier container','Bandıllar önceki bir konteynere taşınabilir') : '',
    ].filter(Boolean).join(' · ');
    navigationSummary = hasSelection ? summary : '';
    updateNavigationLabel();
    chip.title = hasSelection ? summary : say('Open Container Builder','Konteyner planını aç');
    chip.disabled = !records;
  }
  renderNavigation();

  function setInventory(next) {
    const previousFilters=filterSnapshot;
    filterSnapshot=JSON.stringify(LucraNeeds.applied());
    if (records === next) {
      // A filter change may reuse the existing catalogue cards.
      if(previousFilters!==filterSnapshot)syncControls();
      return;
    }
    records = next;
    products = core.indexLots(records);
    refreshPlan();
    openLinkedPlan();
  }

  function hideNotice() {
    clearTimeout(noticeTimer);
    if (notice.hidePopover && notice.matches(':popover-open')) notice.hidePopover();
    notice.hidden = true;
    undo = null;
    noticeAnchor = null;
  }

  function positionNotice() {
    if (notice.hidden) return;
    const viewportHeight = document.documentElement.clientHeight;
    const modal = notice.closest('dialog');
    const header = modal ? modal.querySelector('.preview-product-toolbar, .comparison-header') : document.querySelector('.site-header');
    const nav = modal ? modal.querySelector('.preview-product-save') : document.querySelector('.preview-nav');
    const visual = window.visualViewport;
    const visibleTop = visual?.scale === 1 ? visual.offsetTop : 0;
    const visibleBottom = visual?.scale === 1 ? visual.offsetTop + visual.height : viewportHeight;
    const top = Math.max(visibleTop + 12, (header?.getBoundingClientRect().bottom ?? 0) + 8);
    const bottom = Math.min(visibleBottom - 12, nav?.getClientRects().length ? nav.getBoundingClientRect().top - 8 : viewportHeight);
    const anchor = noticeAnchor?.isConnected ? noticeAnchor.getBoundingClientRect() : null;
    const above = (anchor ? Math.min(bottom, anchor.top - 8) : bottom) - top;
    const below = bottom - (anchor ? Math.max(top, anchor.bottom + 8) : top);
    const atTop = above >= 185 || above >= below;
    const room = Math.max(0, atTop ? above : below);
    notice.style.top = atTop ? `${top}px` : 'auto';
    notice.style.bottom = atTop ? 'auto' : `${viewportHeight - bottom}px`;
    notice.style.setProperty('--cb-notice-room', `${room}px`);
    notice.classList.toggle('cb-notice-compact', room < 150);
  }

  function revealNotice(control, duration) {
    (control?.closest('dialog[open]') ?? document.body).append(notice);
    noticeAnchor = control;
    notice.hidden = false;
    positionNotice();
    notice.showPopover?.();
    noticeTimer = setTimeout(hideNotice, duration);
  }

  function showPackingStatus(control, lot) {
    hideNotice();
    live.textContent = `${lotLabel(lot)}. ${say('Packing details needed.','Paketleme bilgileri gerekli.')} ${packingHelp()}`;
    notice.innerHTML = `<div class="cb-cart-notice-head"><div><strong>${say('Packing details needed','Paketleme bilgileri gerekli')}</strong>
      <p>${escape(lotLabel(lot))}</p></div></div><p class="cb-notice-explanation">${packingHelp()}</p>`;
    revealNotice(control, 6500);
  }

  function showNotice(id, before, after, previous, undoDraft, control) {
    hideNotice();
    undo = { id, before, after, ...undoDraft };
    const removing = after < before;
    const diagramPlans = removing ? previous.plans : shipment.plans;
    const unitNumber = removing ? before : after;
    const bundleKey = id + ':' + unitNumber;
    const number = diagramPlans.findIndex(plan => plan.units.some(unit => unit.lotId === id && unit.number === unitNumber));
    const placement = diagramPlans[number];
    const containersAdded = shipment.plans.length - previous.plans.length;
    const diagramPlan = containersAdded < 0 ? shipment.plans.at(-1) : placement;
    const waiting = !removing && !placement && shipment.waiting.find(item => item.unit.lotId === id && item.unit.number === unitNumber);
    const title = removing ? say('1 bundle removed','1 bandıl çıkarıldı') : placement ? say(`1 bundle added to Container ${number + 1}`,`${number + 1}. konteynere 1 bandıl eklendi`)
      : waiting ? say('1 bundle selected · waiting for space','1 bandıl seçildi · yer bekliyor') : say('1 bundle selected for review','1 bandıl seçildi · kontrol gerekli');
    const changedShipment = removing ? previous : shipment;
    const selection = placement?.units.find(unit => unit.lotId === id && unit.number === unitNumber) ??
      changedShipment.selected.get(id)?.find(unit => unit.number === unitNumber);
    const selectedStock = selection ? [
      plural(selection.slabs,'slab'),
      Number.isFinite(selection.sqm) ? `${LucraUnits.areaValue(selection.sqm).toLocaleString(say('en-GB','tr-TR'),{ maximumFractionDigits:1 })} ${LucraUnits.area}` : say('Area unavailable','Alan bilinmiyor'),
      Number.isFinite(selection.kg) ? `${say('Est.','Tahmini')} ${Math.round(selection.kg).toLocaleString(say('en-GB','tr-TR'))} kg` : say('Weight unavailable','Ağırlık bilinmiyor'),
    ].join(' · ') : '';
    const issue = shipment.unplaced.find(item => item.lotId === id);
    const newZipper = placement?.layout.zipper && !previous.plans[number]?.layout.zipper;
    const lot = products.get(id);
    const explanation = [
      !removing && selection && LucraReview.basis([selection]),
      containersAdded > 0 ? `${automaticContainerTitle(previous.plans.length + 1, containersAdded)}.` : '',
      containersAdded < 0 ? say(`${plural(-containersAdded, 'empty container')} removed.`,`${-containersAdded} boş konteyner kaldırıldı.`) :
        removing && suggestedMove ? say('Open the container plan to review the suggested bundle move.','Önerilen taşımayı incelemek için konteyner planını açın.') : '',
      waiting ? `${fitReason(waiting.issues[0])}${waiting.alternative ? say(` ${plural(waiting.alternative.slabs, 'slab')} can fit.`,` ${waiting.alternative.slabs} plaka sığar.`) : ''}` :
        !removing && newZipper ? say('Bundles staggered in a zipper layout.','Bandıllar şaşırtmalı yerleştirildi.') : !removing && !placement ?
          (issue?.reason === 'Slab length unavailable' ? say('Slab dimensions are needed to place this bundle.','Bandılın yerleşimi için plaka ölçüleri gerekli.') : issue?.reason && issueLabel(issue.reason)) : '',
      waiting && !waiting.canAddContainer && waiting.nextIssues.length ?
        say(`New ${waiting.nextType} ft container · ${fitReason(waiting.nextIssues[0])}`,`Yeni ${waiting.nextType} ft konteyner · ${fitReason(waiting.nextIssues[0])}`) : '',
      !removing && selection ? core.isOtherUse(state.lots.find(item=>item.id===id),unitNumber)
        ? LucraReview.say('For another use','Başka bir kullanım için')
        : LucraNeeds.report(lot,state.lots.find(item=>item.id===id)?.needs,[selection]) : '',
      !removing && lot.reserved ? say('Reserved · availability unconfirmed.','Rezerve · stok teyit edilmedi.') : '',
    ].filter(Boolean).join(' ');
    const destination=[lotLabel(lot),window.LucraProjects?.destination].filter(Boolean).join(' · ');
    live.textContent = [title,destination,selectedStock,explanation].filter(Boolean).join('. ');
    notice.innerHTML = `<div class="cb-cart-notice-head"><div><strong>${title}</strong><p>${escape(destination)}</p></div>
      <div class="cb-notice-actions">
      ${after || state.lots.length ? `<button type="button" data-cb-review>${say('View plan','Planı gör')}</button>` : ''}
      <button type="button" data-cb-undo>${say('Undo','Geri al')}</button></div></div>
      ${selectedStock ? `<p class="cb-notice-stock">${escape(selectedStock)}</p>` : ''}
      ${explanation ? `<p class="cb-notice-explanation">${escape(explanation)}</p>` : ''}
      ${diagramPlan ? floorDiagram(diagramPlan.spec, diagramPlan.layout, products, removing ? [] : [bundleKey], 'Notice',
        removing && containersAdded === 0 ? [bundleKey] : []) : ''}`;
    revealNotice(control, explanation ? 6500 : 4200);
  }
  async function change(id, requested, { control, delta, includeReserved = false, restoredAdjustments, restoredNeeds, restoredUse } = {}) {
    // Merge with the latest draft when another tab has been used since this page last rendered.
    state = load(state);
    const lot = products.get(id);
    if (!lot) return;
    const before = qty(id);
    const confirmingExisting = includeReserved && before > 0 && core.needsReservedConfirmation(state, id, lot);
    const next = confirmingExisting ? before : delta == null ? requested : before + delta;
    const previous = core.planSavedShipment(state, products);
    core.rememberPlacements(state, previous.plans);
    const previousSelection = { ...state.lots.find(item => item.id === id) };
    const previousDraft = control ? JSON.stringify(state) : '';
    const request=restoredNeeds===undefined ? LucraNeeds.current(id) : restoredNeeds;
    let proposal;
    if(control && next>before){
      const liveState=state, liveProducts=products, baseline=JSON.stringify(load(state));
      proposal=LucraReview.propose(state,products,id,request,0,includeReserved);
      if(!proposal)return;
      const response=LucraReview.review(proposal,!before);
      const result=typeof response==='string'?response:await response;
      if(liveState!==state || liveProducts!==products || baseline!==JSON.stringify(load(state))){
        reload();
        live.textContent=LucraReview.say('Plan changed. Review again.','Plan değişti. Tekrar inceleyin.');
        return;
      }
      if(result==='edit')return LucraNeeds.editor(lot,proposal.needs,value=>
        change(id,requested,{control,delta,includeReserved,restoredNeeds:value}));
      if(result==='find')return openBuilder([],{alternatives:proposal.needs});
      if(result==='enquire'){
        core.addEnquiry(state,id,proposal.unit.slabs,proposal.needs);
        refreshPlan(id,persist());
        return openBuilder();
      }
      if(result!=='accept')return;
      state=proposal.state;
    }else if (!core.setQuantity(state,id,lot,next,includeReserved,request))return;
    if(restoredUse?.length){
      const item=state.lots.find(lot=>lot.id===id);
      core.setOtherUse(item,[...(item.otherUse||[]),...restoredUse.filter(([n])=>n>before)]);
    }
    if (restoredAdjustments?.length) {
      const item = state.lots.find(lot => lot.id === id);
      item.adjustments = [...(item.adjustments ?? []), ...restoredAdjustments.filter(entry => entry.slot > before)];
    }
    const after = qty(id);
    const entering = Array.from({ length: Math.max(0, after - before) }, (_, i) => id + ':' + (before + i + 1));
    const nextShipment = proposal?.shipment ?? core.planAfterBundleChange(state, products, { entering, removing: after < before });
    refreshPlan(id, persist(nextShipment));
    const needs=state.lots.find(item=>item.id===id)?.needs;
    if (control?.matches('[data-photo-lot]') && !needs) {
      const applied = JSON.stringify(core.restoreDraft(JSON.stringify(state)));
      const restore = () => {
        if (JSON.stringify(load(state)) !== applied) return false;
        state = core.restoreDraft(previousDraft);
        refreshPlan(id, persist());
        return true;
      };
      summary.changed({id, before, after, previous, restore, control});
      return;
    }
    if (control) {
      const selector = after ? '[data-cb-quantity="' + (delta > 0 && after < unitsFor(id,lot).length ? '1' : '-1') + '"]' : '[data-cb-quantity="1"], [data-cb-status]';
      control.querySelector(selector)?.focus({ preventScroll: true });
      if (before !== after) showNotice(id, before, after, previous, {
        previousSelection, previousDraft, appliedDraft: JSON.stringify(core.restoreDraft(JSON.stringify(state))),
      }, control);
      else if (confirmingExisting) live.textContent = say(`${lotLabel(lot)} included. Availability unconfirmed.`,`${lotLabel(lot)} eklendi. Stok teyit edilmedi.`);
    }
  }

  document.addEventListener('click', async event => {
    const add = event.target.closest('[data-photo-lot]');
    if (add) {
      const id = add.dataset.photoLot;
      const lot = products.get(id);
      if (!lot || core.enquiryOnly(lot)) return;
      hideNotice();
      reload();
      const units=unitsFor(id,lot);
      const missingPacking = !units[0]?.kg || !units[0].length;

      const packingMessage = lot.reserved
        ? say('Reserved · Not added. Ask Sales about packing.','Rezerve · Eklenmedi. Paketlemeyi satış ekibine sorun.')
        : say('Packing details needed','Paketleme bilgileri gerekli');
      const message = missingPacking ? packingMessage
        : qty(id) >= units.length && !core.needsReservedConfirmation(state, id, lot) ? say('All bundles selected','Tüm bandıllar seçildi') : '';
      if (message) return summary.issue(add, message);
      if(core.needsReservedConfirmation(state,id,lot) && !await confirmReservedLot(lot))return;
      change(id, null, { control: add, delta: 1, includeReserved: Boolean(lot.reserved) });
      return;
    }
    const button = event.target.closest('[data-cb-quantity], [data-cb-status]');
    const control = button?.closest('[data-cb-id]');
    if (!control || button.getAttribute('aria-disabled') === 'true') return;
    const id = control.dataset.cbId;
    if (button.hasAttribute('data-cb-status')) {
      const lot = products.get(id);
      if (!lot) return;
      if (!unitsFor(id,lot).length) showPackingStatus(control, lot);
      else {
        hideNotice();
        if (await confirmReservedLot(lot)) change(id, null, { control, delta: 1, includeReserved: true });
      }
      return;
    }
    change(id, null, { control, delta: Number(button.dataset.cbQuantity) });
  });
  notice.addEventListener('click', event => {
    if (!event.target.closest('[data-cb-undo]')) {
      if (notice.querySelector('[data-cb-review]')) openBuilder();
      return;
    }
    if (!undo) return;
    const { id, before, after, previousSelection, previousDraft, appliedDraft } = undo;
    const latest = load(state);
    if (JSON.stringify(latest) === appliedDraft) {
      state = core.restoreDraft(previousDraft);
      refreshPlan(id, persist());
      live.textContent = say('Bundle quantity and container plan restored.','Bandıl adedi ve konteyner planı geri yüklendi.');
    } else if (products.has(id) && core.quantity(latest, id, products.get(id)) === after) {
      change(id, before, {
        includeReserved: previousSelection.includeReserved,
        restoredAdjustments: before > after ? previousSelection.adjustments : null,
        restoredUse: before > after ? previousSelection.otherUse : null,
        restoredNeeds: previousSelection.needs || null,
      });
      live.textContent = say('Bundle quantity restored.','Bandıl adedi geri yüklendi.');
    }
    hideNotice();
    const control = [...document.querySelectorAll('[data-cb-id]')].find(item => item.dataset.cbId === id && item.getClientRects().length && (!document.querySelector('dialog:modal') || item.closest('dialog:modal')));
    (control?.querySelector('button') ?? chip).focus({ preventScroll: true });
  });
  function openBuilder(ids = [], options = {}) {
    hideNotice();
    window.LucraContainerBuilder?.open(records, ids, options);
  }

  let openedRoute = '';
  function openLinkedPlan() {
    const { hash, search, href } = location;
    if (!records || !window.LucraContainerBuilder ||
        !/^#(?:plan=|container(?:-quote)?$)/.test(hash) || openedRoute === href) return;
    openedRoute = href;
    const url = new URL(href);
    if (search.includes('add=')) {
      url.searchParams.delete('add');
      history.replaceState(history.state, '', url);
      openedRoute = url.href;
    }
    openBuilder(new URLSearchParams(search).getAll('add'), { hash, quote: hash === '#container-quote' });
  }

  chip.addEventListener('click', () => {
    summary.open();
  });
  window.addEventListener('hashchange', openLinkedPlan);
  document.addEventListener('DOMContentLoaded', openLinkedPlan);

  function reload() {
    const next = load(state);
    openedRoute = '';
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    if (records) refreshPlan();
  }
  window.addEventListener('storage', event => { if (event.key === core.draftKey) reload(); });
  window.addEventListener('pageshow', event => { if (event.persisted) reload(); });
  window.addEventListener('scroll', positionNotice, { capture: true, passive: true });
  window.addEventListener('resize', positionNotice);
  window.visualViewport?.addEventListener('resize', positionNotice);
  window.visualViewport?.addEventListener('scroll', positionNotice);

  function openListSelection(ids) {
    hideNotice();
    window.LucraContainerList?.open(() => records,ids);
  }

  window.LucraContainerCart = { setInventory, markup, photo, openBuilder, openListSelection, reload,
    snapshot: () => ({ products, state, shipment }),
  };
})();
