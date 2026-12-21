(() => {
  const core = window.LucraContainerCore;
  const { escape, automaticContainerTitle, bundleMoveDecision, confirmReservedLot, bundleEstimates, fitDecision, longSlabNote, lotLabel, plural, quantityMarkup, floorDiagram } = window.LucraContainerDisplay;
  const $ = id => document.getElementById(id);
  const format = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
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
      <button id="cbBack" autofocus>${back} Inventory</button>
      <button id="cbShare">${symbol('M9 5l3-3 3 3M12 2v13M6 9H4v12h16V9h-2')}<span>Copy plan link</span></button>
    </div></header>
    <main class="cb-main">
      <span id="cbShareFeedback" role="status"></span>
      <div class="cb-titlerow"><h1 id="cbWorkspaceTitle">Container plan</h1>
        <button class="cb-action" id="cbAddContainer">${plus} Add container</button></div>
      <p class="cb-message" id="cbStatus" role="status" hidden></p>
      <p class="cb-sr-only" id="cbLive" role="status"></p>
      <div id="cbTabs" role="group" aria-label="Choose a container"></div>
      <div id="cbPlacement" tabindex="-1"></div>
      <div id="cbBuilder">
        <section id="cbPlanPanel" aria-label="Container layout">
          <div id="cbPlan" tabindex="-1"></div>
        </section>
        <section class="cb-selection" aria-labelledby="cbLotsTitle">
          <div class="cb-row"><h2 id="cbLotsTitle">Selected lots</h2><button id="cbBrowseInventory" class="cb-link">${plus} Add lots</button></div>
          <div id="cbLots"></div>
          <div id="cbMove"></div>
        </section>
        <section class="cb-options" aria-labelledby="cbSettingsTitle">
          <h2 id="cbSettingsTitle">Equipment &amp; payload</h2>
          <div id="cbSettings"></div>
        </section>
      </div>
      <section id="cbSuggestions" aria-labelledby="cbSuggestionsTitle">
        <div class="cb-row">
          <h2 id="cbSuggestionsTitle" tabindex="-1">Complete your container</h2>
          <div class="cb-arrows"><button data-scroll="-1" aria-label="Previous materials">${back}</button><button data-scroll="1" aria-label="Next materials">${next}</button></div>
        </div>
        <div class="cb-tools">
          <p id="cbFitCaption" role="status"></p>
          <div class="cb-filter">
            <label>${symbol('M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM16 16l5 5')}
              <input id="cbLotSearch" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Material or block" aria-label="Search material or block"></label>
            <button id="cbSaved" aria-pressed="false">${symbol('M12 21L3.7 12.6C-1.4 6.5 6 0 12 6.2 18 0 25.4 6.5 20.3 12.6Z')} My List</button>
          </div>
        </div>
        <div id="cbRail" role="list" aria-label="Inventory bundles" tabindex="0"></div>
      </section>
      <footer class="cb-bottom">
        <p id="cbPackingDetails"></p>
        <div class="cb-request">
          <div id="cbShipmentTotal"></div>
          <button class="cb-action cb-dark" id="cbReviewQuote">${chat} Request quote</button>
        </div>
      </footer>
    </main>`;
  document.body.append(workspace);
  window.LucraContainerDisplay.bindDiagram($('cbPlan'));
  const detail = document.createElement('dialog');
  detail.id = 'cbPhoto';
  detail.className = 'container-builder';
  detail.setAttribute('aria-label', 'Material photos');
  document.body.append(detail);
  let products = new Map();
  let pickerSearchIndex, state, shipment;
  let active = 0, highlighted = null;
  let saveToLocalDraft = true, savedOnly = false;
  const quantity = id => core.quantity(state, id, products.get(id));
  const sum = (units, key) => units.reduce((n, unit) => n + (unit[key] || 0), 0);

  function open(records, requested = [], { hash = '', quote = false, prepared, container = 0, arrival = '' } = {}) {
    if (!records) return;
    products = core.indexLots(records);
    pickerSearchIndex = inventoryIndex([...products.values()].filter(p=>!sharedCollectionActive||sharedCollectionKeys.has(productKey(p))));
    const sharedPlan = hash.startsWith('#plan=');
    saveToLocalDraft = !sharedPlan && !prepared?.separate;
    if (prepared) state = prepared.state;
    else if (sharedPlan) state = window.LucraPlanQuote.read(hash.slice(6),products);
    else state = structuredClone(window.LucraContainerCart.snapshot().state);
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
      else if (core.setQuantity(state, id, lot, 1,false,needsFor(id))) entering.push(id + ':1');
      else skipped++;
    }
    const saved = !prepared || !saveToLocalDraft || saveDraft();
    $('cbStatus').textContent = [
      sharedPlan && !state.lots.length ? 'This link is incomplete or a lot is unavailable. Ask the sender for a new link or PDF.' :
        sharedPlan ? 'Shared plan · Changes here won’t replace your saved plan.' : '',
      prepared?.separate ? 'Separate plan. Copy the link to keep it.' : '',
      !saved ? 'Could not save this plan on this device. Copy the link to keep it.' : '',
      skipped ? `${plural(skipped, 'unavailable lot')} skipped.` : '',
      reserved ? `${plural(reserved, 'reserved lot')} need confirmation.` : '',
    ].filter(Boolean).join(' ');
    $('cbStatus').hidden = !$('cbStatus').textContent;
    const previousCount = state.containers.length;
    const nextShipment = prepared?.shipment ?? (requested.length && entering.length
      ? persist(core.planAfterBundleChange(state, products, { entering })) : core.planSavedShipment(state, products));
    if (!workspace.open) workspace.showModal();
    render({ enteringBundles: prepared?.entering ?? entering, nextShipment,
      automaticAdded: prepared?.automaticAdded ?? state.containers.length - previousCount });
    workspace.scrollTop = 0;
    $('cbRail').scrollLeft = 0;
    if (sharedPlan && state.lots.length && (hash.startsWith('#plan=q2.') || new URLSearchParams(location.search).get('view') === 'quote')) {
      window.LucraPlanQuote.open({state, shipment, products});
    } else if (quote) openQuote();
  }

  function lotThumbnail(lot, lazy = false) {
    const photo = lot && productThumbnailImage(lot);
    const src = photo?.thumbSrc || photo?.src;
    return `<span class="cb-lot-photo" aria-hidden="true"><span class="cb-photo-placeholder">No photo</span>
      ${src ? `<img src="${escape(src)}" alt="" loading="${lazy ? 'lazy' : 'eager'}" referrerpolicy="no-referrer">` : ''}</span>`;
  }
  function needsFor(id){
    const item=state.lots.find(entry=>entry.id===id);
    return item ? item.needs : savedOnly ? LucraNeeds.list(id) : LucraNeeds.current(id);
  }
  function renderLots() {
    const multi = shipment.plans.length > 1;
    const loaded = shipment.plans[active].units;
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
      const measure = units.length ? `${plural(sum(units,'slabs'),'slab')} · ${format.format(sum(units,'sqm'))} m² · ${roundKg(sum(units,'kg'))}` : 'Needs review';
      const plannedSources = lot && core.sources(lot,item.needs);
      const controls = !plannedSources?.length ? '' : confirm
        ? '<button class="cb-link" data-review-reserved>Review reserved lot</button>'
        : quantityMarkup(qty, plannedSources.length, lotLabel(lot), lot.reserved, !plannedSources[0].length);
      return `<article class="cb-lot" data-id="${escape(item.id)}">
        <div class="cb-lot-row">
          <button class="cb-visual" data-photo="${escape(item.id)}" aria-label="View ${name}" ${lot?.images?.length ? '' : 'disabled'}>${lotThumbnail(lot)}</button>
          <div class="cb-lot-identity">
            <h3><button data-highlight aria-pressed="${highlighted===item.id}" ${units.length?'':'disabled'} aria-label="Highlight ${name}">${escape(lot?.name || 'Unavailable lot')}</button></h3>
            <p>${code}${lot?.reserved ? ' · Reserved' : ''}${multi ? ' · '+plural(units.length,'bundle')+' here' : ''}</p>
          </div>
          ${shared ? `<button class="cb-link" data-manage>${plural(qty,'bundle')} total</button>` : !confirm ? controls : ''}
          <p class="cb-lot-measure">${measure}</p>
        </div>
        ${lot ? `<button class="needs-control" data-requirements>${escape(LucraNeeds.report(lot,item.needs,units.length ? units : shipment.selected.get(item.id)) || (language==='tr'?'Ölçü ekle':'Add requirements'))}</button>` : ''}
        ${issues ? `<p class="cb-lot-issue">${escape([...issues.reasons].join(' · '))}</p>` : ''}
        ${confirm ? controls : ''}
        <details class="cb-bundle-details"><summary>Bundle details</summary>
          ${shared && !confirm ? `<p>Quantity across all containers</p>${controls}` : ''}
          ${bundleEstimates(units)}
          ${units.filter(u => u.slabs < u.originalSlabs).map(u =>
            `<button class="cb-link" data-restore-size="${u.number}">Restore bundle ${u.number} to ${u.originalSlabs} slabs</button>`).join('')}
          <button class="cb-link cb-remove" data-remove aria-label="Remove all bundles of ${name}">Remove lot from plan</button>
        </details>
      </article>`;
    }).join('') || '<p class="cb-empty">Choose a photo below to see the stone and add your first bundle.</p>';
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
      item.reasons.add(reason);
    }
    const pending = [...placementIssues.values()].reduce((sum, issue) => sum + issue.count, 0);
    const unknown = [...placementIssues.values()].some(issue => issue.unknown);
    $('cbPlacement').innerHTML = [
      automaticAdded ? automaticContainerTitle(shipment.plans.length - automaticAdded + 1, automaticAdded) + '.' : '',
      feedback, placementIssues.size ? `${unknown ? plural(placementIssues.size,'lot') : plural(pending,'bundle')} pending review.` : ''
    ].filter(Boolean).map(msg => `<p>${escape(msg)}</p>`).join('');
  }

  // Ask the same placement engine that commits the next bundle. The first
  // eligible source in the pool is the one planShipment will actually use.
  const candidates = new Map();
  function buildCandidates() {
    candidates.clear();
    const checks = shipment.plans.map(plan => core.suggestionCheck(plan));
    const empty = core.planShipment({containers:[core.nextContainerConfig(state)], lots:[]},products).plans[0];
    const fitsNew = core.suggestionCheck(empty);
    for (const [id, lot] of products) {
      const sources=core.sources(lot,needsFor(id));
      if (core.enquiryOnly(lot) || !sources.length || quantity(id) >= sources.length) continue;
      const pool = shipment.available.get(id) ?? sources.slice(quantity(id));
      if (!pool.length) continue;
      let target = active;
      let unit = pool.find(checks[active]);
      if (!unit) {
        target = checks.findIndex(check => (unit = pool.find(check)));
        if (target < 0 && shipment.plans.length < 100) unit = pool.find(fitsNew);
      }
      const reserved = core.needsReservedConfirmation(state,id,lot);
      const fits = target === active && !lot.reserved;
      const label = lot.reserved ? 'Reserved' : unit?.confirm ? 'Confirm sizes' : fits ? 'Fits here' : !unit ? 'Needs review'
        : target < 0 ? 'New container' : 'Fits Container ' + (target+1);
      const action = !unit ? 'Review details' : reserved ? 'Check availability' : target < 0 ? 'Add to new container'
        : target !== active ? 'Add to Container '+(target+1) : 'Add bundle';
      candidates.set(id, {id,lot,target,unit,fits,reserved,label,action});
    }
  }

  function renderRail(reset = false) {
    const rail = $('cbRail');
    const scroll = rail.scrollLeft;
    const query = $('cbLotSearch').value.trim();
    const result = query ? pickerSearchIndex.match(query) : null;
    const matches = result ? new Set(result.products) : null;
    const accents = result?.accentMatches;
    const saved = savedOnly ? new Set(selectedPresentationProducts().map(productKey)) : null;
    const items = [...candidates.values()].filter(row => (!sharedCollectionActive || sharedCollectionKeys.has(row.id)) && (!saved || saved.has(row.id)) && (!matches || matches.has(row.lot)));
    items.sort((a,b) => window.LucraInventorySearch.compareColours(accents,a.lot,b.lot)
      || Number(b.fits)-Number(a.fits) || Number(a.lot.reserved)-Number(b.lot.reserved)
      || Number(!a.unit)-Number(!b.unit) || Number(a.target<0)-Number(b.target<0));
    const count = items.filter(row=>row.fits).length;
    $('cbFitCaption').textContent = !items.length ? savedOnly ? 'No matching bundles in My List.' : 'No matching bundles.'
      : count ? `${plural(count,'lot')} ${count===1?'fits':'fit'} Container ${active+1}${count<items.length&&!accents?.size?' · Other materials follow':''}`
      : `No matching bundles fit Container ${active+1}. See other options below.`;
    rail.innerHTML = items.map(({id,lot,unit,label,fits,action}) => `
      <article class="cb-material" role="listitem">
        <button type="button" data-photo="${escape(id)}" aria-label="View photos of ${escape(lotLabel(lot))}">
          ${lotThumbnail(lot,true)}
          <span class="cb-fit-label ${fits?'is-fit':''}">${escape(label)}</span>
        </button>
        <h3>${escape(lot.name)}</h3>
        <p>${escape(lot.code || '—')}${unit ? ' · ' + plural(unit.slabs,'slab') : ''}</p>
        <p>${unit ? format.format(unit.sqm)+' m² · '+roundKg(unit.kg) : 'Packing details needed'}</p>
        ${unit?.confirm!=null?`<p class="cb-fit-note">${escape(LucraNeeds.report(lot,needsFor(id),[unit]))}</p>`:''}
        <button class="cb-material-add" ${unit?'data-suggest':'data-photo'}="${escape(id)}" aria-label="${escape(action+' · '+lotLabel(lot))}">${unit?plus:''}${escape(action)}</button>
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
  done.textContent = 'Done';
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

  function showPhotos(id) {
    const lot = products.get(id);
    if (!lot) return;
    const row = candidates.get(id);
    const images = lot.images || [];
    let at = Math.max(0, images.indexOf(productThumbnailImage(lot)));
    detail.innerHTML = `<div class="cb-row"><h2>${escape(lot.name)}</h2><button aria-label="Close photos" data-done>${cross}</button></div>
      <div class="cb-hero-photo">
        <img alt="" referrerpolicy="no-referrer"><span role="status"></span>
        ${images.length>1 ? `<button data-skip="-1" aria-label="Previous photo">${back}</button><button data-skip="1" aria-label="Next photo">${next}</button>` : ''}
      </div>
      <p>${escape(lot.code)} · ${escape([lot.finish,lot.reserved?'Reserved':''].filter(Boolean).join(' · ')||'Slab photos')}</p>
      ${row?.unit?`<div class="cb-row"><p>${plural(row.unit.slabs,'slab')} · ${format.format(row.unit.sqm)} m² · ${roundKg(row.unit.kg)}</p>
        <button class="cb-action cb-dark" data-suggest="${escape(id)}">${escape(row.action)}</button></div>`
        : row ? '<p>Check measurements and payload before adding this bundle.</p>' : ''}`;
    const image=detail.querySelector('img');
    const caption=detail.querySelector('[role=status]');
    function load() {
      const photo = images[at];
      image.hidden = !photo;
      caption.textContent = photo ? (at+1)+' / '+images.length : 'No photo available';
      if (photo) {
        image.alt=lot.name+' · '+(at+1);
        image.onerror=()=>{image.hidden=true;caption.textContent='Photo unavailable'};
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
  async function suggest(id) {
    const row = candidates.get(id);
    if (!row?.unit || !settingsValid()) return;
    if (row.reserved && !await confirmReservedLot(row.lot)) return;
    if (row.target < 0) {
      if (state.containers.length>=100) return;
      state.containers.push(core.nextContainerConfig(state));
    }
    const target = row.target < 0 ? state.containers.length-1 : row.target;
    const accepted = setBundleCount(id, quantity(id)+1, row.reserved, target);
    if (!accepted && row.target < 0) state.containers.pop();
    if (accepted) {
      $('cbPlan').focus({preventScroll:true});
      $('cbPlanPanel').scrollIntoView({block:'start',behavior:'instant'});
    }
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
  optimize.innerHTML = `${symbol('M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4')} Optimize load`;
  function addOptimizer() {
    if (!shipment.used.length && !shipment.waiting.length) return;
    const diagram = $('cbPlan').querySelector('.cb-diagram');
    diagram.append(optimize);
    diagram.insertAdjacentHTML('beforeend','<p id="cbOptimizeResult" role="status"></p>');
  }

  function renderPlan(updateControls, enteringBundles = [], exiting = null) {
    const plan = shipment.plans[active];
    const {config, spec, units, kg, limit, area, layout} = plan;
    const percent = Math.round(kg / limit * 100);
    const tabs = $('cbTabs');
    const multi = shipment.plans.length > 1;
    $('cbWorkspaceTitle').textContent = multi ? 'Container plan' : 'Container 1';
    $('cbAddContainer').title = 'Add a ' + config.type + ' ft container';
    tabs.hidden = !multi;
    tabs.innerHTML = multi ? shipment.plans.map((p,i) =>
      `<button data-select="${i}" aria-pressed="${i===active}"><strong>Container ${i+1}</strong>
       <small>${p.config.type} ft · ${p.units.length?plural(p.units.length,'bundle'):'Empty'}</small></button>`).join('') : '';
    const tab = tabs.querySelector('[aria-pressed=true]');
    if (tab) {
      const t = tab.getBoundingClientRect(), r = tabs.getBoundingClientRect();
      if (t.right > r.right) tabs.scrollLeft += t.right-r.right+3;
      else if (t.left < r.left) tabs.scrollLeft -= r.left-t.left+3;
    }
    const warnings = [];
    if (config.limit > spec.payload) warnings.push('The planning limit is capped at '+roundKg(spec.payload)+' for this equipment.');
    if (kg > limit) warnings.push('The securing allowance exceeds the payload limit.');
    if (longSlabNote(plan)) warnings.push(longSlabNote(plan));
    const diagram = exiting ? floorDiagram(exiting.plan.spec, exiting.plan.layout, products, [], 'MainExit', exiting.keys)
      : floorDiagram(spec, layout, products, enteringBundles);
    const capacity = spec.bundleSpaces ? `${units.length} of ${spec.bundleSpaces} spaces` : Math.round(layout.fill*100)+'% of floor';
    $('cbPlan').innerHTML = `${diagram}
      <div class="cb-row cb-mass"><strong>${roundKg(kg)}<span> / ${roundKg(limit)}</span></strong><b>${percent}%</b></div>
      <progress id="cbPayloadBar" aria-label="Weight capacity used" max="100" value="${Math.min(100,kg/limit*100)}"></progress>
      <div class="cb-row cb-remaining"><span>${roundKg(Math.floor(Math.max(0,limit-kg)))} remaining</span><span>${capacity}</span></div>
      <p class="cb-totals">${plural(units.length,'bundle')} <i>·</i> ${plural(sum(units,'slabs'),'slab')} <i>·</i> ${format.format(area)} m²</p>
      ${warnings.map(w=>`<p class="cb-warning">${escape(w)}</p>`).join('')}
      ${fitDecision(shipment,products)}`;
    addOptimizer();
    $('cbMove').innerHTML = bundleMoveDecision(core.findBundleMove(shipment.plans));
    if (updateControls) $('cbSettings').innerHTML = `
      <label>Container size<select id="cbType">
        ${['20','40'].map(type=>`<option value="${type}" ${config.type===type?'selected':''}>${type} ft standard</option>`).join('')}
      </select></label>
      <label>Payload limit<span class="cb-number"><input id="cbLimit" type="number" inputmode="decimal" enterkeyhint="done" min="1" max="100000" step="any" placeholder="${spec.payload}" value="${config.limit ?? ''}" aria-label="Payload limit in kilograms"><span>kg</span></span></label>
      <label>Securing weight<span class="cb-number"><input id="cbSecuring" type="number" inputmode="decimal" enterkeyhint="done" min="0" max="10000" step="any" placeholder="Optional" value="${config.securing ?? ''}" aria-label="Securing weight in kilograms"><span>kg</span></span></label>
      <p class="cb-field-error" id="cbFieldError" role="status" hidden></p>
      <p>${spec.length/1000} × ${spec.width/1000} m interior · Max payload ${roundKg(spec.payload)}</p>
      ${multi && !units.length ? '<button class="cb-link cb-remove" id="cbRemoveContainer">Remove empty container</button>' : ''}`;
    const {slabThicknessMm, addedDepthMm, frameLengthMm, clearanceMm, frameKg, kgPerSqm} = core.packing;
    $('cbPackingDetails').textContent = `Estimates use ${slabThicknessMm} mm slabs at ${kgPerSqm} kg/m², ${frameKg} kg per frame and any securing weight entered. The ${frameLengthMm/10} cm centered frame adds ${addedDepthMm/20} cm on each side. Minimum clearance is ${clearanceMm/10} cm. Final packing and route limits need confirmation.`;
    const loaded = shipment.used;
    $('cbShipmentTotal').innerHTML = loaded.length ? `<b>${plural(loaded.length,'container')} · ${plural(loaded.reduce((n,p)=>n+p.units.length,0),'bundle')}</b><span>${format.format(sum(loaded,'area'))} m² · ${roundKg(sum(loaded,'kg'))} est.</span>` : '<b>No bundles loaded</b>';
    highlightBundles();
  }

  function persist(nextShipment = core.planShipment(state, products)) {
    core.rememberPlacements(state, nextShipment.plans);
    saveDraft();
    return nextShipment;
  }

  function saveDraft() {
    if (!saveToLocalDraft) return false;
    try {
      localStorage.setItem(core.draftKey, JSON.stringify(state));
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
    window.LucraContainerDisplay.assignLotColors(shipment);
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
    $('cbShare').disabled = !state.lots.length;
    const canQuote = state.lots.some(item => products.has(item.id) && !core.needsReservedConfirmation(state, item.id, products.get(item.id)));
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
      feedback: removed > 0 ? `${plural(removed, 'empty container')} removed.` : '' });
    $('cbLive').textContent = `${lotLabel(products.get(id))} · ${plural(after, 'bundle')} selected.`;
    return true;
  }
  const changeQuantity = (id, delta) => setBundleCount(id, quantity(id) + delta);

  $('cbLots').addEventListener('click', async event => {
    const delta = event.target.closest('[data-cb-quantity]');
    const remove = event.target.closest('[data-remove]');
    const id = event.target.closest('[data-id]')?.dataset.id;
    if (id && event.target.closest('[data-requirements]')) {
      const item=state.lots.find(entry=>entry.id===id);
      LucraNeeds.editor(products.get(id),item.needs,needs=>{
        if(JSON.stringify(item.needs??null)===JSON.stringify(needs))return;
        if(needs)item.needs=needs;else delete item.needs;
        item.adjustments=[];
        state.placements=state.placements?.filter(p=>p.lotId!==id);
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
    if (remove) {
      state.lots = state.lots.filter(item => item.id !== id);
      const nextShipment = persist(core.planAfterBundleChange(state, products, { removing: true }));
      const removed = shipment.plans.length - nextShipment.plans.length;
      if (removed > 0) active = nextShipment.plans.length - 1;
      render({ nextShipment, feedback: removed ? `${plural(removed, 'empty container')} removed.` : '' });
    } else if (!changeQuantity(id, Number(delta.dataset.cbQuantity))) return;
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
    active = state.containers.push(core.nextContainerConfig(state, template)) - 1;
    render({ nextShipment: persist() });
    $('cbTabs').querySelector('[aria-pressed="true"]').focus();
  }
  $('cbAddContainer').addEventListener('click', () => addContainer());
  optimize.addEventListener('click', () => {
    if (!settingsValid()) return;
    const result = core.optimizeShipment(state, products, shipment);
    const removed = shipment.plans.length - result.shipment.plans.length;
    const count = result.shipment.used.reduce((sum, plan) => sum + plan.units.length, 0);
    const feedback = result.changed ? `Load optimized. ${plural(count, 'bundle')} placed${removed ? `. ${plural(removed, 'empty container')} removed` : ''}.` :
      'The current arrangement is the best fit found.';
    if (result.changed) {
      active = 0;
      render({ nextShipment: persist(result.shipment) });
      optimize.focus({preventScroll:true});
    }
    $('cbOptimizeResult').textContent = feedback;
  });
  $('cbBuilder').addEventListener('click', event => {
    const action = event.target.closest('[data-cb-fit]')?.dataset.cbFit;
    if (action === 'move') {
      const move = core.findBundleMove(shipment.plans);
      if (!move) return;
      const config = shipment.plans[move.to].config;
      const nextShipment = persist(core.moveBundles(state, products, shipment, move));
      const removed = shipment.plans.length - nextShipment.plans.length;
      active = nextShipment.plans.findIndex(plan => plan.config === config);
      const feedback = `${plural(move.units.length, 'bundle')} moved${removed ? `. ${plural(removed, 'empty container')} removed` : ''}.`;
      render({ nextShipment, feedback, enteringBundles: move.units.map(unit => unit.lotId + ':' + unit.number) });
      $('cbPlacement').focus({ preventScroll: true });
    } else if (action === 'add-container') {
      addContainer(state.containers.length - 1);
    } else if (action === 'resize') {
      const waiting = shipment.waiting[0];
      if (!core.applyFitAlternative(state, waiting)) return;
      const { slot, container } = waiting.alternative;
      const id = waiting.unit.lotId;
      active = container;
      render({ enteringBundles: [id + ':' + slot], showNewBundle: true, nextShipment: persist() });
      $('cbPlacement').focus({ preventScroll: true });
    }
  });
  function editConfig(field, value, updateControls) {
    if (state.containers[active][field] === value) return;
    state.containers[active][field] = value;
    render({ updateControls, nextShipment: persist() });
  }
  $('cbSettings').addEventListener('input', event => {
    const control = event.target;
    if (control.tagName !== 'INPUT') return;
    const invalid = $('cbSettings').querySelector('input:invalid');
    $('cbFieldError').hidden = !invalid;
    $('cbFieldError').textContent = !invalid ? '' : invalid.id === 'cbLimit'
      ? 'Enter a payload from 1 to 100,000 kg or clear the field to use the default.'
      : 'Enter a securing weight from 0 to 10,000 kg or clear the field.';
    if (!control.validity.valid) return;
    if (control.id === 'cbLimit') editConfig('limit', core.positive(control.value, 100000), false);
    if (control.id === 'cbSecuring') editConfig('securing', core.securingKg(control.value), false);
  });
  $('cbSettings').addEventListener('change', event => {
    if (event.target.id !== 'cbType') return;
    editConfig('type', event.target.value, true);
    $('cbType').focus();
  });
  $('cbSettings').addEventListener('click', event => {
    if (event.target.id !== 'cbRemoveContainer' || shipment.plans[active].units.length) return;
    const removed = active;
    state.containers.splice(removed, 1);
    state.placements = state.placements.filter(entry => entry.container !== removed)
      .map(entry => ({ ...entry, container: entry.container > removed ? entry.container - 1 : entry.container }));
    active = Math.max(0, active - 1);
    render({ nextShipment: persist(), feedback: 'Empty container removed.' });
    ($('cbTabs').hidden ? $('cbAddContainer') : $('cbTabs').querySelector('[aria-pressed="true"]')).focus();
  });


  function settingsValid() {
    const invalid = $('cbSettings').querySelector('input:invalid');
    if (invalid) invalid.reportValidity();
    return !invalid;
  }
  const shareUrl = () => window.LucraPlanQuote.link(state,false,products);
  $('cbShare').addEventListener('click', async () => {
    if (!settingsValid()) return;
    const url = shareUrl();
    const feedback = $('cbShareFeedback');
    try {
      await navigator.clipboard.writeText(url);
      if (workspace.open && shareUrl() === url) feedback.textContent = 'Plan link copied.';
    } catch {
      if (workspace.open && shareUrl() === url) feedback.replaceChildren('Share this link ', Object.assign(document.createElement('a'), {
        href: url, textContent: 'Open shared plan',
      }));
    }
  });


  function openQuote() {
    if (!$('cbReviewQuote').disabled && settingsValid()) window.LucraPlanQuote.open({state, shipment, products});
  }
  $('cbReviewQuote').addEventListener('click', openQuote);
  $('cbBack').addEventListener('click', () => workspace.close());
  workspace.addEventListener('close', () => {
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
