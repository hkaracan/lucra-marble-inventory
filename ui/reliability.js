/* Pure change detection is also exercised with local inventory fixtures. */
function previewSavedChanges(records, inventory) {
  const byKey = new Map(inventory.map(product => [product.key, product]));
  return records.flatMap(record => {
    const product = byKey.get(record.key);
    if (!product) return [{...record, kind:'missing'}];
    if (product.sold) return [{...record, name:product.name, code:product.code, kind:'sold'}];
    if (product.reserved) return [{...record, name:product.name, code:product.code, kind:record.reserved ? 'reserved' : 'newly-reserved'}];
    return [];
  });
}

(() => {
  const $ = selector => document.querySelector(selector);
  const {say}=window.LucraReview;
  const statusKey=window.LucraProjects?.keys.status||'lucraResponsiveSavedStatus';
  const read = () => {try {return JSON.parse(localStorage.getItem(statusKey)) || [];} catch {return [];}};
  let records = new Map(read().map(record => [record.key, record]));
  const persist = () => {try {(window.LucraProjects||localStorage).setItem(statusKey, JSON.stringify([...records.values()]));} catch {}};
  const originalPrune = prunePresentationSelection;
  // Remember selected keys before the existing app prunes removed catalogue entries.
  prunePresentationSelection = () => {
    for (const key of presentationSelection) {
      if (!records.has(key)) {
        const product = products.find(item => productKey(item) === key);
        records.set(key, {key, name:product?.name || say('Saved lot','Kayıtlı lot'), code:product?.code || '', reserved:Boolean(product?.reserved)});
      }
    }
    originalPrune();
  };
  const notice = document.createElement('details');
  notice.className = 'preview-availability-info';
  notice.innerHTML = '<summary><span aria-hidden="true">ⓘ</span><span class="preview-availability-label">Availability info</span></summary><p class="preview-availability-note"></p>';
  notice.querySelector('.preview-availability-label').textContent=say('Availability info','Stok bilgisi');
  const noticeText = notice.querySelector('p');
  const phoneNotice = matchMedia('(max-width:720px)');
  function arrangeAvailabilityInfo() {
    notice.open = false;
    const meta = $('#publicCatalogueFreshness').closest('.preview-catalogue-meta');
    if (phoneNotice.matches && meta) meta.append(notice);
    else $('#publicCatalogueFreshness').after(notice);
  }
  phoneNotice.addEventListener('change', arrangeAvailabilityInfo);
  arrangeAvailabilityInfo();
  document.addEventListener('click', event => {if (!notice.contains(event.target)) notice.open = false;});
  notice.addEventListener('keydown', event => {if (event.key === 'Escape') {notice.open = false; notice.querySelector('summary').focus();}});
  const detailNotice = document.createElement('p');
  detailNotice.className = 'preview-availability-note preview-bundle-availability';
  $('#productDialog .gallery-weight-basis').after(detailNotice);
  const desktopAlerts = document.createElement('section');
  desktopAlerts.className = 'preview-list-alerts preview-catalogue-alerts';
  $('#presentationCollection').after(desktopAlerts);
  const listAlerts = document.createElement('section');
  listAlerts.className = 'preview-list-alerts';
  $('#previewListEmpty').after(listAlerts);
  const setText = (element, value) => {if (element.textContent !== value) element.textContent = value;};
  let previousAlerts;
  function update() {
    if (!hasLoadedInventory) {desktopAlerts.hidden = listAlerts.hidden = true; return;}
    const live = products;
    const byKey = new Map(live.map(product => [productKey(product), product]));
    for (const key of presentationSelection) {
      const product = byKey.get(key);
      if (product && !records.has(key)) records.set(key, {key, name:product.name, code:product.code, reserved:Boolean(product.reserved)});
    }
    for (const [key, record] of records) {
      const product = byKey.get(key);
      if (product && !presentationSelection.has(key)) records.delete(key);
      else if (product && !product.reserved) records.set(key, {...record, reserved:false, name:product.name, code:product.code});
    }
    persist();
    // A previously saved title can persist locally after a temporary unlisting.
    const notices = [...records.values()].filter(record =>
      salesUnlocked || !window.LucraLotMetadata.onCustomerHold(record.name));
    const changes = previewSavedChanges(notices, live.map(product => ({key:productKey(product), name:product.name, code:product.code, reserved:product.reserved, sold:product.sold})));
    const sold = changes.filter(change => change.kind === 'sold');
    const reserved = changes.filter(change => change.kind === 'reserved' || change.kind === 'newly-reserved');
    const missing = changes.filter(change => change.kind === 'missing');
    const reservedMarkup = reserved.length ? `<details class="preview-reserved-notice"><summary>${reserved.length} ${say(reserved.length===1?'reserved lot':'reserved lots','rezerve lot')} · ${say('Confirm availability','Stok durumunu teyit edin')}</summary><div>${reserved.map(change => `<p><strong>${escapeHtml(change.name)}${change.code ? ` · ${escapeHtml(change.code)}` : ''}</strong><span>${change.kind === 'newly-reserved' ? say('Now reserved. ','Artık rezerve. ') : ''}${say('Ask Lucra to confirm availability.','Stok durumunu Lucra’dan teyit edin.')}</span></p>`).join('')}</div></details>` : '';
    const missingMarkup = missing.length ? `<h3>${say('Check your saved lots','Kayıtlı lotlarınızı kontrol edin')}</h3>${missing.map(change => `<div><p><strong>${escapeHtml(change.name)}${change.code ? ` · ${escapeHtml(change.code)}` : ''}</strong><span>${say('No longer listed in this catalogue. It will not be included in new shares or quotes.','Bu lot artık katalogda yok. Yeni paylaşımlara ve tekliflere dahil edilmeyecek.')}</span></p><button type="button" data-dismiss-saved="${escapeHtml(change.key)}">${say('Dismiss','Kapat')}</button></div>`).join('')}` : '';
    const soldMarkup = sold.map(change => `<div><p><strong>${escapeHtml(change.name)}${change.code ? ' · '+escapeHtml(change.code) : ''}</strong><span>${escapeHtml(t('soldListNote'))}</span></p></div>`).join('');
    const markup = soldMarkup + reservedMarkup + missingMarkup;

    if (markup !== previousAlerts) {
      desktopAlerts.innerHTML = listAlerts.innerHTML = markup;
      previousAlerts = markup;
    }
    desktopAlerts.hidden = listAlerts.hidden = changes.length === 0;
    const updated = syncedAt && !Number.isNaN(Date.parse(syncedAt)) ? ` ${say('Last updated','Son güncelleme')} ${syncDateLabel(syncedAt)}.` : say(' Update time not available.',' Güncelleme zamanı bilinmiyor.');
    setText(noticeText, say('Confirm availability and pricing with Lucra. Reserved lots are on hold. Sold lots are awaiting loading. Upcoming lots and lots in production are not ready for shipment.','Stok durumunu ve fiyatı Lucra’dan teyit edin. Rezerve lotlar ayrılmıştır. Satılan lotlar yükleme bekliyor. Yakında gelecek veya üretimdeki lotlar henüz sevkiyata hazır değil.') + updated);
    detailNotice.hidden=window.LucraContainerCore.enquiryOnly(currentProduct);
    setText(detailNotice, (currentProduct?.reserved ? say('This lot is reserved. Ask Lucra about availability.','Bu lot rezerve. Stok durumunu Lucra’ya sorun.') : say('Listed as available. Please confirm current availability with Lucra.','Bu lot stokta görünüyor. Güncel stok durumunu Lucra’dan teyit edin.')) + updated);
    shareList.disabled = selectedPresentationProducts().length === 0;
  }
  [desktopAlerts, listAlerts].forEach(panel => panel.addEventListener('click', event => {
    const button = event.target.closest('[data-dismiss-saved]');
    if (!button) return;
    if(unlistedSelection.delete(button.dataset.dismissSaved))savePresentationSelection();
    records.delete(button.dataset.dismissSaved); persist(); update();
  }));

  const shareList = document.createElement('button');
  shareList.type = 'button'; shareList.className = 'primary preview-share-list';
  shareList.textContent = say('Share My List','Listemi paylaş');
  $('.presentation-collection-actions').prepend(shareList);
  const listActions = $('.presentation-collection-actions');
  const actionOrder = [shareList, $('.preview-compare-list'), $('#requestPresentationQuote'), $('#printPresentationCollection'), $('#sharePresentationCollection'), $('#openPresentationCollection'), $('#copyPresentationCollectionSummary'), $('#whatsappPresentationCollection'), $('#clearPresentationCollection')];
  actionOrder.forEach(button => listActions.append(button));
  const listFeedback = document.createElement('p');
  listFeedback.className = 'preview-share-feedback'; listFeedback.setAttribute('role', 'status');
  $('.presentation-collection-actions').after(listFeedback);
  shareList.addEventListener('click', async () => {
    const selected = selectedPresentationProducts();
    if (!selected.length) return;
    const title = commitCustomerCollectionTitle(), url = publicCustomerCollectionUrl(selected, title);
    if (navigator.share) {
      try {await navigator.share({title:title || say('Lucra Marble · My List','Lucra Marble · Listem'), text:customerCollectionSummary(selected, title), url}); setText(listFeedback, say('Sharing completed.','Paylaşım tamamlandı.')); return;}
      catch (error) {if (error?.name === 'AbortError') {setText(listFeedback, say('Sharing cancelled.','Paylaşım iptal edildi.')); return;}}
    }
    await copyText(url, shareList, say('List link copied','Liste bağlantısı kopyalandı'));
  });
  const bundleFeedback = document.createElement('p');
  bundleFeedback.className = 'preview-share-feedback'; bundleFeedback.setAttribute('role', 'status');
  $('#productDialog .gallery-secondary-actions').after(bundleFeedback);
  const bundleShare = $('#shareProduct');
  const watchCopy = (button, feedback, message) => {
    new MutationObserver(() => {
      if (/copied|kopyalandı/i.test(button.textContent)) setText(feedback, message);
      else if (/ready|hazır/i.test(button.textContent)) setText(feedback, say('Copy dialog opened.','Kopyalama penceresi açıldı.'));
    }).observe(button, {childList:true});
  };
  watchCopy(bundleShare, bundleFeedback, say('Lot details and public link copied.','Lot bilgileri ve bağlantı kopyalandı.'));
  watchCopy($('#copyLink'), bundleFeedback, say('Lot page link copied.','Lot bağlantısı kopyalandı.'));
  // Capture the button before awaiting clipboard access; DOM event.currentTarget
  // is cleared after dispatch in the original async copy handler.
  $('#copyLink').addEventListener('click', async event => {
    event.stopImmediatePropagation();
    const button = event.currentTarget;
    if (currentProduct) await copyText(customerProductUrl(currentProduct), button, say('Link copied','Bağlantı kopyalandı'));
  }, true);
  watchCopy($('#sharePresentationCollection'), listFeedback, say('List link copied.','Liste bağlantısı kopyalandı.'));
  watchCopy($('#copyPresentationCollectionSummary'), listFeedback, say('List summary copied.','Liste özeti kopyalandı.'));
  watchCopy(shareList, listFeedback, say('List link copied.','Liste bağlantısı kopyalandı.'));
  $('#productDialog').addEventListener('close', () => setText(bundleFeedback, ''));

  // Keep failed catalogue photos recoverable, using the same original image element.
  document.addEventListener('error', event => {
    const image = event.target;
    if (!image.matches?.('#productGrid img[data-catalog-image]')) return;
    const container = image.closest('.card-image');
    let retry = container.querySelector('.preview-photo-retry');
    if (!retry) {
      retry = document.createElement('button'); retry.type = 'button';
      retry.className = 'preview-photo-retry'; retry.textContent = say('Retry photo','Tekrar dene');
      const name=image.closest('.card').querySelector('h3').textContent;
      retry.setAttribute('aria-label',say(`Retry photo for ${name}. Photo unavailable`,`${name} fotoğrafı yüklenemedi. Tekrar dene.`));
      retry.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation();
        const src = image.getAttribute('src'), srcset = image.getAttribute('srcset');
        retry.hidden = true; image.classList.remove('image-failed');
        container.classList.remove('image-error'); container.classList.add('is-loading');
        image.removeAttribute('srcset'); image.removeAttribute('src');
        requestAnimationFrame(() => {if (srcset) image.setAttribute('srcset', srcset); if (src) image.setAttribute('src', src);});
      });
      container.append(retry);
    }
    retry.hidden = false;
  }, true);
  document.addEventListener('load', event => {
    if (event.target.matches?.('#productGrid img[data-catalog-image]')) {
      const retry = event.target.closest('.card-image').querySelector('.preview-photo-retry');
      if (retry) retry.hidden = true;
    }
  }, true);
  ['#productGrid', '#presentationCollectionItems', '#dialogName'].forEach(selector => {
    new MutationObserver(update).observe($(selector), {childList:true});
  });
  // Async inventory loading invokes the wrapped prune before rendering these notices.
})();
