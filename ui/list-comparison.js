(() => {
  const $ = selector => document.querySelector(selector);
  const say = (en,tr) => language==='tr' ? tr : en;
  const openButton = document.createElement('button');
  openButton.type = 'button';
  openButton.className = 'secondary preview-compare-list';
  openButton.textContent = say('Compare My List','Listemi karşılaştır');
  openButton.disabled = true;
  $('.presentation-collection-actions').prepend(openButton);

  const dialog = document.createElement('dialog');
  dialog.className = 'preview-comparison';
  dialog.setAttribute('aria-labelledby', 'previewComparisonTitle');
  dialog.innerHTML = `
    <header class="comparison-header">
      <h2 id="previewComparisonTitle">${say('Compare My List','Listemi karşılaştır')}</h2>
      <button type="button" data-comparison-close aria-label="${say('Close list comparison','Karşılaştırmayı kapat')}">×</button>
    </header>
    <div class="preview-comparison-body">
      <div class="comparison-tools">
        <label class="comparison-differences"><input type="checkbox" id="comparisonDifferences"> ${say('Show differences only','Sadece farkları göster')}</label>
        <div class="comparison-pair"></div>
        <label class="comparison-restore" hidden>${say('Add lot to comparison','Karşılaştırmaya lot ekle')} <select id="comparisonRestore"></select></label>
      </div>
      <p class="comparison-feedback" role="status"></p>
      <div class="preview-comparison-scroll" role="region" aria-label="${say('Lot comparison','Lot karşılaştırması')}" tabindex="0">
        <table class="preview-comparison-table">
          <caption class="sr-only">${say('Saved lot comparison','Kayıtlı lot karşılaştırması')}</caption>
          <thead></thead>
          <tbody></tbody>
        </table>
      </div>
    </div>`;
  document.body.append(dialog);
  dialog.querySelector('[data-comparison-close]').addEventListener('click', () => dialog.close());

  const gallery = $('#productDialog');
  // Use the existing close control so the mobile toolbar, focus and Escape
  // all have the same destination, including after a viewport change.
  const closeGallery = $('#dialogClose');
  function setReturnControl(fromComparison) {
    closeGallery.classList.toggle('preview-return-comparison',fromComparison);
    closeGallery.textContent = fromComparison ? (language==='tr'?'← Geri':'← Back') : '×';
    const label = fromComparison ? (language==='tr'?'Karşılaştırmaya dön':'Back to comparison') : t('closeGallery');
    closeGallery.setAttribute('aria-label',label);
    closeGallery.title=label;
  }
  const originalOpenProduct = openProduct;
  openProduct = function(...args) {
    const result = originalOpenProduct(...args);
    setReturnControl(dialog.open && gallery.open);
    return result;
  };
  gallery.addEventListener('close', () => setReturnControl(false));

  const compact = matchMedia('(max-width:720px), (max-width:1024px) and (max-height:500px) and (orientation:landscape)');
  const table = dialog.querySelector('table');
  const scrollRegion = dialog.querySelector('.preview-comparison-scroll');
  const feedback = dialog.querySelector('.comparison-feedback');
  const difference = dialog.querySelector('#comparisonDifferences');
  const pair = dialog.querySelector('.comparison-pair');
  const restoreSelect = dialog.querySelector('#comparisonRestore');
  const sessionPhotos = new Map();
  let savedLots = [];
  let included = [];
  let mobilePair = [];

  function productsFor(keys) {
    return keys.map(key => savedLots.find(product => productKey(product) === key)).filter(Boolean);
  }
  function visibleLots() {
    return productsFor(compact.matches ? mobilePair : included);
  }
  function normalizePair() {
    mobilePair = mobilePair.filter(key => included.includes(key));
    for (const key of included) {
      if (mobilePair.length >= 2) break;
      if (!mobilePair.includes(key)) mobilePair.push(key);
    }
  }
  function optionText(product) {
    return [product.name, productBlockLabel(product)].filter(Boolean).join(' · ');
  }
  function setOptions(select, records, current = '') {
    select.replaceChildren(...records.map(product => {
      // Keep the distinguishing block visible when a narrow picker clips the name.
      const label = compact.matches && productBlockLabel(product)
        ? `${product.code} · ${product.name}` : optionText(product);
      return new Option(label,productKey(product));
    }));
    select.value = current;
  }
  function updateTools() {
    const available = productsFor(included);
    pair.replaceChildren();
    if (compact.matches && available.length > 2) {
      mobilePair.forEach((key,index) => {
        const label = document.createElement('label');
        label.textContent = index === 0 ? say('First lot','İlk lot') : say('Second lot','İkinci lot');
        const select = document.createElement('select');
        select.dataset.comparisonSlot = String(index);
        setOptions(select, available.filter(product => productKey(product) !== mobilePair[1-index]), key);
        label.append(select);
        pair.append(label);
      });
    }
    const excluded = savedLots.filter(product => !included.includes(productKey(product)));
    setOptions(restoreSelect, excluded);
    restoreSelect.prepend(new Option(say('Choose a saved lot','Kayıtlı bir lot seçin'),''));
    restoreSelect.value = '';
    restoreSelect.closest('label').hidden = excluded.length === 0;
    difference.disabled = visibleLots().length < 2;
  }

  function photoIndex(product) {
    const remembered = sessionPhotos.get(productKey(product));
    if (remembered !== undefined) return remembered;
    const thumbnail = productThumbnailImage(product);
    const index = product.images.indexOf(thumbnail);
    return Math.max(0,index);
  }
  function setPhoto(header, product) {
    const index = photoIndex(product);
    const photo = product.images[index];
    const image = header.querySelector('img');
    const placeholder = header.querySelector('.comparison-photo-placeholder');
    image.hidden = !photo;
    placeholder.hidden = Boolean(photo);
    if (photo) image.src = photo.thumbSrc || photo.src;
    else image.removeAttribute('src');
    const position = photo ? catalogImagePosition(product,photo) : '';
    header.querySelector('.comparison-photo-count').textContent = position;
    header.querySelector('[data-compare-gallery]').setAttribute('aria-label',
      [say('Open gallery for ','Galeriyi aç · ')+optionText(product),position].filter(Boolean).join(' · '));
  }
  function renderHeader(records) {
    const headings = records.map(product => {
      const name = escapeHtml(product.name), key = escapeHtml(productKey(product));
      const multiple = product.images.length > 1;
      const photos = multiple ? `
        <div class="comparison-photo-tools">
          <button type="button" data-comparison-step="-1" aria-label="${say('Previous photo for ','Önceki fotoğraf · ')}${escapeHtml(optionText(product))}">‹</button>
          <span class="comparison-photo-count" role="status"></span>
          <button type="button" data-comparison-step="1" aria-label="${say('Next photo for ','Sonraki fotoğraf · ')}${escapeHtml(optionText(product))}">›</button>
        </div>` : '<span class="comparison-photo-count" role="status"></span>';
      return `<th scope="col" data-comparison-lot="${key}">
        <button type="button" class="preview-comparison-photo" data-compare-gallery="${key}">
          <span class="comparison-image"><img alt="" loading="lazy" decoding="async" hidden><span class="comparison-photo-placeholder" aria-hidden="true">${say('Photo unavailable','Fotoğraf yok')}</span></span>
          <span class="comparison-gallery-label">${say('Open gallery','Galeriyi aç')}</span>
        </button>
        ${photos}
        <strong>${name}</strong>
        <small class="comparison-code">${escapeHtml(productBlockLabel(product)||t('notProvided'))}</small>
        <div class="comparison-lot-actions">
          ${window.LucraContainerCart?.markup(productKey(product),{detail:!compact.matches})||''}
          <button type="button" class="primary comparison-quote" aria-label="${escapeHtml(t(product.sold?'similarStock':'requestQuote')+' · '+optionText(product))}" data-comparison-quote>${compact.matches?say(product.sold?'Similar':'Quote',product.sold?'Benzer':'Teklif'):escapeHtml(t(product.sold?'similarStock':'requestQuote'))}</button>
          <button type="button" class="comparison-remove" data-comparison-remove aria-label="${escapeHtml(language==='tr'?optionText(product)+' karşılaştırmadan çıkar':'Remove '+optionText(product)+' from comparison')}">${say('Remove','Çıkar')}</button>
        </div>
      </th>`;
    });
    table.tHead.innerHTML = `<tr><th scope="col" class="preview-comparison-label">${say('Details','Detaylar')}</th>${headings.join('')}</tr>`;
    const headers = table.tHead.querySelectorAll('[data-comparison-lot]');
    headers.forEach((header,index) => {
      const image = header.querySelector('img');
      image.addEventListener('error', () => {
        image.hidden = true;
        header.querySelector('.comparison-photo-placeholder').hidden = false;
      });
      setPhoto(header,records[index]);
    });
  }

  function sizeLabel(product) {
    const average = window.LucraSizing.averageSize(product);
    if (!average) return product.dimensions?.length ? productDimensions(product) : null;
    const size = LucraUnits.average(average.height,average.width);
    return message(average.partial ? 'cardPartialAverageSize' : 'cardAverageSize',{size});
  }
  function listedNumber(value) {
    return value != null && value !== '' && Number.isFinite(Number(value));
  }
  function renderRows() {
    const records = visibleLots();
    const format = new Intl.NumberFormat(language === 'tr' ? 'tr-TR' : 'en-GB');
    const rows = [
      [say('Status','Durum'), statusLabel],
      [say('Slabs','Plaka'), product => listedNumber(product.pcs) ? format.format(product.pcs) : null],
      [say(compact.matches?'Size':'Dimensions','Ölçü'), sizeLabel],
      [say('Finish','Yüzey'), product => finishLabels(product).join(' · ') || null],
      [say('Whole lot area','Lot alanı'), product => listedNumber(product.sqm) ? `${displayArea(product.sqm)} ${LucraUnits.area}` : null],
      [say('Material','Malzeme'),materialLabel],
      [language==='tr'?'Zemin':'Base color',p=>p.baseColour?visualTagLabel(p.baseColour):null,true],
      [language==='tr'?'Damar':'Vein colors',p=>p.veinColours.map(visualTagLabel).join(' · ')||null,true],
      ...['patternFilter','intensityFilter'].map(id =>
        [t(id), product => catalogueFacets(product)[id].map(visualTagLabel).join(' · ') || null, true]),
      [language==='tr'?'Ölçüler':'Criteria',p=>LucraNeeds.report(p,LucraNeeds.list(productKey(p)))||null,true],
      [language==='tr'?'Eşleme':'Pairing', product => bookmatchLabel(product)||null,true],
      [say('Thickness','Kalınlık'), product => { const value = verifiedThicknessMm(product); return value === null ? null : LucraUnits.gauge(value); }, true],
      [t('approxWeight'), product => { const value = productApproxWeight(product); return value === null ? null : `${format.format(Math.round(value))} kg`; }, true],
    ];
    const markup = rows.flatMap(([label, value, optional]) => {
      const values = records.map(value);
      if (optional && values.every(value => value === null)) return [];
      if (difference.checked && !difference.disabled && new Set(values).size <= 1) return [];
      const cells = values.map((text,index) => {
        const status = value === statusLabel;
        const contents = escapeHtml(text ?? t('notProvided'));
        return status ? `<td><span class="comparison-status ${lotStatus(records[index])}">${contents}</span></td>` : `<td>${contents}</td>`;
      }).join('');
      return [`<tr><th scope="row">${escapeHtml(label)}</th>${cells}</tr>`];
    });
    table.tBodies[0].innerHTML = markup.join('');
    if (!records.length) feedback.textContent = say('Choose a saved lot to add it back to this comparison.','Yeniden karşılaştırmak için kayıtlı bir lot seçin.');
    else if (!markup.length) feedback.textContent = say('The listed specifications are the same for these lots.','Bu lotların listelenen özellikleri aynı.');
    else feedback.textContent = '';
  }
  function renderComparison() {
    normalizePair();
    const records = visibleLots();
    scrollRegion.hidden = records.length === 0;
    table.style.setProperty('--comparison-count',String(records.length));
    updateTools();
    renderHeader(records);
    renderRows();
  }

  openButton.addEventListener('click', () => {
    savedLots = selectedPresentationProducts();
    if (savedLots.length < 2) return;
    included = savedLots.map(productKey);
    mobilePair = [];
    sessionPhotos.clear();
    difference.checked = false;
    renderComparison();
    openButton.focus({preventScroll:true});
    dialog.showModal();
  });
  difference.addEventListener('change',renderRows);
  pair.addEventListener('change',event => {
    const select = event.target.closest('[data-comparison-slot]');
    if (!select) return;
    const slot = select.dataset.comparisonSlot;
    mobilePair[Number(slot)] = select.value;
    renderComparison();
    pair.querySelector(`[data-comparison-slot="${slot}"]`)?.focus();
  });
  restoreSelect.addEventListener('change', () => {
    const key = restoreSelect.value;
    if (!key) return;
    included = savedLots.map(productKey).filter(id => id === key || included.includes(id));
    renderComparison();
    if (restoreSelect.closest('label').hidden) dialog.querySelector('[data-comparison-close]').focus();
  });
  dialog.addEventListener('click',event => {
    const button = event.target.closest('button');
    const header = button?.closest('[data-comparison-lot]');
    if (!header) return;
    const key = header.dataset.comparisonLot;
    const product = savedLots.find(product => productKey(product) === key);
    if (!product) return;
    if (button.hasAttribute('data-comparison-step')) {
      sessionPhotos.set(key,(photoIndex(product)+Number(button.dataset.comparisonStep)+product.images.length)%product.images.length);
      setPhoto(header,product);
    } else if (button.hasAttribute('data-compare-gallery')) {
      // WebKit does not focus buttons on a pointer click. Remember this exact lot.
      button.focus({preventScroll:true});
      openProduct(key);
      if (gallery.open && currentProduct && productKey(currentProduct) === key && product.images.length) {
        imageIndex = photoIndex(product);
        updateGallery();
      }
    } else if (button.hasAttribute('data-comparison-quote')) {
      button.focus({preventScroll:true});
      if (product.sold) askSimilarStock(product);
      else openShortlistQuoteDialog([product],{photo:photoUrl(product,true,product.images[photoIndex(product)] || null)});
    } else if (button.hasAttribute('data-comparison-remove')) {
      included = included.filter(id => id !== key);
      renderComparison();
      restoreSelect.focus();
    }
  });
  compact.addEventListener('change', () => { if (dialog.open) renderComparison(); });
})();
