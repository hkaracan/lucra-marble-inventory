/* Local preview workflows; original app data and action handlers stay intact. */
(() => {
  const $ = selector => document.querySelector(selector);
  const grid = $('#productGrid');
  const read = (key, fallback) => {try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;}};
  const write = (key, value) => {try {localStorage.setItem(key, JSON.stringify(value));} catch {}};
  const phone = matchMedia('(max-width:720px)');
  const tablet = matchMedia('(min-width:721px) and (max-width:959px)');
  const wide = matchMedia('(min-width:1400px)');
  const device = () => phone.matches ? 'phone' : tablet.matches ? 'tablet' : 'computer';
  const defaults = {phone:1, tablet:2, computer:Number(catalogColumns)};
  let columns = {...defaults, ...read('lucraResponsiveColumns', {})};
  const density = $('.catalog-view');
  const one = document.createElement('button');
  one.type = 'button'; one.className = 'catalog-view-button'; one.dataset.columns = '1';
  one.textContent = '1';
  density.insertBefore(one, density.querySelector('button'));
  function applyColumns() {
    const kind = device();
    const allowed = kind === 'phone' ? [1, 2] : kind === 'tablet' ? [2, 3] : wide.matches ? [2, 3, 4] : [2, 3];
    const chosen = allowed.includes(columns[kind]) ? columns[kind] : kind === 'computer' ? 3 : defaults[kind];
    document.body.dataset.previewColumns = String(chosen);
    grid.style.setProperty('--preview-columns', chosen);
    density.querySelectorAll('button').forEach(button => {
      const number = Number(button.dataset.columns), active = number === chosen;
      button.setAttribute('aria-label',language==='tr' ? 'Satır başına '+number+' kart' :
        number+(number===1?' card per row':' cards per row'));
      button.hidden = !allowed.includes(number);
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  density.addEventListener('click', event => {
    const button = event.target.closest('button[data-columns]');
    if (!button) return;
    event.stopImmediatePropagation();
    columns = {...read('lucraResponsiveColumns', columns), [device()]:Number(button.dataset.columns)};
    write('lucraResponsiveColumns', columns);
    applyColumns();
  }, true);
  phone.addEventListener('change', applyColumns);
  tablet.addEventListener('change', applyColumns);
  wide.addEventListener('change', applyColumns);
  applyColumns();

  const meta = document.createElement('div');
  meta.className = 'preview-catalogue-meta';
  const freshness = $('#publicCatalogueFreshness');
  const freshnessSlot = document.createComment('inventory freshness position');
  freshness.before(freshnessSlot);
  function arrangeCatalogueMeta() {
    if (phone.matches) {
      $('.catalogue-overview').append(meta);
      meta.append(freshness);
    } else {
      freshnessSlot.after(freshness);
      meta.remove();
    }
  }
  phone.addEventListener('change', arrangeCatalogueMeta);
  arrangeCatalogueMeta();

  // Set insertion order now controls review, sharing, printing, and quoting.
  selectedPresentationProducts = () => {
    const byKey = new Map(products.map(product => [productKey(product), product]));
    return [...presentationSelection].map(key => byKey.get(key)).filter(Boolean);
  };
  if (sharedCollectionActive) {
    const sharedOrder = document.createElement('option');
    sharedOrder.value = 'shared-order'; sharedOrder.textContent = 'Shared list order';
    $('#sortSelect').prepend(sharedOrder);
    $('#sortSelect').value = 'shared-order';
  }
  function decorateList() {
    const selected = selectedPresentationProducts();
    $('#presentationCollectionItems').querySelectorAll(':scope > span').forEach((row, index) => {
      if (row.dataset.previewReview) return;
      const product = selected[index];
      if (!product) return;
      row.dataset.previewReview = productKey(product);
      const identity=[product.name,product.code].filter(Boolean).join(' ');
      const remove=row.querySelector('.collection-review-remove');
      remove.setAttribute('aria-label',t('removeFromCollection')+' '+identity);
      remove.addEventListener('click',()=>requestAnimationFrame(()=>{
        const rest=$('#presentationCollectionItems').children;
        (rest[Math.min(index,rest.length-1)]?.querySelector('.collection-review-remove') ||
          $('#previewListDialog [data-preview-close]')).focus({preventScroll:true});
      }));
      const photo = productThumbnailImage(product);
      const view = document.createElement('button');
      view.type = 'button'; view.className = 'preview-review-photo';
      view.setAttribute('aria-label', (language==='tr'?'Görüntüle ':'View ')+identity);
      if (photo?.src) view.innerHTML = `<img src="${escapeHtml(photo.thumbSrc || photo.src)}" alt="" loading="lazy">`;
      else view.textContent = language==='tr'?'Görüntüle':'View';
      view.querySelector('img')?.addEventListener('error',()=>{view.textContent=language==='tr'?'Görüntüle':'View'});
      view.addEventListener('click', () => {
        view.focus({preventScroll:true});
        openProduct(productKey(product));
      });
      row.prepend(view);
      const stock = document.createElement('small');
      const id=productKey(product);
      const savedNeeds=LucraNeeds.list(id);
      stock.textContent = productStock(product,!!savedNeeds);
      row.querySelector('.collection-review-copy').append(stock,LucraNeeds.control(product,savedNeeds,needs=>{
        LucraNeeds.remember(id,needs);
        stock.textContent=productStock(product,!!needs);
        if(product.reserved || product.sold)LucraQuoteStock.availableLink(stock,product,needs);
      }));
      if(product.reserved || product.sold)LucraQuoteStock.availableLink(stock,product,savedNeeds);
      window.LucraGallery?.listAction(row.querySelector('.collection-review-copy'),product);
      const reorder = document.createElement('div');
      reorder.className = 'preview-review-order';
      ['up', 'down'].forEach((direction, directionIndex) => {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = directionIndex ? '↓' : '↑';
        button.setAttribute('aria-label', language==='tr'?identity+(directionIndex?' aşağı':' yukarı'):`Move ${identity} ${direction}`);
        button.disabled = directionIndex ? index === selected.length - 1 : index === 0;
        button.addEventListener('click', () => {
          const keys = [...presentationSelection], from = keys.indexOf(productKey(product));
          const other = selected[index + (directionIndex ? 1 : -1)];
          if (!other) return;
          const to = keys.indexOf(productKey(other));
          [keys[from], keys[to]] = [keys[to], keys[from]];
          presentationSelection.clear(); keys.forEach(key => presentationSelection.add(key));
          savePresentationSelection(); renderPresentationCollection();
          requestAnimationFrame(() => {
            decorateList();
            const newRow = [...$('#presentationCollectionItems').children].find(item => item.dataset.previewReview === productKey(product));
            const buttons=newRow?.querySelectorAll('.preview-review-order button');
            if(buttons)buttons[buttons[directionIndex].disabled?1-directionIndex:directionIndex].focus({preventScroll:true});
          });
        });
        reorder.append(button);
      });
      row.append(reorder);
    });
  }
  new MutationObserver(decorateList).observe($('#presentationCollectionItems'), {childList:true});
  renderPresentationCollection(); decorateList();

  // Existing sales comparison keeps every column, presented as labeled rows on phones.
  const compareContent = $('#compareContent');
  new MutationObserver(() => {
    const labels = [...compareContent.querySelectorAll('thead th')].map(cell => cell.textContent.trim());
    compareContent.querySelectorAll('tbody tr').forEach(row => [...row.children].forEach((cell, index) => {cell.dataset.label = labels[index];}));
  }).observe(compareContent, {childList:true});

  const availableShortcut = $('#quickAvailable');
  availableShortcut.addEventListener('click',()=>{
    setCatalogStatusFilter(currentFilter==='available'?'all':'available');
    render();
  });
  grid.addEventListener('catalogue-rendered',()=>{
    availableShortcut.setAttribute('aria-pressed',String(currentFilter==='available'));
  });
  // The drawer owns removals. Keep the shared staff and Classic helpers intact.
  renderActiveFilterChips=()=>{ $('#activeFilterChips').hidden=true; };

  const controlIds = ['searchInput', 'sortSelect', 'minFitArea', 'minArea', 'maxArea', 'minSlabs', 'maxSlabs', 'dimensionFilter', 'packingFilter', 'mediaFilter', ...Object.keys(catalogueFacetFields)];
  const browsingKey=window.LucraProjects?.keys.browsing||'lucraResponsiveBrowsing';
  const saved = read(browsingKey, {});
  let restored = false;
  function saveBrowsing() {
    if (!restored || window.LucraResults?.active || $('#previewFilters').open || sharedCollectionActive || document.body.classList.contains('sales-mode')) return;
    write(browsingKey, {
      fields:Object.fromEntries(controlIds.map(id => [id, LucraUnits.read($('#' + id))])),
      status:currentFilter, colours:colourState(),
      photos:[...catalogImageIndexes].map(([key, index]) => ({key, fileId:catalogCardImages(products.find(product => productKey(product) === key) || {})[index]?.fileId, index})),
    });
  }
  // Restore once, after the facet options exist but before building any cards.
  grid.addEventListener('catalogue-ready', () => {
    restored = true;
    if (document.body.classList.contains('sales-mode')) return;
    if (!sharedCollectionActive) controlIds.forEach(id => {
      const field = $('#' + id), value = restoredCatalogFilterValue(id,saved.fields);
      if (typeof value !== 'string') return;
      if (field.tagName !== 'SELECT' || !field.closest('label')?.hidden && [...field.options].some(option => option.value === value)) LucraUnits.write(field,value);
    });
    if (!sharedCollectionActive) restoreColours(saved.colours);
    if (!sharedCollectionActive && saved.status) setCatalogStatusFilter(saved.status);
    (saved.photos || []).forEach(entry => {
      const product = products.find(item => productKey(item) === entry.key);
      if (!product) return;
      const images = catalogCardImages(product);
      const matching = entry.fileId ? images.findIndex(image => image.fileId === entry.fileId) : entry.index;
      if (Number.isInteger(matching) && matching >= 0 && matching < images.length) catalogImageIndexes.set(entry.key, matching);
    });
  }, {once:true});
  grid.addEventListener('catalogue-rendered', saveBrowsing);
  grid.addEventListener('catalogue-photo', saveBrowsing);
  window.addEventListener('pagehide', saveBrowsing);
})();

// Buyer preferences stay below the catalogue to leave the search row uncluttered.
(() => {
  const theme=document.getElementById('buyerTheme');
  const lang=document.getElementById('buyerLanguage');
  const root=document.documentElement;
  theme.textContent=language==='tr'?'Koyu tema':'Dark theme';
  theme.setAttribute('aria-pressed',String(root.dataset.theme==='dark'));
  theme.onclick=()=>{
    const dark=root.dataset.theme!=='dark';
    root.dataset.theme=dark?'dark':'light';
    theme.setAttribute('aria-pressed',String(dark));
    try{localStorage.setItem('lucraTheme',root.dataset.theme);}catch{}
  };
  const next=language==='tr'?'en':'tr';
  lang.lang=next;
  lang.textContent=next==='tr'?'Türkçe':'English';
  lang.onclick=()=>{
    const url=new URL(location.href);
    try{localStorage.setItem('lucraLanguage',next);url.searchParams.delete('lang');}
    catch{url.searchParams.set('lang',next);}
    location.assign(url.href);
    if(url.href===location.href)location.reload();
  };
})();
