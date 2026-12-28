// Use the same resolved category for the menu, the staff report and results.
(() => {
  const other = {id:'other', label:document.documentElement?.lang === 'tr' ? 'Diğer' : 'Other'};
  const categories = [...lucraMaterialCategories.categories,other].map(c=>({...c,
    label:window.LucraInventorySearch?.label?.(c.label,document.documentElement?.lang==='tr')||c.label}));
  const labels = new Map(categories.map(c=>[c.id,c.label]));
  const storageKey = window.LucraProjects?.keys.category || 'lucraMaterialCategory';
  let selected='all';
  try {
    const saved=localStorage.getItem(storageKey);
    if (!sharedCollectionActive && labels.has(saved)) selected=saved;
  } catch {}
  const categoryOf = window.LucraMaterials.category;
  const remember = () => {
    if (sharedCollectionActive || window.LucraResults?.active || document.body.classList.contains('sales-mode')) return;
    try { localStorage.setItem(storageKey,selected); } catch {}
  };
  window.lucraMatchesMaterialCategory = lot => selected==='all' || categoryOf(lot)===selected;
  window.LucraMaterialCategory = {get:()=>selected,set:(value,save=false)=>{selected=labels.has(value)?value:'all';if(save)remember();}};
  const menu=document.createElement('select');
  menu.id='materialFilter';
  menu.className='preview-material-categories';
  menu.setAttribute('aria-label',document.documentElement?.lang==='tr'?'Malzeme':'Material');
  const options = new Map();
  for (const category of [{id:'all',label:document.documentElement?.lang==='tr'?'Tüm malzemeler':'All materials'},...categories]) {
    const option=document.createElement('option');
    option.value=category.id;
    option.textContent=category.label;
    options.set(option.value,option);
    menu.append(option);
  }
  menu.addEventListener('change',()=>{selected=menu.value;remember();render();});
  const statuses=document.querySelector('#inventoryFilters');
  const field=document.querySelector('#materialField');
  if(field)field.append(menu);
  else statuses.before(menu); // Classic keeps its original in-line menu.

  // The shortcuts and the filter panel share the same selection and change event.
  const strip=document.querySelector('#materialStrip');
  if(strip){
    const shortcuts=new Map();
    for (const [key,option] of options){
      const button=document.createElement('button');
      button.type='button';
      button.dataset.material=key;
      button.textContent=key==='all'?(language==='tr'?'Tümü':'All'):option.textContent;
      button.addEventListener('click',()=>{
        menu.value=key===selected?'all':key;
        menu.dispatchEvent(new Event('change',{bubbles:true}));
      });
      strip.append(button);
      shortcuts.set(key,button);
    }
    grid.addEventListener('catalogue-rendered',()=>{
      strip.hidden=false;
      for(const [key,button] of shortcuts){
        button.hidden=options.get(key).disabled;
        button.setAttribute('aria-pressed',String(key===selected));
      }
      const active=shortcuts.get(selected);
      const left=active.offsetLeft;
      if(selected==='all')strip.scrollLeft=0;
      else if(left<strip.scrollLeft || left+active.offsetWidth>strip.scrollLeft+strip.clientWidth)
        strip.scrollLeft=left-16;
    });
  }
  const review=document.createElement('p');
  review.className='sales-only preview-category-review';
  document.querySelector('#healthSummary').before(review);
  const originalFilter=filteredProducts;
  filteredProducts=(query,partial,filters)=>originalFilter(query,partial,filters).filter(lot=>{
    const choice=filters?.category??selected;
    return choice==='all'||categoryOf(lot)===choice;
  });
  const originalEntries=activeFilterEntries;
  activeFilterEntries=model=>{
    const entries=originalEntries(model);
    const category=model?.category??selected;
    if (category!=='all') entries.unshift({key:'material-category',label:'Material: '+labels.get(category)});
    return entries;
  };
  const originalClear=clearSingleFilter;
  clearSingleFilter=key=>{
    if(key==='material-category'){selected='all';remember();render();}
    else originalClear(key);
  };
  const originalReset=resetAllFilters;
  resetAllFilters=(...args)=>{selected='all';remember();return originalReset(...args);};
  const originalRender=render;
  render=(...args)=>{
    const scoped=sharedCollectionActive ? products.filter(p=>sharedCollectionKeys.has(productKey(p))) : products;
    const counts=new Map();
    for (const lot of scoped) {
      const type=categoryOf(lot);
      counts.set(type,(counts.get(type)||0)+1);
    }
    if (!window.LucraResults?.active && selected!==window.LucraProjects?.savedCategory && products.length && selected!=='all' && !counts.has(selected)) {selected='all';remember();}
    for (const [key,option] of options) {
      option.hidden=key!=='all' && !counts.has(key);
      option.disabled=option.hidden;
    }
    menu.value=selected;
    const unmatched=[...new Set(scoped.filter(p=>categoryOf(p)==='other').map(p=>p.name))];
    review.hidden=!unmatched.length;
    review.textContent=unmatched.length ? unmatched.length+' material '+(unmatched.length===1?'name needs':'names need')+' a category: '+unmatched.join(', ')+'. These lots appear in Other and All.' : '';
    return originalRender(...args);
  };
  if(products.length) render();
})();
