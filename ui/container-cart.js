(() => {
  const core = window.LucraContainerCore;
  const { escape, icon, capacityIcon, automaticContainerTitle, bundleMoveDecision, confirmReservedLot, reservedLabel, bundleEstimates, fitReason, fitDecision, longSlabNote, lotLabel, plural, quantityMarkup, floorDiagram } = window.LucraContainerDisplay;
  const chip = document.querySelector('#cbCartButton');
  if (!chip) return;
  const format = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
  const review = document.createElement('dialog');
  review.className = 'cb-cart-review';
  review.setAttribute('aria-labelledby', 'cbCartTitle');
  review.innerHTML = `
    <header><h2 id="cbCartTitle">Your container plan</h2><button type="button" data-cb-close aria-label="Close container plan">×</button></header>
    <div class="cb-cart-body"></div>
    <div class="cb-cart-actions"><a href="container-builder.html">Edit full plan</a><a class="cb-cart-primary" href="container-builder.html#cbDestination">Request quote</a></div>`;
  const body = review.querySelector('.cb-cart-body');
  window.LucraContainerDisplay.bindDiagram(body);
  const notice = document.createElement('aside');
  notice.className = 'cb-cart-notice';
  notice.setAttribute('popover', 'manual');
  notice.hidden = true;
  const live = document.createElement('p');
  live.className = 'cb-sr-only';
  live.role = 'status';
  document.body.append(review, notice, live);
  let records;
  let products = new Map();
  let state = load();
  let shipment;
  let suggestedMove;
  let active = 0;
  let noticeTimer;
  let undo;
  let noticeAnchor;

  function load(fallback) {
    try { return core.restoreDraft(localStorage.getItem(core.draftKey)); }
    catch { return fallback ?? core.restoreDraft(); }
  }
  function persist(nextShipment = core.planShipment(state, products)) {
    core.rememberPlacements(state, nextShipment.plans);
    try { localStorage.setItem(core.draftKey, JSON.stringify(state)); } catch {}
    return nextShipment;
  }
  const qty = id => core.quantity(state, id, products.get(id));
  const packingMessage = 'This lot needs a bundle estimate before it can be added to a container plan.';

  function lotControl(id, lot, detail) {
    const hasBundles = lot.units.length > 0;
    if (hasBundles && !core.needsReservedConfirmation(state, id, lot)) {
      return quantityMarkup(qty(id), lot.units.length, lotLabel(lot), lot.reserved, !lot.units[0].length, detail);
    }
    const title = hasBundles ? 'Reserved lot' : 'Packing details needed';
    const label = hasBundles ? 'Review availability before adding to a container' : packingMessage;
    const action = hasBundles ? 'Add to container' : 'Packing details';
    return `<button type="button" class="cb-quick-add cb-lot-status${lot.reserved ? ' cb-lot-reserved' : ''}" data-cb-status
      aria-label="${escape(`${detail ? `${action}. ` : ''}${lotLabel(lot)}. ${title}. ${label}`)}" title="${escape(title)}">
      ${icon}${detail ? `<span>${action}</span>` : ''}<span aria-hidden="true">${hasBundles ? '!' : '?'}</span></button>`;
  }

  function markup(id, { detail = false } = {}) {
    const lot = products.get(id);
    if (!lot) return '';
    return `<div class="cb-card-control" data-cb-id="${escape(id)}"${detail ? ' data-cb-detail' : ''}>${lotControl(id, lot, detail)}</div>`;
  }

  function syncControls(changedId) {
    for (const control of document.querySelectorAll('[data-cb-id]')) {
      const id = control.dataset.cbId;
      if (changedId && id !== changedId) continue;
      const lot = products.get(id);
      control.innerHTML = lot ? lotControl(id, lot, control.hasAttribute('data-cb-detail')) : '';
    }
    chip.hidden = !state.lots.length;
    if (chip.hidden && review.open) review.close();
  }

  function refreshPlan(changedId, entering = [], nextShipment = core.planSavedShipment(state, products)) {
    shipment = nextShipment;
    window.LucraContainerDisplay.assignLotColors(shipment);
    suggestedMove = core.findBundleMove(shipment.plans);
    active = Math.min(active, shipment.plans.length - 1);
    const { fill, bundleSpaces } = core.spaceUsage(shipment.plans);
    const needsReview = shipment.unplaced.length > 0 || state.lots.some(item => products.get(item.id)?.reserved);
    const count = shipment.plans.length;
    chip.innerHTML = capacityIcon(fill, count, needsReview, suggestedMove);
    const summary = `${count} planned ${count === 1 ? 'container' : 'containers'}, ${Math.round(fill * 100)}% ${bundleSpaces ? 'of 20 ft bundle spaces used' : 'floor used'}${needsReview ? ', selections need review' : ''}${suggestedMove ? ', bundles can move to an earlier container' : ''}`;
    chip.setAttribute('aria-label', `Open container plan, ${summary}`);
    chip.title = summary;
    syncControls(changedId);
    if (review.open) renderReview(entering);
  }

  function setInventory(next) {
    if (records === next) return;
    records = next;
    products = core.indexLots(records);
    refreshPlan();
  }

  function renderReview(entering = []) {
    const plan = shipment.plans[active];
    const { fill, bundleSpaces } = core.spaceUsage([plan]);
    const placed = shipment.used.reduce((count, item) => count + item.units.length, 0);
    const outstanding = shipment.unplaced.reduce((count, issue) => count + (issue.count ?? 0), 0);
    const otherIssues = shipment.unplaced.filter(issue => issue.reason !== 'Awaiting a fit decision');
    const lengthNote = longSlabNote(plan);
    const remaining = plan.limit - plan.kg;
    body.innerHTML = `${shipment.plans.length > 1 ? `<div class="cb-cart-tabs" aria-label="Containers">${shipment.plans.map((item, i) =>
      `<button type="button" data-cb-container="${i}" aria-pressed="${active === i}">Container ${i + 1} · ${item.config.type} ft</button>`).join('')}</div>` : ''}
      <p class="cb-cart-status" tabindex="-1"><strong>${shipment.plans.length > 1 ? 'Shipment · ' : ''}${outstanding ? `${placed} of ${placed + outstanding} bundles` : plural(placed, 'bundle')} placed</strong>
        <span>${remaining < -1e-8 ? `${format.format(Math.ceil(-remaining - 1e-8))} kg over payload` : `${format.format(Math.floor(remaining + 1e-8))} kg remaining`}${plan.config.securing == null ? ' before securing' : ''}</span></p>
      ${bundleMoveDecision(suggestedMove)}${fitDecision(shipment, products)}
      ${floorDiagram(plan.spec, plan.layout, products, entering, 'Cart')}
      <p class="cb-cart-totals"><strong>${bundleSpaces ? `${plan.units.length} / ${bundleSpaces} bundles · ${Math.round(fill * 100)}%` : `${Math.round(fill * 100)}% floor used`}</strong><span>${format.format(Math.ceil(plan.kg - 1e-8))} kg · ${Math.round(plan.kg / plan.limit * 100)}% payload</span></p>
      ${lengthNote ? `<p class="cb-overflow-note">${escape(lengthNote)}</p>` : ''}
      <div class="cb-cart-line-head"><strong>Container ${active + 1}</strong><span>${plural(plan.units.reduce((sum, unit) => sum + unit.slabs, 0), 'slab')} · ${plan.area.toLocaleString('en-GB', { maximumFractionDigits: 1 })} m²</span></div>
      <ul class="cb-cart-lines">${[...new Set(plan.units.map(unit => unit.lotId))].map(id => {
        const lot = products.get(id);
        const units = plan.units.filter(unit => unit.lotId === id);
        return `<li><div class="cb-cart-line-head"><span><i class="cb-lot-color" style="background:${window.LucraContainerDisplay.lotColor(id)}"></i>${escape(lotLabel(lot))}</span><strong>${units.length}</strong></div>
          ${lot?.reserved ? reservedLabel : ''}${bundleEstimates(units)}</li>`;
      }).join('')}</ul>
      ${otherIssues.length ? `<div class="cb-review-issues">Other selections need review.<ul>${[...new Set(otherIssues.map(issue =>
        `<li>${escape(lotLabel(products.get(issue.lotId)))} · ${escape(issue.reason)}</li>`))].join('')}</ul></div>` : ''}
      <p class="cb-cart-caption">Estimated bundles · subject to stock and logistics confirmation.</p>`;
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
    const gallery = notice.closest('dialog');
    const header = gallery?.querySelector('.preview-product-toolbar') ?? chip.closest('.site-header');
    const nav = gallery ? null : document.querySelector('.preview-nav');
    const top = Math.max(12, (header?.getBoundingClientRect().bottom ?? 0) + 8);
    const bottom = nav?.getClientRects().length ? nav.getBoundingClientRect().top - 8 : viewportHeight - 12;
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
    (control?.closest('#productDialog[open]') ?? document.body).append(notice);
    noticeAnchor = control;
    notice.hidden = false;
    positionNotice();
    notice.showPopover?.();
    noticeTimer = setTimeout(hideNotice, duration);
  }

  function showPackingStatus(control, lot) {
    hideNotice();
    live.textContent = `${lotLabel(lot)}. Packing details needed. ${packingMessage}`;
    notice.innerHTML = `<div class="cb-cart-notice-head"><div><strong>Packing details needed</strong>
      <p>${escape(lotLabel(lot))}</p></div></div><p class="cb-notice-explanation">${packingMessage}</p>`;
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
    const title = containersAdded > 0 ? automaticContainerTitle(previous.plans.length + 1, containersAdded) :
      removing ? 'Bundle removed' : placement ? `Added to container ${number + 1}` : waiting ? 'Bundle waiting for space' : 'Added for review';
    const issue = shipment.unplaced.find(item => item.lotId === id);
    const newZipper = placement?.layout.zipper && !previous.plans[number]?.layout.zipper;
    const lot = products.get(id);
    const explanation = [
      containersAdded > 0 ? 'The existing load reached a packing limit.' : '',
      containersAdded < 0 ? `${plural(-containersAdded, 'empty container')} removed.` :
        removing && suggestedMove ? 'Open the container plan to review the suggested bundle move.' : '',
      waiting ? `${fitReason(waiting.issues[0])}${waiting.alternative ? ` ${plural(waiting.alternative.slabs, 'slab')} can fit.` : ''}` :
        !removing && newZipper ? 'Bundles staggered in a zipper layout.' : !removing && !placement ?
          (issue?.reason === 'Slab length unavailable' ? 'Slab dimensions are needed to place this bundle.' : issue?.reason) : '',
      waiting && !waiting.canAddContainer && waiting.nextIssues.length ?
        `New ${waiting.nextType} ft container · ${fitReason(waiting.nextIssues[0])}` : '',
      !removing && lot.reserved ? 'Reserved · availability unconfirmed.' : '',
    ].filter(Boolean).join(' ');
    live.textContent = `${title}. ${lotLabel(products.get(id))}. ${after} selected.${explanation ? ' ' + explanation : ''}`;
    notice.innerHTML = `<div class="cb-cart-notice-head"><div><strong>${title}</strong><p>${escape(lotLabel(products.get(id)))}</p></div>
      <button type="button" data-cb-undo>Undo</button></div>
      ${explanation ? `<p class="cb-notice-explanation">${escape(explanation)}</p>` : ''}
      ${waiting?.alternative ? '<button type="button" data-cb-review>Review fit options</button>' : ''}
      ${diagramPlan ? floorDiagram(diagramPlan.spec, diagramPlan.layout, products, removing ? [] : [bundleKey], 'Notice',
        removing && containersAdded === 0 ? [bundleKey] : []) : ''}`;
    revealNotice(control, explanation ? 6500 : 4200);
  }
  function change(id, requested, { control, delta, includeReserved = false, restoredAdjustments } = {}) {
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
    if (!core.setQuantity(state, id, lot, next, includeReserved)) return;
    if (restoredAdjustments?.length) {
      const item = state.lots.find(lot => lot.id === id);
      item.adjustments = [...(item.adjustments ?? []), ...restoredAdjustments.filter(entry => entry.slot > before)];
    }
    const after = qty(id);
    const entering = Array.from({ length: Math.max(0, after - before) }, (_, i) => id + ':' + (before + i + 1));
    const previousCount = state.containers.length;
    const nextShipment = core.planAfterBundleChange(state, products, { entering, removing: after < before });
    if (state.containers.length !== previousCount) active = state.containers.length - 1;
    refreshPlan(id, [], persist(nextShipment));
    if (control) {
      const selector = after ? '[data-cb-quantity="' + (delta > 0 && after < lot.units.length ? '1' : '-1') + '"]' : '[data-cb-quantity="1"], [data-cb-status]';
      control.querySelector(selector)?.focus({ preventScroll: true });
      if (before !== after) showNotice(id, before, after, previous, {
        previousSelection, previousDraft, appliedDraft: JSON.stringify(core.restoreDraft(JSON.stringify(state))),
      }, control);
      else if (confirmingExisting) live.textContent = `${lotLabel(lot)} included. Availability unconfirmed.`;
    }
  }

  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-cb-quantity], [data-cb-status]');
    const control = button?.closest('[data-cb-id]');
    if (!control || button.getAttribute('aria-disabled') === 'true') return;
    const id = control.dataset.cbId;
    if (button.hasAttribute('data-cb-status')) {
      const lot = products.get(id);
      if (!lot) return;
      if (!lot.units.length) showPackingStatus(control, lot);
      else {
        hideNotice();
        if (await confirmReservedLot(lot)) change(id, null, { control, delta: 1, includeReserved: true });
      }
      return;
    }
    change(id, null, { control, delta: Number(button.dataset.cbQuantity) });
  });
  notice.addEventListener('click', event => {
    if (event.target.closest('[data-cb-review]')) {
      openReview();
      return;
    }
    if (!event.target.closest('[data-cb-undo]') || !undo) return;
    const { id, before, after, previousSelection, previousDraft, appliedDraft } = undo;
    const latest = load(state);
    if (JSON.stringify(latest) === appliedDraft) {
      state = core.restoreDraft(previousDraft);
      refreshPlan(id, [], persist());
      live.textContent = 'Bundle quantity and container plan restored.';
    } else if (core.quantity(latest, id, products.get(id)) === after) {
      change(id, before, {
        includeReserved: previousSelection.includeReserved,
        restoredAdjustments: before > after ? previousSelection.adjustments : null,
      });
      live.textContent = 'Bundle quantity restored.';
    }
    hideNotice();
    const control = [...document.querySelectorAll('[data-cb-id]')].find(item => item.dataset.cbId === id && item.getClientRects().length && (!document.querySelector('dialog[open]') || item.closest('dialog[open]')));
    (control?.querySelector('button') ?? chip).focus({ preventScroll: true });
  });
  function openReview() {
    if (!shipment || !state.lots.length) return;
    hideNotice();
    renderReview();
    review.showModal();
  }
  chip.addEventListener('click', openReview);
  review.addEventListener('click', event => {
    if (event.target.closest('[data-cb-close]')) return review.close();
    if (event.target === review) {
      const bounds = review.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) review.close();
      return;
    }
    const action = event.target.closest('[data-cb-fit]')?.dataset.cbFit;
    if (action) {
      state = load(state);
      shipment = core.planSavedShipment(state, products);
      core.rememberPlacements(state, shipment.plans);
      const waiting = shipment.waiting[0];
      if (action === 'move') {
        const move = core.findBundleMove(shipment.plans);
        if (!move) {
          refreshPlan();
          return;
        }
        const config = shipment.plans[move.to].config;
        const next = core.moveBundles(state, products, shipment, move);
        const removed = shipment.plans.length - next.plans.length;
        active = Math.max(0, next.plans.findIndex(plan => plan.config === config));
        refreshPlan(null, move.units.map(unit => unit.lotId + ':' + unit.number), persist(next));
        const moveStatus = body.querySelector('.cb-cart-status');
        const feedback = document.createElement('p');
        feedback.className = 'cb-cart-feedback';
        feedback.setAttribute('role', 'status');
        feedback.textContent = `${plural(move.units.length, 'bundle')} moved${removed ? `. ${plural(removed, 'empty container')} removed` : ''}.`;
        moveStatus.after(feedback);
        moveStatus.focus();
      } else if (action === 'add-container' && waiting?.canAddContainer && state.containers.length < 100) {
        active = state.containers.push(core.nextContainerConfig(state)) - 1;
        refreshPlan(null, [], persist());
        body.querySelector('[aria-pressed="true"]')?.focus();
      } else if (action === 'resize' && core.applyFitAlternative(state, waiting)) {
        const { container, slot } = waiting.alternative;
        active = container;
        refreshPlan(waiting.unit.lotId, [waiting.unit.lotId + ':' + slot], persist());
        body.querySelector('.cb-cart-status').focus();
      } else {
        refreshPlan();
      }
      return;
    }
    const button = event.target.closest('[data-cb-container]');
    if (!button) return;
    active = Number(button.dataset.cbContainer);
    renderReview();
    body.querySelector('[aria-pressed="true"]').focus();
  });
  function reload() {
    state = load(state);
    if (records) refreshPlan();
  }
  window.addEventListener('storage', event => { if (event.key === core.draftKey) reload(); });
  window.addEventListener('pageshow', event => { if (event.persisted) reload(); });
  window.addEventListener('scroll', positionNotice, { capture: true, passive: true });
  window.addEventListener('resize', positionNotice);

  window.LucraContainerCart = { setInventory, markup };
})();
