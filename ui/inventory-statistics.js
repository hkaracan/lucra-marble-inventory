(() => {
  const commonJs = typeof module !== 'undefined' && module.exports;
  const { totals } = commonJs ? require('./sizing.js') : window.LucraSizing;

  const { status } = commonJs ? require('./lot-metadata.js') : window.LucraLotMetadata;

  const { groups } = commonJs ? require('./catalogue-photos.js') : window.LucraCataloguePhotos;

  function inventoryStatistics(products) {
    const { bundles, area, missingArea } = totals(products);
    const photos = new Set();
    for (const product of products) {
      // Normalized lots mix slab and extra photos. Raw snapshots keep them separate.
      for (const { fileId, type } of groups(product).slabs) {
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
    // Lots with bundle views only still have useful reference photos.
    const references = photos ? 0 : new Set(products.flatMap(p =>
      (p.images || []).filter(image => image.type === 'extra' && image.fileId).map(image => image.fileId))).size;
    const lotValue = snapshot.querySelector('[data-stock="bundles"]');
    lotValue.textContent = numberFormat.format(bundles);
    lotValue.previousElementSibling.textContent = t(bundles === 1 ? 'bundleSingular' : 'bundles');
    snapshot.querySelector('[data-stock="available"]').textContent = numberFormat.format(available);
    const photoValue = snapshot.querySelector('[data-stock="photos"]');
    photoValue.textContent = numberFormat.format(photos || references);
    const photoUnit = references ? t(references === 1 ? 'referencePhoto' : 'referencePhotos') :
      t(photos === 1 ? 'slabPhoto' : 'slabPhotos');
    photoValue.previousElementSibling.textContent = photoUnit;
    const areaValue = snapshot.querySelector('[data-stock="area"]');
    const areaText = area === null ? '—' : `${numberFormat.format(LucraUnits.areaValue(area))} ${LucraUnits.area}`;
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
    photosLabel.textContent = photoValue.textContent + ' ' + photoUnit;
    const areaLabel = document.createElement('span');
    areaLabel.textContent = area === null ? t('areaUnavailable') :
      areaText + (missingArea || available<bundles ? ' ' + t('areaListedSuffix') : '');
    const [length,width]=slabRequirements();
    if(length || width){
      const matches=products.map(p=>LucraSizing.sizeMatch(p,length,width));
      const known=matches.filter(m=>m.area!=null);
      const sum=known.reduce((n,m)=>n+m.area,0);
      if(known.length){
        const atLeast=matches.every(m=>m.areaComplete)?'':'≥ ';
        areaLabel.textContent=atLeast+numberFormat.format(LucraUnits.areaValue(sum))+' '+LucraUnits.area+
          (language==='tr'?' uygun':' matching');
      }else areaLabel.textContent=t('areaUnavailable');
    }
    figures.append(photosLabel, ' ', areaLabel);
    summary.append(' ', figures);
  };
})();
