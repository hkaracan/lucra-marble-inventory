/* Material taxonomy is maintained separately from generated stock data. */
(() => {
  const taxonomy = lucraMaterialCategories;
  // Availability words in Drive names do not change the material category.
  const normalize = value => canonicalProductName(String(value ?? '').replace(/^\s*sold\b[\s-]+/i, '')).toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  const assignments = new Map(Object.entries(taxonomy.materials).map(([name, category]) => [normalize(name), category]));
  // Other is a view of the unmapped names, never an assignment in the taxonomy.
  const other = {id:'other', label:document.documentElement?.lang === 'tr' ? 'Diğer' : 'Other'};
  const categories = [...taxonomy.categories, other];
  const labels = new Map(categories.map(category => [category.id, category.label]));
  const storageKey = 'lucraMaterialCategory';
  let selected = 'all';
  try { const saved = localStorage.getItem(storageKey); if (!sharedCollectionActive && labels.has(saved)) selected = saved; } catch {}
  const categoryOf = product => assignments.get(normalize(product.name)) || other.id;
  window.lucraMatchesMaterialCategory = product => selected === 'all' || categoryOf(product) === selected;
  window.LucraMaterialCategory = {get:()=>selected, set:value=>{selected=value==='all'||labels.has(value)?value:'all';}};
  const remember = () => {if(document.body.classList.contains('sales-mode'))return;try {localStorage.setItem(storageKey, selected);} catch {}};
  const bar = document.createElement('div');
  bar.className = 'preview-material-categories';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Material categories');
  for (const category of [{id:'all', label:'All'}, ...categories]) {
    const button = document.createElement('button');
    button.hidden = category === other;
    button.type = 'button';
    button.className = 'preview-material-category';
    button.dataset.category = category.id;
    button.textContent = category.label;
    button.setAttribute('aria-pressed', String(category.id === selected));
    button.addEventListener('click', () => {
      selected = category.id;
      remember();
      render();
    });
    bar.append(button);
  }
  const statuses = document.querySelector('#inventoryFilters');
  statuses.before(bar);
  document.querySelector('#catalogQuickFilters').append(statuses);
  const review = document.createElement('p');
  review.className = 'sales-only preview-category-review';
  document.querySelector('#healthSummary').before(review);
  const originalFilter = filteredProducts;
  filteredProducts = function(...args) { return originalFilter(...args).filter(window.lucraMatchesMaterialCategory); };
  const originalEntries = activeFilterEntries;
  activeFilterEntries = function() {
    const entries = originalEntries();
    if (selected !== 'all') entries.unshift({key:'material-category', label:`Material: ${labels.get(selected)}`});
    return entries;
  };
  const originalClear = clearSingleFilter;
  clearSingleFilter = function(key) {
    if (key === 'material-category') { selected = 'all'; remember(); render(); }
    else originalClear(key);
  };
  const originalReset = resetAllFilters;
  resetAllFilters = function(...args) { selected = 'all'; remember(); return originalReset(...args); };
  const originalRender = render;
  // Reveal a saved choice or reset inside the horizontal strip only.
  function revealSelection() {
    if (!bar.clientWidth || bar.scrollWidth <= bar.clientWidth) return;
    const active = bar.querySelector('[aria-pressed="true"]:not([hidden])');
    if (!active) return;
    const edge = bar.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    if (rect.left < edge.left || rect.right > edge.right) {
      bar.scrollLeft += (rect.left + rect.right - edge.left - edge.right) / 2;
    }
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(revealSelection).observe(bar);
  let lastSelection;
  render = function(...args) {
    const unmatched = [...new Set(products.filter(product => categoryOf(product) === other.id).map(product => product.name))];
    if (products.length && !unmatched.length && selected === other.id) {
      selected = 'all';
      remember();
    }
    bar.querySelectorAll('button').forEach(button => {
      if (button.dataset.category === other.id) button.hidden = !unmatched.length;
      const active = button.dataset.category === selected;
      button.setAttribute('aria-pressed', String(active));
    });
    if (products.length && lastSelection !== selected) {
      lastSelection = selected;
      if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(revealSelection);
    }
    review.hidden = unmatched.length === 0;
    review.textContent = unmatched.length ? `${unmatched.length} material ${unmatched.length===1?'name needs':'names need'} a category: ${unmatched.join(', ')}. These lots appear in Other and All.` : '';
    return originalRender(...args);
  };
  if (products.length) render();
})();
