/* Presentation-only adapter. All inventory actions stay in the original app.js. */
(() => {
  const phone = matchMedia('(max-width:720px)');
  const mobile = matchMedia('(max-width:959px)');
  const $ = selector => document.querySelector(selector);
  if (!$('#productGrid') || !$('#previewFilters')) return;
  $('#previewList > span').insertAdjacentHTML('afterbegin',bookmarkIcon);
  const filterSheet = $('#previewFilters');
  const listSheet = $('#previewListDialog');
  const desktopList = $('#desktopMyList');
  function updateListLabel(){
    const count=countLabel(presentationSelection.size,'bundleSingular','bundles');
    desktopList.setAttribute('aria-label',[t('myListNav'),count,window.LucraProjects?.destination].filter(Boolean).join(' · '));
  }
  if(window.LucraProjects)window.LucraProjects.updateListLabel=updateListLabel;
  const containerNav = $('#cbCartButton');
  const mobileNav = $('.preview-nav');
  // The phone navigation is parsed after the catalogue's language pass.
  mobileNav.querySelectorAll('[data-i18n]').forEach(node=>{node.textContent=t(node.dataset.i18n)});
  if(language==='tr'){
    mobileNav.setAttribute('aria-label','Mobil menü');
    listSheet.querySelector('[data-preview-close]').setAttribute('aria-label','Listemi kapat');
  }
  const containerNavSlot = document.createComment('desktop container navigation position');
  containerNav.before(containerNavSlot);
  const desktopListCount = $('#desktopListCount');
  const filterPanel = $('#advancedFilters');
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
    const label = language==='tr'
      ? (sales ? 'Envantere dön' : salesUnlocked ? 'Satış paneli' : 'Personel girişi')
      : (sales ? 'Back to inventory' : salesUnlocked ? 'Sales dashboard' : 'Staff sign-in');
    $('#modeLabel').textContent = label;
    $('#modeSwitch').setAttribute('aria-label', label);
  }
  const originalSalesMode = setSalesMode;
  setSalesMode = function(...args) {
    const wasSales = document.body.classList.contains('sales-mode');
    const result = originalSalesMode(...args);
    updateStaffAccess();

    if (wasSales !== document.body.classList.contains('sales-mode')) requestAnimationFrame(() => {
      const target = $(document.body.classList.contains('sales-mode') ? '#salesDashboard' : '#catalog');
      target.setAttribute('tabindex', '-1');
      target.scrollIntoView({block:'start', behavior:'instant'});
      target.focus({preventScroll:true});
    });
    return result;
  };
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
  const slots = new Map();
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
      moveTo(filterPanel, $('#previewFilterBody'));
      window.LucraDrawer.begin();
      filterToggle.setAttribute('aria-expanded', 'true');
    }
    if (sheet === listSheet) {
      moveTo(selectionPanel, $('#previewListBody'));
      const review = selectionPanel.querySelector('.collection-review');
      if (review) review.open = true;
    }
    sheet.showModal();
    if(sheet===listSheet)$('#previewListBody').scrollTop=0;
    if(sheet===filterSheet)$('#previewFilterBody').scrollTop=0;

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
        window.LucraDrawer.end();
        // A queued close event may run after staff view has taken ownership.
        if (!document.body.classList.contains('sales-mode')) {
          restore(filterPanel);
        }
        setInlineFiltersOpen(false);
      }
      if (sheet === listSheet) restore(selectionPanel);

      update();
      // Native close events can arrive after the buyer has already started
      // typing in another field. Only restore focus if it is still unclaimed.
      const focus=document.activeElement;
      if (!document.querySelector('dialog[open]') &&
          (!focus || focus===document.body || sheet.contains(focus) || focus===filterToggle || focus===desktopList || focus===$('#previewList'))) {
        lastFocus?.focus({preventScroll:true});
      }
    });
  });
  filterToggle.addEventListener('click', event => {
    if (document.body.classList.contains('sales-mode')) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    openSheet(filterSheet);
  }, true);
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

  function arrange() {
    // Both layouts use the same dialogs. Keep the uncommitted filter draft
    // and the list scroll position when rotating or resizing the window.
    if (mobile.matches && !filterSheet.open) setInlineFiltersOpen(false);
    if (listSheet.open) lastFocus=mobile.matches?$('#previewList'):desktopList;

    if (mobile.matches && containerNav.parentElement !== mobileNav) mobileNav.append(containerNav);
    if (!mobile.matches && containerNav.parentElement === mobileNav) containerNavSlot.after(containerNav);
    update();
  }
  mobile.addEventListener('change', arrange);
  filterToggle.addEventListener('click', updateFilterLabel);

  const saveBar = document.createElement('div');
  const productToolbar = document.createElement('div');
  productToolbar.className = 'preview-product-toolbar';
  productToolbar.setAttribute('role', 'group');
  productToolbar.setAttribute('aria-label', language==='tr'?'Lot galerisi denetimleri':'Lot gallery controls');
  $('#productDialog').prepend(productToolbar);
  saveBar.className = 'preview-product-save';
  saveBar.setAttribute('role', 'group');
  saveBar.setAttribute('aria-label', language==='tr'?'Lot satın alma seçenekleri':'Lot purchasing actions');
  $('#productDialog').append(saveBar);
  const gallerySaveButton = $('#gallerySave');
  const galleryActions = [gallerySaveButton, $('#whatsappProduct'), $('#requestQuote')];

  function setText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }
  function updateFilterLabel() {
    const count=window.LucraDrawer?.count()||0;
    setText(filterCount,String(count));
    filterCount.hidden=!count;
    filterToggle.setAttribute('aria-haspopup','dialog');
    filterToggle.setAttribute('aria-controls','previewFilters');
    filterToggle.setAttribute('aria-label',t('moreFilters')+(count?' · '+count+(language==='tr'?' etkin':' active'):''));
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
    $('#previewList').setAttribute('aria-labelledby',badge.hidden?'phoneListLabel':'previewListCount phoneListLabel');
    $('#previewListEmpty').hidden = total > 0;
    $('#previewList').hidden = sharedCollectionActive;
    desktopList.hidden = sharedCollectionActive;
    updateListLabel();
    setText(desktopListCount, String(total));
    desktopListCount.hidden=!total;
    setText($('#desktopListSummary'),countLabel(total,'bundleSingular','bundles'));
    updateFilterLabel();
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
      button.title = button.getAttribute('aria-pressed') === 'true' ?
        (language==='tr'?'Listemden kaldır':'Saved to My List · Remove') : (language==='tr'?'Listeme ekle':'Add to My List');
    }
    const product = cardProducts.get(card);
    if (!product) return;
    const images = catalogCardImages(product);
    if (images.length < 2) return;
    let position = card.querySelector('.preview-photo-position');
    if (!position) {
      position = document.createElement('button');
      position.type = 'button';
      position.dataset.catalogDirection='1';
      position.className = 'preview-photo-position';
      position.setAttribute('aria-live', 'polite');
      card.querySelector('.card-image').append(position);
    }
    setText(position, catalogImagePosition(product,catalogCardImage(product,images)));
    position.setAttribute('aria-label', (language==='tr'?'Sonraki fotoğraf':'Next photo')+' · '+product.name+' · '+position.textContent);
  }
  // A photo swipe, quantity change or favourite should never rescan the entire grid.
  $('#productGrid').addEventListener('catalogue-cards', event => event.detail.forEach(decorateCard));
  const positionTimers = new WeakMap();
  $('#productGrid').addEventListener('catalogue-photo', event => {
    const card = event.detail;
    decorateCard(card);
    if (matchMedia('(hover: none)').matches) {
      card.classList.add('show-position');
      clearTimeout(positionTimers.get(card));
      positionTimers.set(card, setTimeout(() => card.classList.remove('show-position'), 1600));
    }
  });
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
  let fieldFrame;
  function revealFocusedField() {
    fieldFrame = null;
    const field = document.activeElement;
    if (!document.body.classList.contains('mobile-keyboard-open') || !field.matches('input,textarea')) return;
    const panel = field.closest('#previewFilterBody, #shortlistQuoteDialog');
    if (!panel) return;
    // After the keyboard resizes the sheet, scroll only its body, never the catalogue.
    const box = panel.getBoundingClientRect(), rect = field.getBoundingClientRect();
    const gap = Math.max(0, Math.min(10, (box.height - rect.height) / 2));
    if (rect.bottom > box.bottom - gap) panel.scrollTop += rect.bottom - box.bottom + gap;
    else if (rect.top < box.top + gap) panel.scrollTop += rect.top - box.top - gap;
  }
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
      if (editing && !fieldFrame) fieldFrame = requestAnimationFrame(revealFocusedField);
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
  let swipedCard = null;
  const gridNode = $('#productGrid');
  let browseReturn, openingCard;
  const galleryResume = new Map();
  // Preserve the last inspected photo across a tab reload. An incoming link,
  // an explicit card choice or a file removed from stock takes precedence.
  const resumeKey='lucraGalleryResume:'+location.pathname;
  const personalGallery=()=>!salesUnlocked && !sharedCollectionActive;
  if(personalGallery() && !location.hash && !new URLSearchParams(location.search).has('photo')){
    try{
      const last=JSON.parse(sessionStorage.getItem(resumeKey));
      if(last?.key && last.galleryPhoto)galleryResume.set(last.key,last);
    }catch{}
  }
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
    if(personalGallery()){
      try{sessionStorage.setItem(resumeKey,JSON.stringify({key,...galleryResume.get(key)}))}catch{}
    }
  }
  window.addEventListener('pagehide',()=>{if($('#productDialog').open)rememberGalleryPhoto()});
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
  if(language==='tr')toast.querySelector('button').textContent='Geri al';
  let toastTimer, undoSelection;
  function expireToast(){
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{if(!toast.contains(document.activeElement)){toast.hidePopover();undoSelection=null}},4800);
  }
  toast.onpointerenter=e=>{if(e.pointerType==='mouse')clearTimeout(toastTimer)};
  toast.onpointerleave=toast.onfocusout=expireToast;
  window.addEventListener('list-save-failed',()=>{
    undoSelection=null;
    toast.querySelector('button').hidden=true;
    setText(toast.querySelector('span'),language==='tr'?
      'Liste kaydedilemedi. Sayfayı yenileyip projenizi kontrol edin.':
      'List change not saved. Reload and check your project.');
    showToast();
  });
  function notifySelection(key) {
    toast.querySelector('button').hidden=false;
    const selected = presentationSelection.has(key);
    undoSelection = {key, selected:!selected};
    const product = products.find(item => productKey(item) === key);
    const name = product?.name || 'Lot';
    const message=language==='tr' ? name+(selected?' listeme eklendi':' listemden kaldırıldı') : `${name} ${selected ? 'added to' : 'removed from'} My List`;
    setText(toast.querySelector('span'),[message,window.LucraProjects?.destination].filter(Boolean).join(' · '));
    showToast();
  }
  function showToast(){
    const host = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
    if (toast.parentElement !== host) {
      if (toast.matches(':popover-open')) toast.hidePopover();
      host.append(toast);
    }
    toast.showPopover();
    clearTimeout(toastTimer);
    expireToast();
  }
  toast.querySelector('button').addEventListener('click', () => {
    if (!undoSelection) return;
    if(originalToggleSelection(undoSelection.key, undoSelection.selected)===false)return;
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
    if(originalToggleSelection(key, selected)===false)return false;
    // Shared list Undo handles removals/clearing; retain the existing add notification.
    if (changed && selected && !window.LucraListUndoHasPending?.()) notifySelection(key);
    else if (changed) {clearTimeout(toastTimer);if(toast.matches(':popover-open'))toast.hidePopover();undoSelection=null;}
  };
  gridNode.addEventListener('pointerdown', event => {
    // A new press is a separate gesture, even immediately after a swipe.
    swipedCard = null;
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
    if (product && catalogCardImages(product).length > 1) {
      updateCatalogCardImage(card, product, dx < 0 ? 1 : -1);
      swipedCard = card;
    }
  });
  gridNode.addEventListener('pointercancel', () => {swipe = null; swipedCard = null;});
  gridNode.addEventListener('click', event => {
    // Ignore only the pointer click synthesized by this swipe. Keyboard clicks have detail 0.
    const card = swipedCard;
    swipedCard = null;
    if (card && event.detail > 0 && card.contains(event.target) && !event.target.closest('button')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  $('#copyLink').title = language==='tr'?'Sayfa bağlantısını kopyala':'Copy the current page link';
  $('#shareProduct').title = language==='tr'?'Bağlantıyı ve lot detaylarını paylaş':'Share the public link and lot details';

  arrange();
})();
