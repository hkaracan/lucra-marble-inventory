(() => {
  const commonJs = typeof module !== 'undefined' && module.exports;
  const { totals } = commonJs ? require('./sizing.js') : window.LucraSizing;

  const { status } = commonJs ? require('./lot-metadata.js') : window.LucraLotMetadata;

  function inventoryStatistics(products) {
    const { bundles, area, missingArea } = totals(products);
    const photos = new Set();
    for (const product of products) {
      // The raw snapshot keeps slab and supplementary photos in separate lists.
      for (const { fileId } of product.images ?? []) {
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

  window.LucraInventoryStatistics = products => {
    const snapshot = document.querySelector('#catalogueStockSnapshot');
    if (!snapshot) return;

    const numberFormat = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 0 });
    const { bundles, available, photos, area, missingArea } = inventoryStatistics(products);
    const lotValue = snapshot.querySelector('[data-stock="bundles"]');
    lotValue.textContent = numberFormat.format(bundles);
    lotValue.previousElementSibling.textContent = t(bundles === 1 ? 'bundleSingular' : 'bundles');
    snapshot.querySelector('[data-stock="available"]').textContent = numberFormat.format(available);
    const photoValue = snapshot.querySelector('[data-stock="photos"]');
    photoValue.textContent = numberFormat.format(photos);
    photoValue.previousElementSibling.textContent = t(photos === 1 ? 'slabPhoto' : 'slabPhotos');
    const areaValue = snapshot.querySelector('[data-stock="area"]');
    areaValue.textContent = area === null ? '—' : `${numberFormat.format(area)} m²`;
    areaValue.previousElementSibling.textContent = t(missingArea && area !== null ? 'knownArea' : 'listedArea');
    snapshot.hidden = false;
  };
})();
