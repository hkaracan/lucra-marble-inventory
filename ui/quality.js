/* Responsive photo requests and accessible feedback without changing inventory actions. */
(() => {
  const grid = document.querySelector('#productGrid');
  // The grid uses equal columns. Read layout once before changing any image.
  function sizePhotos() {
    const first = grid.querySelector('.card-image');
    if (!first) return;
    const width = Math.ceil(first.getBoundingClientRect().width);
    if (!width) return;
    const columns = Number(document.body.dataset.previewColumns) || 2;
    const size = `${width}px`;
    [...grid.children].forEach((card, index) => {
      const image = card.querySelector('img[data-catalog-image]');
      if (!image) return;
      const eager = index < columns;
      const loading = eager ? 'eager' : 'lazy';
      const priority = eager ? 'high' : 'low';
      if (image.sizes !== size) image.sizes = size;
      if (image.fetchPriority !== priority) image.fetchPriority = priority;
      if (image.loading !== loading) image.loading = loading;
    });
  }
  grid.addEventListener('catalogue-rendered', sizePhotos);
  let lastWidth;
  new ResizeObserver(([entry]) => {
    if (lastWidth === entry.contentRect.width) return;
    lastWidth = entry.contentRect.width;
    sizePhotos();
  }).observe(grid);
  new MutationObserver(sizePhotos).observe(document.body, {attributes:true, attributeFilter:['data-preview-columns']});

  const count = document.querySelector('#resultCount');
  count.setAttribute('role', 'status');
  count.setAttribute('aria-live', 'polite');
  count.setAttribute('aria-atomic', 'true');
  const loading = document.querySelector('#galleryLoadingLabel');
  loading.setAttribute('role', 'status');
  loading.setAttribute('aria-live', 'polite');
})();
