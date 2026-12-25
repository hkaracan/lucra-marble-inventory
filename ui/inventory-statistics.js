(() => {
  const commonJs = typeof module !== 'undefined' && module.exports;
  const { totals } = commonJs ? require('./sizing.js') : window.LucraSizing;

  const { status } = commonJs ? require('./lot-metadata.js') : window.LucraLotMetadata;

  function inventoryStatistics(products) {
    const { bundles, area, missingArea } = totals(products);
    const photos = new Set();
    for (const product of products) {
      // Normalized lots mix slab and extra photos. Raw snapshots keep them separate.
      for (const { fileId, type } of product.images ?? []) {
        if (type && type !== 'slab') continue;
        if (typeof fileId === 'string' && fileId.trim()) photos.add(fileId.trim());
      }
    }
    const available = products.filter(product => status(product) === 'available').length;
    return { bundles, available, photos: photos.size, area: missingArea > 0 && missingArea === bundles ? null : area, missingArea };
  }

  if (commonJs) {
    module.exports = inventoryStatistics;
    return;
  }

  window.LucraInventoryStatistics = (products, summary) => {
    const snapshot = document.querySelector('#catalogueStockSnapshot');
    if (!snapshot) return;

    const numberFormat = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 2 });
    snapshot.setAttribute('aria-label', t('inventorySummary'));
    const { bundles, available, photos, area, missingArea } = inventoryStatistics(products);
    const lotValue = snapshot.querySelector('[data-stock="bundles"]');
    lotValue.textContent = numberFormat.format(bundles);
    lotValue.previousElementSibling.textContent = t(bundles === 1 ? 'bundleSingular' : 'bundles');
    snapshot.querySelector('[data-stock="available"]').textContent = numberFormat.format(available);
    const photoValue = snapshot.querySelector('[data-stock="photos"]');
    photoValue.textContent = numberFormat.format(photos);
    const photoUnit = t(photos === 1 ? 'slabPhoto' : 'slabPhotos');
    photoValue.previousElementSibling.textContent = photoUnit;
    const areaValue = snapshot.querySelector('[data-stock="area"]');
    const areaText = area === null ? '—' : `${numberFormat.format(area)} m²`;
    areaValue.textContent = areaText;
    areaValue.previousElementSibling.textContent = t(missingArea && area !== null ? 'knownArea' : 'listedArea');
    snapshot.hidden = false;

    if (!summary) return;
    const coverage = document.querySelector('#stockCoverage');
    coverage.hidden = !missingArea || area === null;
    coverage.textContent = coverage.hidden ? '' : t('areaCoverage')
      .replace('{known}', bundles - missingArea).replace('{lots}', bundles);
    if (!bundles) return;

    const figures = document.createElement('span');
    figures.className = 'stock-figures';
    const photosLabel = document.createElement('span');
    photosLabel.textContent = numberFormat.format(photos) + ' ' + photoUnit;
    const areaLabel = document.createElement('span');
    areaLabel.textContent = area === null ? t('areaUnavailable') :
      areaText + (missingArea ? ' ' + t('areaListedSuffix') : '');
    figures.append(photosLabel, ' ', areaLabel);
    summary.append(' ', figures);
  };
})();
