// Some feeds put every photograph into extraImages. Recover only named
// series, without turning a filename or gallery position into a slab ID.
(function (root) {
  function sequence(image, code) {
    const stem = (image.name || image.label || '').replace(/\.[^.]+$/, '').trim();
    const block = /^([a-z]+\d+)\s*[-_]\s*([1-9]\d*)$/i.exec(stem);
    if (block && block[1].toUpperCase() === code) return Number(block[2]);
    const view = /^([1-9]\d*)\s*\(\d+\)$/.exec(stem);
    if (view) return Number(view[1]);
    const side = /^bundle\s+\d+\s*\(\s*([1-9]\d*)\s+(dry|wet)\s*\)$/i.exec(stem);
    return side ? Number(side[1]) : null;
  }

  function groups(product) {
    const slabs = product.images || [];
    const extras = product.extraImages || [];
    if (slabs.length || !extras.length) return {slabs, extras};

    const code = String(product.code || '').trim().toUpperCase();
    const numbered = [], other = [];
    for (const image of extras) {
      const seriesNumber = sequence(image, code);
      if (seriesNumber) numbered.push({...image, seriesNumber});
      else other.push(image);
    }
    if (new Set(numbered.map(image => image.seriesNumber)).size < 2) return {slabs, extras};
    numbered.sort((a,b) => a.seriesNumber - b.seriesNumber);
    return {slabs:numbered, extras:other};
  }

  function cardImages(product) {
    const images = product.images || [];
    const slabs = images.filter(image => image.type === 'slab');
    if (slabs.length <= 1) return images;
    // Returning from the first slab must reach the cover again, without
    // changing any existing slab index or the order in the full gallery.
    const cover = product.thumbnailSource==='landscape-extra' &&
      images.find(image=>image.type==='extra' && image.fileId===product.thumbnailFileId);
    return cover ? [...slabs,cover] : slabs;
  }

  const api = {groups, cardImages};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LucraCataloguePhotos = api;
})(typeof window !== 'undefined' ? window : this);
