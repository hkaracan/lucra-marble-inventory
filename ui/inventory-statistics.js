(() => {
  const commonJs = typeof module !== 'undefined' && module.exports;
  const { totals } = commonJs ? require('./sizing.js') : window.LucraSizing;

  function inventoryStatistics(products) {
    const { bundles, area, missingArea } = totals(products);
    const photos = new Set();
    for (const product of products) {
      // The raw snapshot keeps slab and supplementary photos in separate lists.
      for (const { fileId } of product.images ?? []) {
        if (typeof fileId === 'string' && fileId.trim()) photos.add(fileId.trim());
      }
    }
    return { bundles, photos: photos.size, area: missingArea > 0 && missingArea === bundles ? null : area, missingArea };
  }

  if (commonJs) {
    module.exports = inventoryStatistics;
    return;
  }

  const numberFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
  window.LucraInventoryStatistics = products => {
    const snapshot = document.querySelector('#catalogueStockSnapshot');
    if (!snapshot) return;

    const { bundles, photos, area, missingArea } = inventoryStatistics(products);
    snapshot.querySelector('[data-stock="bundles"]').textContent = numberFormat.format(bundles);
    snapshot.querySelector('[data-stock="photos"]').textContent = numberFormat.format(photos);
    const areaValue = snapshot.querySelector('[data-stock="area"]');
    areaValue.textContent = area === null ? '—' : `${numberFormat.format(area)} m²`;
    areaValue.previousElementSibling.textContent = missingArea && area !== null ? 'Known area' : 'Total area';
    snapshot.hidden = false;
  };
})();
