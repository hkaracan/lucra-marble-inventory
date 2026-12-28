/* One set of controls. While the dialog is open only the prospective count
   reads their draft values. The stock grid continues to use the applied snapshot. */
(() => {
  const $=id=>document.getElementById(id);
  const sheet=$('previewFilters'),panel=$('advancedFilters'),apply=$('previewApply');
  const tr=language==='tr';
  const label=(en,turkish)=>tr?turkish:en;
  const menu=$('materialFilter');
  let before,draft,scroll,drag,moreColours=false;
  const moves=[];
  function move(node,parent){
    const marker=document.createComment('filter position');
    node.before(marker);
    moves.push(()=>marker.replaceWith(node));
    parent.append(node);
  }
  function create(parent,tag,cls,text){
    const node=document.createElement(tag);
    node.className=cls;
    if(tag==='button')node.type='button';
    if(text)node.textContent=text;
    parent.append(node);
    moves.push(()=>node.remove());
    return node;
  }
  const count=({fields:f,status,colours}=before||catalogueChoices())=>[
    status!=='all',colours.choices.length, +f.minSlabLength||+f.minSlabWidth,
    f.minSlabs||f.maxSlabs, f.minFitArea, f.minArea||f.maxArea,f.dimensionFilter,
    ...[...Object.keys(catalogueFacetFields),'packingFilter','mediaFilter'].map(k=>f[k]!=='all')
  ].filter(Boolean).length;
  const finish=surfaceFilter.closest('label');
  const size=panel.querySelector('.size-limits');
  const sort=sortSelect.closest('label');
  const palette=$('colourOptions');
  const expand=(el,text)=>{const d=create(el,'details','drawer-more');create(d,'summary','',text);return d};
  function layout(){
    const available=document.querySelector('#inventoryFilters [data-filter=available]');
    const lead=create(panel,'div','drawer-availability');
    move(available,lead);
    const status=create(lead,'button','drawer-status');
    status.onclick=()=>{others.open=true;others.scrollIntoView({block:'nearest'});};
    move(palette,panel);
    const clear=create(palette.querySelector('h3'),'button','drawer-clear',label('Clear','Temizle'));
    clear.onclick=()=>{draft.colours.choices=[];refresh()};
    const more=create(palette,'button','drawer-colours',label('More','Diğer'));
    more.onclick=()=>{moreColours=!moreColours;refresh()};
    move(finish,panel);
    move(size,panel);
    const sizeBody=size.querySelector(':scope > div');
    const extra=expand(sizeBody,label('Slab count and area','Plaka adedi ve alan'));
    const limits=create(extra,'div','drawer-numbers');
    for(const field of [minSlabs,maxSlabs,minArea,maxArea])move(field.closest('label'),limits);
    extra.open=[minSlabs,maxSlabs,minArea,maxArea].some(el=>el.value);
    const others=expand(panel,label('More filters','Diğer filtreler'));
    others.classList.add('drawer-other');
    move($('catalogQuickFilters'),others);
    for(const el of [menu,dimensionFilter,thicknessFilter,patternFilter,intensityFilter,packingFilter,mediaFilter])move(el.closest('label'),others);
    others.open=!!dimensionFilter.value||[thicknessFilter,patternFilter,intensityFilter,packingFilter,mediaFilter].some(el=>el.value!=='all');
    move(sort,panel);
    const hint=create(panel,'p','drawer-hint',label('Slabs may be rotated. Quantity filters count matching slabs per lot. Lot area limits cover all slabs.','Plakalar döndürülebilir. Adet filtresi her lottaki uygun plakaları sayar. Lot alanı tüm plakaları kapsar.'));
    hint.hidden=true;
    sizeBody.append(hint);
    size.ontoggle=()=>{hint.hidden=!extra.open;};
    extra.ontoggle=()=>{hint.hidden=!extra.open;};
    moves.push(()=>{size.ontoggle=null});
    for(const [field,en,tu] of [[surfaceFilter,'Surface finish','Yüzey işlemi'],[sortSelect,'Sort by','Sıralama']]){
      field.closest('label').querySelector('span').textContent=label(en,tu);
    }
    surfaceFilter.options[0].textContent=label('Any finish','Tüm yüzeyler');
    palette.querySelector('h3').firstChild.textContent=label('Color','Renk');
    veinToggle.nextElementSibling.textContent=label('Include vein colors','Damar renklerini dahil et');
    for(const [id,en,tu] of [['minSlabLength','Min. length','Min. uzunluk'],['minSlabWidth','Min. width','Min. genişlik']]){
      const input=$(id);
      input.parentElement.firstChild.textContent=label(en,tu);
      create(input.parentElement,'span','cm-unit',LucraUnits.length);
    }
  }
  function refresh(){
    if(!before)return;
    draft.fields=catalogueChoices().fields;
    draft.category=menu.value;
    draft.colours.veins=veinToggle.checked;
    const {status,colours}=draft;
    const other=!['all','available'].includes(status);
    const statusBtn=sheet.querySelector('.drawer-status');
    statusBtn.hidden=!other;
    for(const button of panel.querySelectorAll('[data-filter]')){
      const active=button.dataset.filter===status;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
      if(active&&other)statusBtn.textContent=button.textContent;
    }
    const available=new Set(scopedStock().flatMap(p=>[p.baseColour,...(colours.veins?p.veinColours:[])]));
    const selected=colours.choices;
    const buttons=[...palette.querySelectorAll('[data-colour]')];
    let shown=0;
    for(const button of buttons){
      const value=button.dataset.colour;
      const active=selected.includes(value);
      button.hidden=!value||(!available.has(value)&&!active);
      if(!button.hidden)button.hidden=++shown>5&&!moreColours&&!active;
      button.setAttribute('aria-pressed',String(active));
    }
    const toggle=palette.querySelector('.drawer-colours');
    toggle.hidden=shown<=5;
    toggle.textContent=moreColours?label('Less','Daha az'):label('More','Diğer');
    toggle.setAttribute('aria-expanded',String(moreColours));
    palette.querySelector('.drawer-clear').hidden=!selected.length;
    const n=filteredProducts(search.value,false,draft).length;
    const combined=!n && +draft.fields.minFitArea>0 && window.LucraAreaOffers?.find(draft).choices.length;
    apply.textContent=combined?label('Show combined options','Birleşik seçenekleri göster'):
      tr?n+' lot göster':'Show '+n+' '+(n===1?'lot':'lots');
  }
  function write(model){
    for(const [id,value] of Object.entries(model.fields))LucraUnits.write($(id),value);
    menu.value=model.category;
    veinToggle.checked=model.colours.veins;
  }
  function begin(){
    if(before)end();
    before=catalogueChoices();
    draft=structuredClone(before);
    scroll=[scrollX,scrollY];moreColours=false;
    if(slabRequirements().some(n=>n>0)||minFitArea.value||minArea.value||maxArea.value)size.open=true;
    layout();
    // Include accent-only swatches on demand without changing applied swatches.
    renderColours(true);
    moreSwatches.hidden=false;
    refresh();
    if(!history.state?.lucraDrawer)history.pushState({...history.state,lucraDrawer:true},'',location.href);
    document.documentElement.classList.add('filter-modal');
  }
  function end(){
    if(!before)return;
    const sales=document.body.classList.contains('sales-mode');
    if(!sales){write(before);setCatalogStatusFilter(before.status);}
    before=draft=null;
    for(const undo of moves.reverse())undo();
    moves.length=0;
    if(!sales)renderColours();
    document.documentElement.classList.remove('filter-modal');
    if(history.state?.lucraDrawer)history.back();
    window.scrollTo({left:scroll[0],top:scroll[1],behavior:'instant'});
  }
  for(const name of ['input','change'])panel.addEventListener(name,event=>{
    if(!before)return;
    event.stopImmediatePropagation();
    refresh();
  },true);
  panel.addEventListener('click',event=>{
    if(!before)return;
    const button=event.target.closest('[data-filter],[data-colour]');
    if(!button)return;
    event.stopImmediatePropagation();
    const {filter,colour}=button.dataset;
    if(filter)draft.status=draft.status===filter?'all':filter;
    else{
      const selected=draft.colours.choices;
      draft.colours.choices=selected.includes(colour)?selected.filter(c=>c!==colour):[...selected,colour];
    }
    refresh();
  },true);
  // The sheet is parsed after the initial language pass in app.js.
  $('previewFiltersTitle').textContent=t('moreFilters');
  $('colourRow').setAttribute('aria-label',label('Base colors','Zemin renkleri'));
  $('extraColours').setAttribute('aria-label',label('More colors','Diğer renkler'));
  sheet.querySelector('[data-preview-close]').setAttribute('aria-label',label('Close filters','Filtreleri kapat'));
  $('previewReset').textContent=label('Reset filters','Filtreleri sıfırla');
  $('previewReset').onclick=()=>{
    for(const key of Object.keys(draft.fields)){
      if(key!=='sortSelect')draft.fields[key]=$(key).tagName==='SELECT'?'all':'';
    }
    draft.category='all';draft.status='all';draft.colours={choices:[],veins:false};
    write(draft);refresh();
  };
  apply.setAttribute('aria-live','polite');
  apply.onclick=()=>{
    for(const input of size.querySelectorAll('input')){
      if(!input.validity.valid){input.closest('details').open=true;size.open=true;input.reportValidity();return;}
    }
    refresh();
    const next=draft;
    sheet.close();
    end();
    setApplied(next);
    render();
  };
  function setApplied(next){
    write(next);
    restoreColours(next.colours);
    LucraMaterialCategory.set(next.category,true);
    setCatalogStatusFilter(next.status);
    persistSlabDimensions();
  }
  sheet.addEventListener('cancel',event=>{event.preventDefault();sheet.close()});
  window.addEventListener('popstate',()=>{if(sheet.open&&!history.state?.lucraDrawer)sheet.close()});
  sheet.addEventListener('touchstart',event=>{
    const body=$('previewFilterBody');
    drag=body.scrollTop<=0||event.target.closest('header')?event.touches[0]:null;
  },{passive:true});
  sheet.addEventListener('touchcancel',()=>{drag=null});
  sheet.addEventListener('touchend',event=>{
    if(!drag)return;
    const touch=event.changedTouches[0], x=touch.clientX-drag.clientX,y=touch.clientY-drag.clientY;
    if((innerWidth<=720?y:x)>70 && Math.abs(innerWidth<=720?x:y)<50)sheet.close();
    drag=null;
  });
  const edit=document.createElement('button');
  edit.type='button';edit.className='secondary';edit.id='editFilters';
  edit.textContent=label('Edit filters','Filtreleri düzenle');
  edit.onclick=()=>advancedFiltersToggle.click();
  emptyClearFilters.before(edit);
  window.LucraDrawer={begin,end,count,setApplied,applied:()=>before};
  // Restore supported URL fields once. Retired Bookmatching keys have no effect.
  grid.addEventListener('catalogue-ready',()=>{
    if(sharedCollectionActive||window.LucraResults?.active||document.body.classList.contains('sales-mode'))return;
    const link=new URL(location.href);
    const params=link.searchParams;
    for(const key of [...params.keys()])if(/^bookmatch(ed|ing)?(filter)?$/i.test(key))params.delete(key);
    for(const id of Object.keys(catalogueChoices().fields)){
      const field=$(id),value=params.get(id);
      if(!value)continue;
      params.delete(id);
      if(field.tagName==='SELECT'){
        if([...field.options].some(option=>option.value===value))field.value=value;
      }else if(field===dimensionFilter)LucraUnits.write(field,value);
      else if(field.inputMode==='decimal'){
        const decimal=value.replace(',','.');
        if(/^(?:\d+|\d*\.\d+)$/.test(decimal)&&Number.isFinite(+decimal))LucraUnits.write(field,decimal);
      }else if(field.type==='number'&&Number.isFinite(+value)&&+value>=0)field.value=value;
    }
    if(params.has('status')){
      setCatalogStatusFilter(params.get('status'));
      params.delete('status');
    }
    if(link.href!==location.href){
      persistSlabDimensions();
      history.replaceState(history.state,'',link);
    }
  },{once:true});
})();
