/* Local preview workflows; original app data and action handlers stay intact. */
(() => {
  const $ = selector => document.querySelector(selector);
  const grid = $('#productGrid');
  const read = (key, fallback) => {try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;}};
  const write = (key, value) => {try {localStorage.setItem(key, JSON.stringify(value));} catch {}};
  const phone = matchMedia('(max-width:720px)');
  const tablet = matchMedia('(min-width:721px) and (max-width:1024px)');
  const wide = matchMedia('(min-width:1400px)');
  const device = () => phone.matches ? 'phone' : tablet.matches ? 'tablet' : 'computer';
  const defaults = {phone:1, tablet:2, computer:Number(catalogColumns)};
  let columns = {...defaults, ...read('lucraResponsiveColumns', {})};
  const density = $('.catalog-view');
  const one = document.createElement('button');
  one.type = 'button'; one.className = 'catalog-view-button'; one.dataset.columns = '1';
  one.textContent = '1'; one.setAttribute('aria-label', '1 card per row');
  density.insertBefore(one, density.querySelector('button'));
  function applyColumns() {
    const kind = device();
    const allowed = kind === 'phone' ? [1, 2] : kind === 'tablet' ? [2, 3] : wide.matches ? [2, 3, 4] : [2, 3];
    const chosen = allowed.includes(columns[kind]) ? columns[kind] : kind === 'computer' ? 3 : defaults[kind];
    document.body.dataset.previewColumns = String(chosen);
    grid.style.setProperty('--preview-columns', chosen);
    density.querySelectorAll('button').forEach(button => {
      const number = Number(button.dataset.columns), active = number === chosen;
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
      const photo = productThumbnailImage(product);
      const view = document.createElement('button');
      view.type = 'button'; view.className = 'preview-review-photo';
      view.setAttribute('aria-label', `View ${product.name}`);
      if (photo?.src) view.innerHTML = `<img src="${escapeHtml(photo.thumbSrc || photo.src)}" alt="" loading="lazy">`;
      else view.textContent = 'View';
      view.addEventListener('click', () => {
        view.focus({preventScroll:true});
        openProduct(productKey(product));
      });
      row.prepend(view);
      const stock = document.createElement('small');
      stock.textContent = productStock(product);
      row.querySelector('.collection-review-copy').append(stock);
      const reorder = document.createElement('div');
      reorder.className = 'preview-review-order';
      ['up', 'down'].forEach((direction, directionIndex) => {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = directionIndex ? '↓' : '↑';
        button.setAttribute('aria-label', `Move ${product.name} ${direction}`);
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
            newRow?.querySelectorAll('.preview-review-order button')[directionIndex]?.focus({preventScroll:true});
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

  function resetBrowsingFilters() {
    resetAllFilters();
    $('#searchInput').focus({preventScroll:true});
  }
  // Shortcuts use the same state as the filter sheet and the saved browsing preferences.
  const availableShortcut = $('#quickAvailable');
  const sortShortcut = $('#sortShortcut');
  const desktop = matchMedia('(min-width:1025px)');
  function placeAvailability() {
    if (desktop.matches) $('#materialTools').append(availableShortcut);
    else sortShortcut.before(availableShortcut);
  }
  placeAvailability();
  desktop.addEventListener('change', placeAvailability);
  availableShortcut.addEventListener('click', () => {
    setCatalogStatusFilter(currentFilter==='available'?'all':'available');
    render();
  });
  sortShortcut.addEventListener('click', () => {
    sortSelect.value=sharedCollectionActive?'shared-order':defaultCatalogSort;
    sortSelect.dispatchEvent(new Event('change',{bubbles:true}));
    $('#advancedFiltersToggle').focus({preventScroll:true});
  });
  grid.addEventListener('catalogue-rendered', () => {
    availableShortcut.setAttribute('aria-pressed',String(currentFilter==='available'));
    const order=sortSelect.value;
    sortShortcut.hidden=order===(sharedCollectionActive?'shared-order':defaultCatalogSort);
    const labels=language==='tr'?
      {name:'A–Z',newest:'En yeni',oldest:'En eski',slabs:'Plaka ↓',area:'m² ↓'}:
      {name:'A–Z',newest:'Newest',oldest:'Oldest',slabs:'Slabs ↓',area:'m² ↓'};
    sortShortcut.textContent=labels[order]||sortSelect.selectedOptions[0]?.textContent||'';
    sortShortcut.title=language==='tr'?'Sıralamayı sıfırla':'Reset sort order';
    sortShortcut.setAttribute('aria-label',sortShortcut.textContent+' · '+sortShortcut.title);
  });

  const chips = $('#activeFilterChips');
  const terms = $('#queryTerms');
  const termButtons = terms.querySelector('.term-buttons');
  const originalRenderChips = renderActiveFilterChips;
  renderActiveFilterChips = () => {
    originalRenderChips();
    // Only show restrictions that aren't already visible in search or the material strip.
    // Keep both sources intact so editing the query preserves manual choices.
    const query = $('#searchInput').value.trim();
    const duplicates = new Set(['sort']);
    if (!query) duplicates.add('material-category');
    for (const part of catalogueSearch().parse(query)) {
      if (part.kind==='category' && part.value===$('#materialFilter').value) duplicates.add('material-category');
      if (part.kind==='colour') duplicates.add('colour-'+part.value);
      if (part.kind==='finish' && part.value===$('#surfaceFilter').value) duplicates.add('surfaceFilter');
      if (part.kind==='bookmatch' && part.value===$('#bookmatchFilter').value) duplicates.add('bookmatchFilter');
    }
    termButtons.replaceChildren();
    for (const button of chips.querySelectorAll('[data-clear-filter]')) {
      const key = button.dataset.clearFilter;
      if (key==='search' || key.startsWith('term-')) termButtons.append(button);
      else if (duplicates.has(key)) button.remove();
    }
    terms.hidden = !termButtons.childElementCount;
    chips.hidden = !chips.querySelector('[data-clear-filter]');
    if (chips.hidden) return;
    const reset = document.createElement('button');
    reset.type = 'button'; reset.className = 'preview-reset-filters';
    reset.textContent = t('clearChoices');
    reset.addEventListener('click', resetBrowsingFilters);
    chips.append(reset);
  };
  for (const group of [chips,termButtons]) {
    group.addEventListener('click', event => {
      const button = event.target.closest('[data-clear-filter]');
      if (!button) return;
      const index = [...group.querySelectorAll('[data-clear-filter]')].indexOf(button);
      if (group===termButtons) clearSingleFilter(button.dataset.clearFilter);
      requestAnimationFrame(() => {
        const remaining = [...group.querySelectorAll('[data-clear-filter]')];
        const fallback = group===termButtons ? $('#materialFilter') : $('#searchInput');
        (remaining[Math.min(index, remaining.length - 1)] || fallback).focus({preventScroll:true});
      });
    }, true);
  }
  renderActiveFilterChips();

  const controlIds = ['searchInput', 'sortSelect', 'minArea', 'maxArea', 'minSlabs', 'maxSlabs', 'dimensionFilter', ...Object.keys(catalogueFacetFields)];
  const saved = read('lucraResponsiveBrowsing', {});
  let restored = false;
  function saveBrowsing() {
    if (!restored || sharedCollectionActive || document.body.classList.contains('sales-mode')) return;
    write('lucraResponsiveBrowsing', {
      fields:Object.fromEntries(controlIds.map(id => [id, $('#' + id).value])),
      status:currentFilter, colours:colourState(),
      photos:[...catalogImageIndexes].map(([key, index]) => ({key, fileId:catalogSlabImages(products.find(product => productKey(product) === key) || {})[index]?.fileId, index})),
    });
  }
  // Restore once, after the facet options exist but before building any cards.
  grid.addEventListener('catalogue-ready', () => {
    restored = true;
    if (document.body.classList.contains('sales-mode')) return;
    if (!sharedCollectionActive) controlIds.forEach(id => {
      const field = $('#' + id), value = restoredCatalogFilterValue(id,saved.fields);
      if (typeof value !== 'string') return;
      if (field.tagName !== 'SELECT' || !field.closest('label')?.hidden && [...field.options].some(option => option.value === value)) field.value = value;
    });
    if (!sharedCollectionActive) restoreColours(saved.colours);
    if (!sharedCollectionActive && saved.status) setCatalogStatusFilter(saved.status);
    (saved.photos || []).forEach(entry => {
      const product = products.find(item => productKey(item) === entry.key);
      if (!product) return;
      const images = catalogSlabImages(product);
      const matching = entry.fileId ? images.findIndex(image => image.fileId === entry.fileId) : entry.index;
      if (Number.isInteger(matching) && matching >= 0 && matching < images.length) catalogImageIndexes.set(entry.key, matching);
    });
  }, {once:true});
  grid.addEventListener('catalogue-rendered', saveBrowsing);
  grid.addEventListener('catalogue-photo', saveBrowsing);
  window.addEventListener('pagehide', saveBrowsing);
})();
