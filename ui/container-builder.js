(() => {
  const core = window.LucraContainerCore;
  const { escape, icon, automaticContainerTitle, bundleMoveDecision, confirmReservedLot, reservedLabel, bundleEstimates, fitDecision, longSlabNote, lotColor, lotLabel, plural, quantityMarkup, floorDiagram } = window.LucraContainerDisplay;
  const $ = id => document.getElementById(id);
  const format = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
  const roundKg = kg => format.format(Math.ceil(kg - 1e-8)) + ' kg';
  const workspace = document.createElement('dialog');
  workspace.id = 'cbWorkspace';
  workspace.className = 'container-builder';
  workspace.setAttribute('aria-labelledby', 'cbWorkspaceTitle');
  workspace.innerHTML = `
    <header class="cb-workspace-bar">
      <button type="button" id="cbBack" autofocus>← Back to inventory</button>
      <button type="button" id="cbJumpQuote">Request a quote</button>
    </header>
  <div class="cb-main">
    <header class="cb-intro">
      <h1 id="cbWorkspaceTitle">Container Builder</h1>
      <button type="button" id="cbShare" class="cb-secondary" disabled>Copy plan link</button>
    </header>
    <p class="cb-message" id="cbStatus" role="status"></p>
    <p class="cb-sr-only" id="cbLive" role="status"></p>
    <section class="cb-panel cb-start" id="cbStart" aria-labelledby="cbStartTitle" hidden>
      <div class="cb-start-icon">${icon}</div>
      <h2 id="cbStartTitle">Plan your shipment</h2>
      <p>Combine marble bundles, estimate shipment weight, and see what fits in the remaining space.</p>
      <div class="cb-start-actions">
        <button type="button" id="cbSelectInventory" class="cb-primary">Select an inventory lot</button>
        <button type="button" id="cbAddSaved" class="cb-secondary">Add from My List</button>
        <button type="button" id="cbBrowseInventory" class="cb-secondary">Browse inventory</button>
      </div>
      <p class="cb-start-feedback" id="cbStartFeedback" role="status"></p>
    </section>
    <div class="cb-grid" id="cbBuilder" hidden>
      <section class="cb-panel cb-plan" aria-labelledby="cbPlanTitle">
        <div class="cb-panel-head">
          <h2 id="cbPlanTitle">Load plan</h2>
          <div class="cb-plan-actions">
            <button type="button" id="cbOptimize" class="cb-secondary" hidden>Optimize load</button>
            <button type="button" id="cbAddContainer" class="cb-secondary">+ Container</button>
          </div>
        </div>
        <div class="cb-tabs" id="cbTabs" aria-label="Containers"></div>
        <div id="cbPlacement" tabindex="-1"></div>
        <div id="cbPlan"></div>
        <div class="cb-options">
          <details class="cb-equipment" id="cbEquipment">
            <summary>Equipment and payload settings <span id="cbCurrentType"></span></summary>
            <div id="cbSettings"></div>
          </details>
          <div id="cbSuggestions"></div>
          <p id="cbEquipmentNote" class="cb-foot"></p>
        </div>
      </section>
      <section class="cb-panel cb-picker" aria-labelledby="cbPickerTitle">
        <div class="cb-panel-head">
          <h2 id="cbPickerTitle">Add inventory bundles</h2>
          <button type="button" id="cbShowAllLots" class="cb-secondary" hidden>Show all inventory lots</button>
        </div>
        <p class="cb-message" id="cbPickerFeedback" role="status" hidden></p>
        <form id="cbAddLot" class="cb-add">
          <label>Inventory lot<select id="cbInventory" required><option value="">Choose a lot</option></select></label>
          <label>Bundles<select id="cbAddCount" required disabled><option value="1">1</option></select></label>
          <button type="submit" id="cbAddButton" class="cb-primary" disabled>Add</button>
        </form>
      </section>
      <section class="cb-panel cb-selection" aria-labelledby="cbLotsTitle">
        <h2 id="cbLotsTitle">Selected lots <span id="cbLotCount" class="cb-count"></span></h2>
        <div id="cbLots"></div>
      </section>
    </div>
    <section class="cb-quote" id="cbQuote" hidden>
      <label>Delivery destination <input id="cbDestination" autocomplete="off" maxlength="100" placeholder="City or port, country"></label>
      <div class="cb-quote-actions">
        <button type="button" class="cb-primary" id="cbQuoteEmail" disabled>Quote by email</button>
        <button type="button" class="cb-whatsapp" id="cbQuoteWhatsApp" disabled>Quote on WhatsApp</button>
      </div>
    </section>
    <p class="cb-foot">Estimated shipment plan · subject to logistics approval</p>
  </div>`;
  document.body.append(workspace);
  window.LucraContainerDisplay.bindDiagram($('cbPlan'));
  let products = new Map();
  let state;
  let active = 0;
  let highlighted = null;
  let shipment;
  let saveToLocalDraft = true;
  let pickerScope = 'inventory';
  let showingPlan = false;
  let browseOnClose = false;
  const quantity = id => core.quantity(state, id, products.get(id));

  function open(records, requested = [], { hash = '', quote = false, prepared } = {}) {
    if (!records) return;
    products = core.indexLots(records);
    const sharedPlan = hash.startsWith('#plan=');
    saveToLocalDraft = !sharedPlan && !prepared?.separate;
    if (prepared) {
      state = prepared.state;
    } else {
      try {
        const draft = sharedPlan ? decodeURIComponent(hash.slice(6)) : localStorage.getItem(core.draftKey);
        state = core.restoreDraft(draft);
      } catch {
        state = core.restoreDraft();
      }
    }
    active = 0;
    highlighted = null;
    pickerScope = 'inventory';
    browseOnClose = false;
    $('cbStartFeedback').textContent = '';
    $('cbEquipment').open = false;
    $('cbDestination').value = state.destination ?? '';
    $('cbInventory').value = '';
    const entering = [];
    let skipped = 0;
    let reserved = 0;
    for (const id of [...new Set(requested)].slice(0, 100)) {
      if (state.lots.some(item => item.id === id)) continue;
      const lot = products.get(id);
      if (lot?.reserved && lot.units.length) reserved++;
      else if (core.setQuantity(state, id, lot, 1)) entering.push(id + ':1');
      else skipped++;
    }
    const saved = !prepared || !saveToLocalDraft || saveDraft();
    $('cbStatus').textContent = [
      prepared?.separate ? 'Separate plan. Your saved plan is unchanged. Copy this plan’s link to keep it.' : '',
      !saved ? 'This plan could not be saved on this device. Copy the plan link to keep it.' : '',
      skipped ? `${plural(skipped, 'unavailable lot')} skipped.` : '',
      reserved ? `${plural(reserved, 'reserved lot')} can be added manually after confirming availability.` : '',
    ].filter(Boolean).join(' ');
    $('cbStatus').hidden = !$('cbStatus').textContent;
    showingPlan = sharedPlan || window.LucraContainerSelection.hasDraft(state);
    const previousCount = state.containers.length;
    const nextShipment = prepared?.shipment ?? (entering.length ? persist(core.planAfterBundleChange(state, products, { entering })) :
      core.planSavedShipment(state, products));
    render({ enteringBundles: prepared?.entering ?? entering, nextShipment,
      automaticAdded: prepared?.automaticAdded ?? state.containers.length - previousCount });
    if (!workspace.open) workspace.showModal();
    workspace.scrollTop = 0;
    if (quote && !$('cbQuote').hidden) $('cbDestination').focus();
  }

  function renderAddCount() {
    const id = $('cbInventory').value;
    const count = $('cbAddCount');
    const chosen = Number(count.value) || 1;
    const available = id ? products.get(id).units.length - quantity(id) : 0;
    count.innerHTML = available ? Array.from({ length: available }, (_, index) => {
      const number = index + 1;
      return `<option value="${number}">${number === available && available > 1 ? `All ${number}` : number}</option>`;
    }).join('') : '<option value="1">1</option>';
    count.value = String(Math.min(chosen, available || 1));
    count.disabled = $('cbAddButton').disabled = !available;
  }

  function pickerLots(scope) {
    const choices = scope === 'saved'
      ? selectedPresentationProducts().map(product => {
        const id = productKey(product);
        return [id, products.get(id)];
      })
      : [...products];
    return choices.filter(([id, lot]) => lot && lot.units.length > quantity(id));
  }

  function renderLots() {
    $('cbLotCount').textContent = state.lots.length;
    const selected = $('cbInventory').value;
    const choices = pickerLots(pickerScope);
    $('cbPickerTitle').textContent = pickerScope === 'saved' ? 'Add from My List' : 'Add inventory bundles';
    $('cbShowAllLots').hidden = pickerScope !== 'saved';
    const feedback = $('cbPickerFeedback');
    feedback.hidden = choices.length > 0;
    feedback.textContent = choices.length ? '' : pickerScope === 'saved'
      ? 'No more bundles can be added from My List. Browse all inventory lots to keep building.'
      : 'No inventory lots currently have bundles available to add.';
    $('cbInventory').innerHTML = '<option value="">Choose a lot</option>' +
      choices.map(([id, lot]) => `<option value="${escape(id)}">${escape(lotLabel(lot))}${lot.reserved ? ' · Reserved' : ''}</option>`).join('');
    $('cbInventory').value = selected;
    if ($('cbInventory').selectedIndex < 0) $('cbInventory').selectedIndex = 0;
    renderAddCount();
    $('cbLots').innerHTML = state.lots.map(item => {
      const lot = products.get(item.id);
      const qty = lot ? quantity(item.id) : 0;
      const confirmReserved = core.needsReservedConfirmation(state, item.id, lot);
      const units = shipment.selected.get(item.id) ?? [];
      const slabs = units.reduce((sum, unit) => sum + unit.slabs, 0);
      const positions = shipment.plans.flatMap((plan, i) => {
        const count = plan.units.filter(unit => unit.lotId === item.id).length;
        return count ? [`Container ${i + 1} (${count})`] : [];
      });
      const issues = placementIssues.get(item.id);
      const name = escape(lotLabel(lot));
      const lotName = `<span class="cb-lot-color" style="background:${lotColor(item.id)}"></span>${name}`;
      return `<article class="cb-lot" data-id="${escape(item.id)}">
        <div class="cb-lot-head"><h3>${positions.length ?
          `<button type="button" class="cb-lot-focus" data-highlight aria-pressed="${highlighted === item.id}" aria-label="Highlight ${name} in the diagram">${lotName}</button>` : lotName}</h3>
        <button type="button" class="cb-secondary cb-remove" data-remove aria-label="Remove all bundles of ${name}">Remove</button></div>
        <p class="cb-detail">${units.length ? `${plural(slabs, 'slab')} · ${qty} of ${lot.units.length} estimated bundles` : 'Selection needs review'}</p>
        ${lot?.reserved ? reservedLabel : ''}
        ${bundleEstimates(units)}
        ${positions.length ? `<p class="cb-detail">${positions.join(' · ')}</p>` : ''}
        ${issues ? `<p class="cb-lot-issue">${issues.count ? `${plural(issues.count, 'bundle')} need${issues.count === 1 ? 's' : ''} review · ` : ''}${escape([...issues.reasons].join(' · '))}</p>` : ''}
        ${units.filter(unit => unit.slabs < unit.originalSlabs).map(unit =>
          `<p class="cb-lot-adjusted">${plural(unit.originalSlabs - unit.slabs, 'slab')} left out of this load
          <button type="button" class="cb-secondary" data-restore-size="${unit.number}">Restore bundle ${unit.number} to ${unit.originalSlabs} slabs</button></p>`).join('')}
        ${lot?.units.length ? confirmReserved ?
          '<button type="button" class="cb-secondary cb-review-reserved" data-review-reserved>Review reserved lot</button>' :
          quantityMarkup(qty, lot.units.length, lotLabel(lot), lot.reserved, !lot.units[0].length) : ''}
        </article>`;
    }).join('') || '<p class="cb-message">Add bundles from inventory to start a plan.</p>';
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
    const placed = shipment.plans.reduce((sum, plan) => sum + plan.units.length, 0);
    const pending = [...placementIssues.values()].reduce((sum, issue) => sum + issue.count, 0);
    const unknown = [...placementIssues.values()].some(issue => issue.unknown);
    const total = placed + pending;
    const heading = (shipment.plans.length > 1 ? 'Shipment · ' : '') + (unknown ? `${plural(placed, 'bundle')} placed` : `${placed} of ${total} ${total === 1 ? 'bundle' : 'bundles'} placed`);
    $('cbPlacement').innerHTML = state.lots.length || feedback ? `<div class="cb-placement ${placementIssues.size ? 'cb-placement-review' : ''}" role="status">
      ${state.lots.length ? `<div><strong>${heading}</strong>${placementIssues.size ? `<span>${unknown ? `${plural(placementIssues.size, 'lot')} need${placementIssues.size === 1 ? 's' : ''} review` :
        `${pending} need${pending === 1 ? 's' : ''} ${[...placementIssues.values()].every(issue => [...issue.reasons].every(reason => reason.startsWith('Missing') || reason === 'Bundle weight unavailable')) ? 'packing data' : 'review'}`}</span>` : ''}</div>
        ` : ''}
      ${automaticAdded ? `<p class="cb-auto-container-note">${automaticContainerTitle(shipment.plans.length - automaticAdded + 1, automaticAdded)}. The existing load reached a packing limit.</p>` : ''}
      ${feedback ? `<p class="cb-auto-container-note">${escape(feedback)}</p>` : ''}
      </div>` : '';
  }

  function renderPlan(updateControls, enteringBundles = [], exiting = null) {
    const plan = shipment.plans[active];
    const { config, spec, limit, units, kg, area, layout } = plan;
    const { fill, bundleSpaces } = core.spaceUsage([plan]);
    const payload = Math.round(kg / limit * 100);
    const canSuggest = core.suggestionCheck(plan);
    const suggestions = units.length && !shipment.waiting.length ? [...products]
      .filter(([, lot]) => !lot.reserved)
      .map(([id, lot]) => ({ id, lot, unit: (shipment.available.get(id) ?? lot.units)
        .find(canSuggest) }))
      .filter(({ unit }) => unit)
      .sort((a, b) => b.unit.kg - a.unit.kg).slice(0, 3) : [];
    $('cbTabs').hidden = shipment.plans.length === 1;
    $('cbPlanTitle').textContent = $('cbTabs').hidden ? `Load plan · ${config.type} ft` : 'Load plan';
    $('cbTabs').innerHTML = shipment.plans.map((plan, i) => {
      const matching = highlighted ? plan.units.filter(unit => unit.lotId === highlighted).length : 0;
      return `<button type="button" data-select="${i}" aria-pressed="${active === i}">Container ${i + 1} · ${plan.config.type} ft
        ${matching ? `<span class="cb-tab-match" aria-label="${plural(matching, 'highlighted bundle')}">${matching}</span>` : ''}</button>`;
    }).join('');
    const warnings = [];
    if (config.limit > spec.payload) warnings.push('Planning limit capped at equipment payload.');
    const lengthNote = longSlabNote(shipment.plans[active]);
    if (lengthNote) warnings.push(lengthNote);
    $('cbAddContainer').title = `Add a ${config.type} ft container with the current settings`;
    $('cbCurrentType').textContent = `${config.type} ft standard`;
    if (updateControls) $('cbSettings').innerHTML = `<div class="cb-settings">
      <label>Equipment<select id="cbType"><option value="20" ${config.type === '20' ? 'selected' : ''}>20 ft standard</option><option value="40" ${config.type === '40' ? 'selected' : ''}>40 ft standard</option></select></label>
      <label>Planning payload (kg)<input id="cbLimit" type="number" inputmode="numeric" min="1" max="100000" step="any" placeholder="${spec.payload}" value="${config.limit ?? ''}"></label>
      <label>Securing allowance (kg)<input id="cbSecuring" type="number" inputmode="numeric" min="0" max="10000" step="any" placeholder="Unverified" value="${config.securing ?? ''}"></label>
      ${active < state.containers.length && state.containers.length > 1 && !units.length ? '<button type="button" id="cbRemoveContainer" class="cb-remove">Remove empty container</button>' : ''}
      </div><p class="cb-detail cb-packing-note">${core.packing.slabThicknessMm} mm slabs · ${core.packing.addedDepthMm / 20} cm per side at the frame · ${core.packing.clearanceMm / 10} cm clearance · ${core.packing.frameKg} kg packaging per bundle.</p>`;
    const remaining = limit - kg;
    $('cbPlan').innerHTML = `<div class="cb-payload ${remaining < -1e-8 ? 'cb-payload-over' : ''}">
      <div class="cb-payload-values"><strong>${remaining < -1e-8 ? `${roundKg(-remaining)} over payload` :
        `${roundKg(Math.floor(remaining + 1e-8))} remaining`}</strong>
        <span>${roundKg(kg)} planned of ${roundKg(limit)}</span></div>
      <progress id="cbPayloadBar" aria-label="Payload used" max="100" value="${Math.min(100, payload)}"></progress>
      <p>${payload}% payload · ${Math.round(fill * 100)}% ${bundleSpaces ? 'bundle spaces' : 'floor'} used · ${config.securing == null ? 'Before securing' : 'Securing allowance included'}</p>
      </div>
      ${bundleSpaces && units.length === bundleSpaces ? '<p class="cb-overflow-note">All bundle spaces are full. The next bundle needs another container.</p>' : ''}
      ${bundleMoveDecision(core.findBundleMove(shipment.plans))}${fitDecision(shipment, products)}
      ${exiting ? floorDiagram(exiting.plan.spec, exiting.plan.layout, products, [], 'MainExit', exiting.keys) :
      floorDiagram(spec, layout, products, enteringBundles)}
      <dl class="cb-metrics" aria-label="Container totals">
        <div><dt>Bundles</dt><dd>${units.length}${bundleSpaces ? ` / ${bundleSpaces}` : ''}</dd></div>
        <div><dt>Stone area</dt><dd>${format.format(area)} m²</dd></div>
        <div><dt>Slabs</dt><dd>${units.reduce((sum, unit) => sum + unit.slabs, 0)}</dd></div>
      </dl>
      ${warnings.length ? `<ul class="cb-warning">${warnings.map(warning => `<li>${escape(warning)}</li>`).join('')}</ul>` : ''}`;
    highlightBundles();
    const open = $('cbSuggestions').querySelector('details')?.open;
    $('cbSuggestions').innerHTML = suggestions.length ? `<details class="cb-suggestions" ${open ? 'open' : ''}><summary>Bundles that fit the remaining capacity</summary>${suggestions.map(item =>
      `<button type="button" class="cb-secondary" data-suggest="${escape(item.id)}">+ 1 bundle · ${escape(lotLabel(item.lot))} · ${roundKg(item.unit.kg)}</button>`).join('')}</details>` : '';
    $('cbEquipmentNote').innerHTML = `<a href="https://www.hapag-lloyd.com/en/services-information/cargo-fleet/container/${config.type}-standard.html">Equipment payload ${roundKg(spec.payload)}</a> · Route limit unverified · Height checked during logistics review`;
  }

  function persist(nextShipment = core.planShipment(state, products)) {
    core.rememberPlacements(state, nextShipment.plans);
    saveDraft();
    return nextShipment;
  }

  function draftWithDestination() {
    return { ...state, destination: $('cbDestination').value.trim() };
  }

  function saveDraft() {
    if (!saveToLocalDraft) return false;
    try {
      localStorage.setItem(core.draftKey, JSON.stringify(draftWithDestination()));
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

  function updateStartView() {
    $('cbStart').hidden = showingPlan;
    $('cbBuilder').hidden = $('cbShare').hidden = $('cbJumpQuote').hidden = $('cbQuote').hidden = !showingPlan;
  }

  function revealPicker(scope) {
    pickerScope = scope;
    showingPlan = true;
    $('cbInventory').value = '';
    renderLots();
    updateStartView();
    $('cbInventory').focus();
  }

  $('cbSelectInventory').addEventListener('click', () => revealPicker('inventory'));
  $('cbAddSaved').addEventListener('click', () => {
    if (!selectedPresentationProducts().length) {
      $('cbStartFeedback').textContent = 'My List is empty. Use the heart on a lot to save it, then return here.';
      return;
    }
    if (!pickerLots('saved').length) {
      $('cbStartFeedback').textContent = 'The saved lots have no estimated bundles available to add. Select another inventory lot.';
      return;
    }
    revealPicker('saved');
  });
  $('cbShowAllLots').addEventListener('click', () => revealPicker('inventory'));
  $('cbBrowseInventory').addEventListener('click', () => {
    browseOnClose = true;
    for (const dialog of document.querySelectorAll('#productDialog[open], #previewListDialog[open], #previewFilters[open], .preview-comparison[open]')) dialog.close();
    workspace.close();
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
    if (exiting?.index !== active) exiting = null;
    if (!state.lots.some(item => item.id === highlighted)) highlighted = null;
    renderPlacement(automaticAdded, feedback);
    renderLots();
    renderPlan(updateControls, enteringBundles, exiting);
    if (exiting) {
      exitTimer = setTimeout(() => {
        const { spec, layout } = shipment.plans[active];
        const diagram = $('cbPlan').querySelector('.cb-diagram');
        if (diagram?.querySelector('.cb-bundle-out')) {
          diagram.outerHTML = floorDiagram(spec, layout, products);
          highlightBundles();
        }
      }, 560 + Math.min((exiting.keys.length - 1) * 55, 220));
    }
    $('cbAddContainer').disabled = shipment.plans.length >= 100;
    $('cbOptimize').hidden = shipment.plans.length < 2;
    $('cbShare').disabled = !state.lots.length;
    updateStartView();
    const canQuote = state.lots.some(item => products.has(item.id) && !core.needsReservedConfirmation(state, item.id, products.get(item.id)));
    $('cbQuoteEmail').disabled = $('cbQuoteWhatsApp').disabled = $('cbJumpQuote').disabled = !canQuote;
  }

  function setBundleCount(id, requested, includeReserved = false, target = active) {
    const before = quantity(id);
    const plan = shipment.plans[active];
    if (!core.setQuantity(state, id, products.get(id), requested, includeReserved)) return false;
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

  $('cbInventory').addEventListener('change', () => {
    $('cbAddCount').selectedIndex = 0;
    renderAddCount();
  });
  $('cbAddLot').addEventListener('submit', async event => {
    event.preventDefault();
    const id = $('cbInventory').value;
    if (!id) return;
    const addCount = Number($('cbAddCount').value);
    const lot = products.get(id);
    const includeReserved = core.needsReservedConfirmation(state, id, lot);
    if (includeReserved && !(await confirmReservedLot(lot))) return;
    if (setBundleCount(id, quantity(id) + addCount, includeReserved) && $('cbAddButton').disabled) $('cbInventory').focus();
  });
  $('cbLots').addEventListener('click', async event => {
    const delta = event.target.closest('[data-cb-quantity]');
    const remove = event.target.closest('[data-remove]');
    const id = event.target.closest('[data-id]')?.dataset.id;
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
      persist();
      render();
      $('cbPlacement').focus({ preventScroll: true });
      return;
    }
    if (id && event.target.closest('[data-highlight]')) {
      highlighted = highlighted === id ? null : id;
      if (highlighted && !shipment.plans[active].units.some(unit => unit.lotId === id)) {
        active = shipment.plans.findIndex(plan => plan.units.some(unit => unit.lotId === id));
      }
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
      $('cbInventory')).focus({ preventScroll: true });
  });
  $('cbTabs').addEventListener('click', event => {
    const tab = event.target.closest('[data-select]');
    if (!tab) return;
    active = Number(tab.dataset.select);
    renderPlan(true);
    $('cbTabs').querySelector('[aria-pressed="true"]').focus();
  });
  function addContainer(template = active) {
    if (state.containers.length >= 100) return;
    active = state.containers.push(core.nextContainerConfig(state, template)) - 1;
    render({ nextShipment: persist() });
    $('cbTabs').querySelector('[aria-pressed="true"]').focus();
  }
  $('cbAddContainer').addEventListener('click', () => addContainer());
  $('cbOptimize').addEventListener('click', () => {
    const result = core.optimizeShipment(state, products, shipment);
    const removed = shipment.plans.length - result.shipment.plans.length;
    const count = result.shipment.used.reduce((sum, plan) => sum + plan.units.length, 0);
    const feedback = result.changed ? `Load optimized. ${plural(count, 'bundle')} placed${removed ? `. ${plural(removed, 'empty container')} removed` : ''}.` :
      'The current arrangement is the best fit found.';
    if (result.changed) active = 0;
    render({ nextShipment: result.changed ? persist(result.shipment) : shipment, feedback });
    if ($('cbOptimize').hidden) $('cbPlacement').focus({ preventScroll: true });
  });
  $('cbPlan').addEventListener('click', event => {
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
    state.containers[active][field] = value;
    render({ updateControls, nextShipment: persist() });
  }
  $('cbSettings').addEventListener('input', event => {
    const control = event.target;
    if (!control.checkValidity() || control.tagName !== 'INPUT') return;
    if (control.id === 'cbLimit') editConfig('limit', core.positive(control.value, 100000), false);
    if (control.id === 'cbSecuring') editConfig('securing', core.securingKg(control.value), false);
  });
  $('cbSettings').addEventListener('change', event => {
    if (event.target.id !== 'cbType') return;
    editConfig('type', event.target.value, true);
    $('cbType').focus();
  });
  $('cbSuggestions').addEventListener('click', event => {
    const id = event.target.closest('[data-suggest]')?.dataset.suggest;
    if (id && changeQuantity(id, 1)) $('cbInventory').focus();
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

  function shareUrl() {
    const link = new URL(location.protocol === 'file:' ? publicBasePageUrl() : basePageUrl());
    link.hash = 'plan=' + encodeURIComponent(JSON.stringify(draftWithDestination()));
    return link.href;
  }
  $('cbShare').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      $('cbStatus').textContent = 'Plan link copied.';
    } catch {
      $('cbStatus').replaceChildren('Share this link ', Object.assign(document.createElement('a'), {
        href: shareUrl(), textContent: 'Open shared plan',
      }));
    }
    $('cbStatus').hidden = false;
  });

  function quoteBody() {
    const destination = $('cbDestination').value.trim();
    if (!destination) {
      $('cbDestination').setCustomValidity('Enter a delivery destination.');
      $('cbDestination').focus();
      $('cbDestination').reportValidity();
      $('cbDestination').setCustomValidity('');
      return '';
    }
    const loaded = shipment.plans.filter(plan => plan.units.length);
    const counts = new Map();
    for (const plan of loaded) {
      for (const unit of plan.units) counts.set(unit.lotId, (counts.get(unit.lotId) ?? 0) + 1);
    }
    const bundleCount = [...counts.values()].reduce((sum, count) => sum + count, 0);
    const pending = shipment.unplaced.reduce((sum, issue) => sum + (issue.count ?? 0), 0);
    const packedKg = loaded.reduce((sum, plan) => sum + plan.kg, 0);
    const area = loaded.reduce((sum, plan) => sum + plan.area, 0);
    const lotSummary = [...counts].slice(0, 3).map(([id, count]) => `${lotLabel(products.get(id))} × ${count}`);
    if (counts.size > 3) lotSummary.push(`+${plural(counts.size - 3, 'more lot')}`);
    return [
      'Hello Lucra Marble, please quote this container plan.',
      `Destination: ${destination}`,
      loaded.length ? `${plural(loaded.length, 'container')} · ${plural(bundleCount, 'bundle')} · ${format.format(area)} m² · approx. ${roundKg(packedKg)}${loaded.some(plan => plan.config.securing == null) ? ' before final securing' : ''}` : '',
      lotSummary.length ? `Lots: ${lotSummary.join(', ')}` : '',
      pending ? `${plural(pending, 'bundle')} pending fit or review.` : '',
      'Open container plan:',
      shareUrl(),
    ].filter(Boolean).join('\n');
  }

  $('cbQuoteEmail').addEventListener('click', () => {
    const body = quoteBody();
    if (!body) return;
    const link = document.createElement('a');
    link.href = `mailto:${lucraQuoteEmail}?subject=Lucra%20Marble%20container%20quote&body=${encodeURIComponent(body)}`;
    link.click();
  });
  $('cbQuoteWhatsApp').addEventListener('click', () => {
    const body = quoteBody();
    if (body) openWhatsApp(body);
  });
  $('cbJumpQuote').addEventListener('click', () => $('cbDestination').focus());
  $('cbDestination').addEventListener('change', saveDraft);
  $('cbBack').addEventListener('click', () => workspace.close());
  workspace.addEventListener('close', () => {
    if (/^#(?:plan=|container(?:-quote)?$)/.test(location.hash)) {
      const url = new URL(location.href);
      url.hash = '';
      history.replaceState(history.state, '', url);
    }
    window.LucraContainerCart.reload();
    if (browseOnClose) {
      browseOnClose = false;
      if (sharedCollectionActive) clearSharedCollection();
      requestAnimationFrame(() => {
        const catalog = $('catalog');
        catalog.focus({ preventScroll: true });
        catalog.scrollIntoView();
      });
    }
  });
  window.LucraContainerBuilder = { open };
})();
