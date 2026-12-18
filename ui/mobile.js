/* Presentation-only adapter. All inventory actions stay in the original app.js. */
(() => {
  const phone = matchMedia('(max-width:720px)');
  const mobile = matchMedia('(max-width:1024px)');
  const $ = selector => document.querySelector(selector);
  if (!$('#productGrid') || !$('#previewFilters')) return;
  const heartIcon = '<svg class="preview-heart" viewBox="0 0 24 22" aria-hidden="true" focusable="false"><path d="M12 19.5 3.3 11.2C-1.2 6.8 5.2-.8 12 5.6 18.8-.8 25.2 6.8 20.7 11.2Z" /></svg>';
  const navHeart = $('#previewList > span');
  if (navHeart.firstChild?.nodeType === Node.TEXT_NODE) navHeart.firstChild.remove();
  navHeart.insertAdjacentHTML('afterbegin', heartIcon);
  const filterSheet = $('#previewFilters');
  const listSheet = $('#previewListDialog');
  const desktopList = $('#desktopMyList');
  const containerNav = $('#cbCartButton');
  const mobileNav = $('.preview-nav');
  const containerNavSlot = document.createComment('desktop container navigation position');
  containerNav.before(containerNavSlot);
  const desktopListCount = $('#desktopListCount');
  const viewControls = $('#catalogueViewControls');
  const sortLabel = $('#sortSelect').closest('label');
  const density = $('#catalogView');
  const sortSlot = document.createComment('inventory sort position');
  const densitySlot = document.createComment('inventory density position');
  sortLabel.before(sortSlot);
  density.before(densitySlot);
  function arrangeViewControls() {
    const customer = !document.body.classList.contains('sales-mode');
    const sortParent = customer && !filterSheet.open ? viewControls : sortSlot.parentElement;
    if (sortLabel.parentElement !== sortParent) {
      if (sortParent === viewControls) viewControls.prepend(sortLabel);
      else sortSlot.after(sortLabel);
    }
    const densityParent = customer && !mobile.matches ? viewControls : densitySlot.parentElement;
    if (density.parentElement !== densityParent) {
      if (densityParent === viewControls) viewControls.append(density);
      else densitySlot.after(density);
    }
  }
  const filterPanel = $('#advancedFilters');
  // These data-quality filters are omitted from the customer preview.
  ['#packingFilter', '#mediaFilter'].forEach(selector => {
    const control = $(selector);
    control.value = 'all';
    control.closest('label').classList.add('preview-omitted-filter');
  });
  const selectionPanel = $('#presentationCollection');
  const headerActions = $('.header-actions');
  const staff = document.createElement('div');
  staff.className = 'preview-footer-staff';
  $('footer').append(staff);
  staff.append(headerActions);
  const salesActions = document.createElement('div');
  salesActions.className = 'preview-sales-actions';
  $('#salesDashboard .sales-dashboard-head').after(salesActions);
  function updateStaffAccess() {
    const sales = document.body.classList.contains('sales-mode');
    (sales ? salesActions : staff).append(headerActions);
    staff.hidden = sales;
    salesActions.hidden = !sales;
    const label = sales ? 'Back to inventory' : salesUnlocked ? 'Sales dashboard' : 'Staff sign-in';
    $('#modeLabel').textContent = label;
    $('#modeSwitch').setAttribute('aria-label', label);
  }
  const originalSalesMode = setSalesMode;
  setSalesMode = function(...args) {
    const wasSales = document.body.classList.contains('sales-mode');
    const result = originalSalesMode(...args);
    updateStaffAccess();
    arrangeViewControls();
    if (wasSales !== document.body.classList.contains('sales-mode')) requestAnimationFrame(() => {
      const target = $(document.body.classList.contains('sales-mode') ? '#salesDashboard' : '#catalog');
      target.setAttribute('tabindex', '-1');
      target.scrollIntoView({block:'start', behavior:'instant'});
      target.focus({preventScroll:true});
    });
    return result;
  };
  const originalSalesSession = applySalesSession;
  applySalesSession = function(...args) { const result = originalSalesSession(...args); updateStaffAccess(); return result; };
  updateStaffAccess();
  let headerFrame;
  function updateHeader() {
    headerFrame = null;
    if (!mobile.matches) return;
    const compact = document.body.classList.contains('preview-header-compact');
    document.body.classList.toggle('preview-header-compact', compact ? window.scrollY > 20 : window.scrollY > 120);
  }
  mobile.addEventListener('change', updateHeader);
  window.addEventListener('scroll', () => { if (!headerFrame) headerFrame = requestAnimationFrame(updateHeader); }, {passive:true});
  updateHeader();
  const filterToggle = $('#advancedFiltersToggle');
  const filterCount = document.createElement('small');
  filterCount.className = 'preview-filter-count';
  filterCount.setAttribute('aria-hidden', 'true');
  filterToggle.prepend(filterCount);
  const searchRow = document.createElement('div');
  searchRow.className = 'preview-search-row';
  const slots = new Map();
  const statuses = $('#inventoryFilters');
  const visibleOnPhone = new Set(['search','material-category']);
  const quickFilters = new Set([...visibleOnPhone,'status','sort']);
  const statusSection = document.createElement('section');
  statusSection.className = 'preview-sheet-status';
  statusSection.innerHTML = '<h3>Availability</h3>';
  $('#previewFilterBody').append(statusSection);
  let lastFocus;

  // Move the original controls, never clone them or replace their event handlers.
  function moveTo(node, target) {
    if (!slots.has(node)) {
      const marker = document.createComment('preview: original position');
      node.before(marker);
      slots.set(node, marker);
    }
    target.append(node);
  }
  function restore(node) {
    const marker = slots.get(node);
    if (marker) marker.after(node);
  }
  function closeSheets() {
    [filterSheet, listSheet].forEach(sheet => {
      if (sheet.open) sheet.close();
    });
  }
  function openSheet(sheet) {
    closeSheets();
    lastFocus = sheet === filterSheet ? filterToggle :
      document.activeElement?.matches('.preview-list-review, #desktopMyList, #previewList') ? document.activeElement :
      mobile.matches ? $('#previewList') : desktopList;
    if (sheet === filterSheet) {
      moveTo(statuses, statusSection);
      moveTo(filterPanel, $('#previewFilterBody'));
      filterToggle.setAttribute('aria-expanded', 'true');
    }
    if (sheet === listSheet) {
      moveTo(selectionPanel, $('#previewListBody'));
      const review = selectionPanel.querySelector('.collection-review');
      if (review) review.open = true;
    }
    sheet.showModal();
    arrangeViewControls();
    update();
  }
  [filterSheet, listSheet].forEach(sheet => {
    sheet.querySelector('[data-preview-close]').addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', event => {
      if (event.target !== sheet) return;
      const bounds = sheet.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) sheet.close();
    });
    sheet.addEventListener('close', () => {
      if (sheet.open) return;
      if (sheet === filterSheet) {
        // A queued close event may run after staff view has taken ownership.
        if (!document.body.classList.contains('sales-mode')) {
          restore(statuses);
          restore(filterPanel);
        }
        document.body.classList.remove('filters-open');
        filterToggle.setAttribute('aria-expanded', 'false');
      }
      if (sheet === listSheet) restore(selectionPanel);
      arrangeViewControls();
      update();
      if (!document.querySelector('dialog[open]')) lastFocus?.focus({preventScroll:true});
    });
  });
  filterToggle.addEventListener('click', event => {
    if (!mobile.matches) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    openSheet(filterSheet);
  }, true);
  $('#previewApply').addEventListener('click', () => filterSheet.close());
  $('#previewReset').addEventListener('click', () => {
    resetAllFilters();
    filterToggle.setAttribute('aria-expanded', 'true');
    update();
  });
  $('#previewExplore').addEventListener('click', () => {
    closeSheets();
    $('#catalog').scrollIntoView();
    $('#catalog').focus({preventScroll:true});
  });
  $('#previewSearch').addEventListener('click', () => {
    closeSheets();
    const input = $(document.body.classList.contains('sales-mode') ? '#salesSearchInput' : '#searchInput');
    input.focus({preventScroll:true});
    input.scrollIntoView({block:'nearest', behavior:'instant'});
  });
  $('#previewList').addEventListener('click', () => {
    if (document.body.classList.contains('sales-mode')) {
      $('.sales-tools').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      $('#shortlistSelect')?.focus({preventScroll:true});
    } else openSheet(listSheet);
  });

  desktopList.addEventListener('click', () => openSheet(listSheet));

  const controls = $('.controls');
  const controlsSlot = document.createComment('desktop search and categories');
  controls.before(controlsSlot);
  function arrangeSearch() {
    if (phone.matches) $('.catalog-head').before(controls);
    else controlsSlot.after(controls);
  }
  phone.addEventListener('change', () => { arrangeSearch(); update(); });

  function arrange() {
    closeSheets();
    arrangeViewControls();
    if (mobile.matches && containerNav.parentElement !== mobileNav) mobileNav.append(containerNav);
    if (!mobile.matches && containerNav.parentElement === mobileNav) containerNavSlot.after(containerNav);
    if (mobile.matches) {
      controls.prepend(searchRow);
      moveTo($('.search'), searchRow);
      moveTo(filterToggle, searchRow);
    } else {
      restore($('.search'));
      restore(filterToggle);
      searchRow.remove();
    }
    update();
  }
  mobile.addEventListener('change', arrange);
  filterToggle.setAttribute('aria-haspopup', 'dialog');
  filterToggle.setAttribute('aria-controls', 'previewFilters');
  filterToggle.setAttribute('aria-label', 'Open inventory filters');

  const saveBar = document.createElement('div');
  const productToolbar = document.createElement('div');
  productToolbar.className = 'preview-product-toolbar';
  productToolbar.setAttribute('role', 'group');
  productToolbar.setAttribute('aria-label', 'Lot gallery controls');
  $('#productDialog').prepend(productToolbar);
  saveBar.className = 'preview-product-save';
  saveBar.setAttribute('role', 'group');
  saveBar.setAttribute('aria-label', 'Lot purchasing actions');
  $('#productDialog').append(saveBar);
  const gallerySaveButton = $('#gallerySave');
  const galleryActions = [gallerySaveButton, $('#whatsappProduct'), $('#requestQuote')];

  function setText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }
  function update() {
    const productDialog = $('#productDialog');
    $('#previewExplore').toggleAttribute('aria-current', !listSheet.open);
    if (!listSheet.open) $('#previewExplore').setAttribute('aria-current', 'page');
    if (listSheet.open) $('#previewList').setAttribute('aria-current', 'page');
    else $('#previewList').removeAttribute('aria-current');
    const toolbarControls = [$('#dialogClose'), $('#productDialog .gallery-tools')];
    if (mobile.matches && !productDialog.classList.contains('gallery-focus')) {
      toolbarControls.forEach(node => {
        if (node.parentElement !== productToolbar) moveTo(node, productToolbar);
      });
    } else toolbarControls.forEach(restore);
    const total = presentationSelection.size;
    const sales = document.body.classList.contains('sales-mode');
    const badge = $('#previewListCount');
    setText(badge, String(sales ? shortlist.size : total));
    badge.hidden = Number(badge.textContent) === 0;
    $('#previewList').classList.toggle('preview-has-saved', Number(badge.textContent) > 0);
    $('#previewList').setAttribute('aria-label', `${t('myListNav')} · ${countLabel(Number(badge.textContent),'bundleSingular','bundles')}`);
    $('#previewListEmpty').hidden = total > 0;
    $('#previewList').hidden = sharedCollectionActive;
    desktopList.hidden = sharedCollectionActive;
    setText(desktopListCount, String(total));
    setText($('#desktopListSummary'),countLabel(total,'bundleSingular','bundles'));
    setText($('#previewApply'), `Show ${$('#resultCount').dataset.lotCount || 'lots'}`);
    const visible = phone.matches ? visibleOnPhone : quickFilters;
    const count = activeFilterEntries().filter(entry => !visible.has(entry.key)).length;
    setText(filterCount, String(count));
    filterCount.hidden = count === 0;
    if (mobile.matches) {
      filterToggle.setAttribute('aria-haspopup', 'dialog');
      filterToggle.setAttribute('aria-controls', 'previewFilters');
    } else {
      filterToggle.removeAttribute('aria-haspopup');
      filterToggle.setAttribute('aria-controls', 'advancedFilters');
    }
    const filterLabel = filterToggle.querySelector('[data-i18n]').textContent;
    filterToggle.setAttribute('aria-label', count ? `${filterLabel} · ${count} active` : filterLabel);
    saveBar.hidden = !mobile.matches || sales;
    if (mobile.matches && !sales) {
      for (const action of galleryActions) {
        if (action.parentElement !== saveBar) moveTo(action, saveBar);
      }
      const lotActions = productDialog.querySelector('.lot-actions');
      const titleRow = productDialog.querySelector('.dialog-title-row');
      if (lotActions.previousElementSibling !== titleRow) {
        moveTo(lotActions, titleRow.parentElement);
        titleRow.after(lotActions);
      }
    } else {
      galleryActions.forEach(restore);
      restore(productDialog.querySelector('.lot-actions'));
    }
    if (currentProduct) {
      $('#bundleLines').classList.toggle('preview-empty-section', !currentProduct.lines?.length && !currentProduct.packingList);
    }
  }
  function decorateCard(card) {
    const button = card.querySelector('.card-collection-toggle');
    if (button) {
      if (!button.firstElementChild.querySelector('.preview-heart')) button.firstElementChild.innerHTML = heartIcon;
      button.title = button.getAttribute('aria-pressed') === 'true' ? 'Saved to My List · Remove' : 'Add to My List';
    }
    const product = cardProducts.get(card);
    if (!product) return;
    const images = catalogSlabImages(product);
    if (images.length < 2) return;
    let position = card.querySelector('.preview-photo-position');
    if (!position) {
      position = document.createElement('span');
      position.className = 'preview-photo-position';
      position.setAttribute('aria-live', 'polite');
      card.querySelector('.card-image').append(position);
    }
    const number = catalogImageIndex(product, images) + 1;
    setText(position, phone.matches ? `${number} / ${images.length}` : `Photo ${number} of ${images.length}`);
  }
  // A photo swipe, quantity change or favourite should never rescan the entire grid.
  $('#productGrid').addEventListener('catalogue-cards', event => event.detail.forEach(decorateCard));
  $('#productGrid').addEventListener('catalogue-photo', event => decorateCard(event.detail));
  phone.addEventListener('change', () => catalogCards.forEach(decorateCard));
  const controlsObserver = new MutationObserver(update);
  ['#resultCount', '#dialogName', '#presentationCollectionTitle'].forEach(selector => {
    controlsObserver.observe($(selector), {childList:true});
  });
  if (document.body) new MutationObserver(update).observe(document.body, {attributes:true,attributeFilter:['class']});
  new MutationObserver(update).observe($('#productDialog'), {attributes:true,attributeFilter:['class']});

  const viewport = window.visualViewport;
  let focusHeight = window.innerHeight;
  let focusWidth = window.innerWidth;
  function updateKeyboardBounds() {
    if (!viewport) return;
    const body = document.body;
    const focus = document.activeElement;
    const editing = focus?.matches('input:not([type="checkbox"],[type="radio"],[type="button"]), textarea');
    const height = focusWidth === window.innerWidth ? Math.max(focusHeight, window.innerHeight) : window.innerHeight;
    const keyboard = mobile.matches && viewport.scale === 1 && height - viewport.height > 100 &&
      (editing || body.classList.contains('mobile-keyboard-open'));
    body.classList.toggle('mobile-keyboard-open', keyboard);
    if (keyboard) {
      body.style.setProperty('--mobile-visual-height', `${Math.round(viewport.height)}px`);
      body.style.setProperty('--mobile-visual-top', `${Math.round(Math.max(0, viewport.offsetTop))}px`);
    }
  }
  document.addEventListener('focusin', () => {
    if (!document.body.classList.contains('mobile-keyboard-open')) {
      focusHeight = window.innerHeight;
      focusWidth = window.innerWidth;
    }
    updateKeyboardBounds();
  });
  viewport?.addEventListener('resize', updateKeyboardBounds);
  viewport?.addEventListener('scroll', updateKeyboardBounds);
  mobile.addEventListener('change', updateKeyboardBounds);

  // Card swipes reuse the existing catalogue photo navigation.
  let swipe;
  let suppressClickUntil = 0;
  const gridNode = $('#productGrid');
  let browseReturn, openingCard;
  const galleryResume = new Map();
  const photoKey = photo => photo?.fileId || photo?.src || null;
  function rememberCard(event) {
    const card = event.target.closest('.card');
    if (!card || event.target.closest('button') || (event.type === 'keydown' && !['Enter', ' '].includes(event.key))) return;
    openingCard = card;
    setTimeout(() => {if (openingCard === card) openingCard = null;}, 0);
  }
  gridNode.addEventListener('click', rememberCard, true);
  gridNode.addEventListener('keydown', rememberCard, true);
  function rememberGalleryPhoto() {
    if (!currentProduct) return;
    const key = productKey(currentProduct);
    const existing = galleryResume.get(key);
    galleryResume.set(key, {
      cardPhoto:existing?.cardPhoto ?? photoKey(catalogCardImage(currentProduct)),
      galleryPhoto:photoKey(currentProduct.images?.[imageIndex]),
    });
  }
  const originalOpenProduct = openProduct;
  openProduct = id => {
    const wasOpen = $('#productDialog').open;
    if (wasOpen) rememberGalleryPhoto();
    const product = products.find(item => productKey(item) === id);
    const cardPhoto = product && photoKey(catalogCardImage(product));
    const previousPhoto = galleryResume.get(id);
    const origin = document.activeElement;
    const triggerCard = openingCard || origin?.closest('#productGrid .card');
    const card = triggerCard?.dataset.productId === id ? triggerCard : null;
    openingCard = null;
    const position = {key:id, card:Boolean(card), cardTop:card?.getBoundingClientRect().top, top:window.scrollY, left:window.scrollX, origin, panel:origin?.closest('dialog'), reviewKey:origin?.closest('[data-preview-review]')?.dataset.previewReview};
    originalOpenProduct(id);
    if (!$('#productDialog').open || !currentProduct || productKey(currentProduct) !== id) return;
    if (!wasOpen) browseReturn = position;
    // A newly chosen card photo takes priority over the previous gallery visit.
    if (previousPhoto?.cardPhoto === cardPhoto) {
      const index = currentProduct.images.findIndex(photo => photoKey(photo) === previousPhoto.galleryPhoto);
      if (index >= 0 && index !== imageIndex) {imageIndex = index; updateGallery();}
    }
    galleryResume.set(id, {cardPhoto, galleryPhoto:photoKey(currentProduct.images?.[imageIndex])});
  };
  $('#productDialog').addEventListener('close', () => {
    rememberGalleryPhoto();
    if (!browseReturn) return;
    const previous = browseReturn;
    browseReturn = null;
    requestAnimationFrame(() => {
      const card = previous.card ? [...gridNode.querySelectorAll('.card')].find(item => item.dataset.productId === previous.key) : null;
      const origin = previous.origin?.isConnected && previous.origin !== document.body && previous.origin !== document.documentElement ? previous.origin : null;
      const review = previous.reviewKey && [...document.querySelectorAll('[data-preview-review]')].find(row => row.dataset.previewReview === previous.reviewKey);
      const panelFallback = previous.panel?.open && previous.panel.querySelector('[data-preview-close], .dialog-close');
      const target = card?.querySelector('.card-product-link') || origin || review?.querySelector('.preview-review-photo') || panelFallback || $('#searchInput');
      target?.focus({preventScroll:true});
      // Anchor to the same card even when saving or resizing has changed the grid.
      const top = card ? window.scrollY + card.getBoundingClientRect().top - Math.min(previous.cardTop, window.innerHeight - 120) : previous.top;
      window.scrollTo({top, left:previous.left, behavior:'instant'});
    });
  });
  const toast = document.createElement('div');
  toast.className = 'preview-list-toast';
  toast.setAttribute('popover', 'manual');
  toast.innerHTML = '<span role="status" aria-live="polite"></span><button type="button">Undo</button>';
  document.body.append(toast);
  let toastTimer, undoSelection;
  function notifySelection(key) {
    const selected = presentationSelection.has(key);
    undoSelection = {key, selected:!selected};
    const product = products.find(item => productKey(item) === key);
    const name = product?.name || 'Lot';
    setText(toast.querySelector('span'), `${name} ${selected ? 'added to' : 'removed from'} My List`);
    const host = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
    if (toast.parentElement !== host) {
      if (toast.matches(':popover-open')) toast.hidePopover();
      host.append(toast);
    }
    toast.showPopover();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {toast.hidePopover(); undoSelection = null;}, 6000);
  }
  toast.querySelector('button').addEventListener('click', () => {
    if (!undoSelection) return;
    originalToggleSelection(undoSelection.key, undoSelection.selected);
    update();
    clearTimeout(toastTimer);
    toast.hidePopover();
    undoSelection = null;
  });
  document.addEventListener('close', event => {
    if (!event.target.matches?.('dialog') || !event.target.contains(toast)) return;
    if (toast.matches(':popover-open')) toast.hidePopover();
    ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(toast);
    if (undoSelection) toast.showPopover();
  }, true);
  const originalToggleSelection = togglePresentationSelection;
  togglePresentationSelection = (key, selected) => {
    const changed = presentationSelection.has(key) !== selected;
    originalToggleSelection(key, selected);
    // Shared list Undo handles removals/clearing; retain the existing add notification.
    if (changed && selected && !window.LucraListUndoHasPending?.()) notifySelection(key);
    else if (changed) {clearTimeout(toastTimer);if(toast.matches(':popover-open'))toast.hidePopover();undoSelection=null;}
  };
  gridNode.addEventListener('pointerdown', event => {
    if (!mobile.matches || event.pointerType === 'mouse' || event.target.closest('button')) return;
    const card = event.target.closest('.card');
    const image = card?.querySelector('.card-image');
    const bounds = image?.getBoundingClientRect();
    // The stretched lot link can receive a touch that starts on the photo.
    if (bounds && event.clientX >= bounds.left && event.clientX <= bounds.right &&
        event.clientY >= bounds.top && event.clientY <= bounds.bottom) {
      swipe = {image, x:event.clientX, y:event.clientY, id:event.pointerId};
    }
  });
  gridNode.addEventListener('pointerup', event => {
    if (!swipe || swipe.id !== event.pointerId) return;
    const start = swipe;
    swipe = null;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const card = start.image.closest('.card');
    const product = products.find(item => productKey(item) === card.dataset.productId);
    if (product && catalogSlabImages(product).length > 1) {
      updateCatalogCardImage(card, product, dx < 0 ? 1 : -1);
      suppressClickUntil = performance.now() + 500;
    }
  });
  gridNode.addEventListener('pointercancel', () => {swipe = null;});
  gridNode.addEventListener('click', event => {
    if (performance.now() < suppressClickUntil && !event.target.closest('button')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  $('#copyLink').title = 'Copy the current page link';
  $('#shareProduct').title = 'Share the public link and lot details';
  arrangeSearch();
  arrange();
})();
