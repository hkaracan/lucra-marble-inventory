/* A listed size must fit both requirements on the same slab. */
(() => {
  const originalSize = document.querySelector('#dimensionFilter');
  // Keep the existing size text lookup in More filters.
  if(document.body.classList.contains('mobile-preview')) originalSize.closest('label').querySelector('span').textContent=language==='tr'?'Listelenen ölçü':'Listed size';
  const group = document.createElement('fieldset');
  group.className = 'preview-dimension-fields';
  group.innerHTML = '<legend>Minimum slab dimensions (cm)</legend><div><label for="minSlabLength">Minimum length<input id="minSlabLength" type="number" min="0" step="any" inputmode="decimal" placeholder="e.g. 290" aria-describedby="slabDimensionHint"></label><label for="minSlabWidth">Minimum width<input id="minSlabWidth" type="number" min="0" step="any" inputmode="decimal" placeholder="e.g. 190" aria-describedby="slabDimensionHint"></label></div><p id="slabDimensionHint">Rotation allowed. Slab limits apply to fitting slabs. Lot area limits apply to the whole lot.</p>';
  if(language==='tr'){
    group.querySelector('legend').textContent='Minimum plaka ölçüleri (cm)';
    group.querySelector('label').firstChild.textContent='Minimum uzunluk';
    group.querySelector('label:last-child').firstChild.textContent='Minimum genişlik';
    group.querySelector('p').textContent='Döndürülebilir. Adet sınırları uygun plakalara, lot alanı sınırları lotun tamamına uygulanır.';
  }
  const areaHint=document.createElement('small');
  areaHint.id='fitAreaHint';
  areaHint.textContent=language==='tr'?'Yalnızca ölçüye uyan plakalar, ölçü girmezseniz tüm lot sayılır. Tek lot yetmezse uyumlu lotlar birlikte önerilir.':
    'Only fitting slabs count. Leave dimensions blank to count the whole lot. If one lot falls short, we’ll look for compatible lots to combine.';
  const waste=document.createElement('label');
  waste.className='waste-field';
  waste.append(language==='tr'?'Fire payı':'Waste allowance',LucraNeeds.allowanceSelect());
  const select=waste.querySelector('select');
  select.id='waste';
  select.addEventListener('change',()=>render());
  const breakdown=document.createElement('output');
  breakdown.id='areaBreakdown';
  breakdown.setAttribute('aria-live','polite');
  group.append(minFitArea.closest('label'),waste,breakdown,areaHint);
  const limits = document.createElement('details');
  limits.className='size-limits';
  limits.innerHTML='<summary>'+(language==='tr'?'Ölçü ve adet':'Size and quantity')+'</summary><div></div>';
  const panel=document.querySelector('#advancedFilters');
  panel.insertBefore(limits,document.querySelector('#clearFilters'));
  limits.lastElementChild.append(group,...[minSlabs,maxSlabs,minArea,maxArea].map(input=>input.closest('label')));
  grid.addEventListener('catalogue-ready',()=>{
    if(slabRequirements().some(n=>n>0)||minFitArea.value||minArea.value||maxArea.value)limits.open=true;
  },{once:true});
  const length = group.querySelector('#minSlabLength'), width = group.querySelector('#minSlabWidth');
  // Some number inputs discard a typed comma before the input event. Keep the
  // decimal keyboard and normalize the separator before the drawer reads it.
  const decimals = [length,width,minArea,maxArea,minFitArea];
  for(const field of decimals){
    field.type='text';
    field.dataset.inputPattern=field.pattern=field.step==='0.01'?'[0-9]+|[0-9]*[.][0-9]{1,2}0*':'[0-9]+|[0-9]*[.][0-9]{1,6}0*';
    field.title=language==='tr'?'Örnek 12,5 veya 12.5':'Example 12.5 or 12,5';
  }
  panel.addEventListener('input',({target})=>{
    if(!decimals.includes(target))return;
    target.pattern=target.dataset.inputPattern;
    if([minFitArea,minArea,maxArea].includes(target)){
      // Do not rewrite a comma before the third digit has been entered.
      const parsed=LucraUnits.areaInput(target.value);
      if(/^[\d., \u00a0\u202f]+$/.test(target.value)&&new RegExp('^(?:'+target.pattern+')$').test(parsed))
        target.pattern+='|'+target.value.replaceAll('.','[.]');
      return;
    }
    if(!target.value.includes(','))return;
    const {selectionStart,selectionEnd}=target;
    target.value=target.value.replaceAll(',','.');
    target.setSelectionRange(selectionStart,selectionEnd);
  },true);
  const storageKey = window.LucraProjects?.keys.size || 'lucraSlabDimensions';
  const save = () => { if (!sharedCollectionActive && !window.LucraResults?.active && !document.body.classList.contains('sales-mode')) try {localStorage.setItem(storageKey, JSON.stringify({length:LucraUnits.read(length), width:LucraUnits.read(width)}));} catch {} };
  window.persistSlabDimensions=save;
  if (!sharedCollectionActive) try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    for (const [field, value] of [[length,saved.length],[width,saved.width]]) if (typeof value === 'string' && Number.isFinite(Number(value)) && Number(value) >= 0) LucraUnits.write(field,value);
  } catch {}
  const minimum = field => field.validity.valid && field.value.trim() ? Number(field.value) : 0;
  [length,width].forEach(field => field.addEventListener('input', () => {save(); render();}));
  const originalEntries = activeFilterEntries;
  activeFilterEntries = function(model) {
    const entries = originalEntries(model);
    if(model)return entries; // Saved result summaries already include both minima.
    for (const [field,label] of [[length,language==='tr'?'Minimum uzunluk':'Minimum length'],[width,language==='tr'?'Minimum genişlik':'Minimum width']]) if (minimum(field) > 0) entries.push({key:field.id,label:`${label}: ${field.value} ${LucraUnits.length}`});
    return entries;
  };
  const originalClear = clearSingleFilter;
  clearSingleFilter = function(key) {
    if (key === length.id || key === width.id) { (key === length.id ? length : width).value = ''; save(); render(); }
    else return originalClear(key);
  };
  const originalReset = resetAllFilters;
  resetAllFilters = function(...args) {length.value = ''; width.value = ''; save(); return originalReset(...args);};
  document.querySelector('#clearFilters').addEventListener('click', event => {event.stopImmediatePropagation(); resetAllFilters();}, true);
})();
