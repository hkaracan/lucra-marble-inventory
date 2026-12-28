// Group only filtered lots. The existing catalogue owns covers, stock and purchases.
(function(root){
  function groups(lots,describe){
    const byStone=new Map();
    for(const lot of lots){
      const {family,variant,finishes}=describe(lot);
      const key=JSON.stringify([family,variant,lot.materialCategory,[...new Set(finishes)].sort(),lot.thicknessMm]);
      if(!byStone.has(key))byStone.set(key,[]);
      byStone.get(key).push(lot);
    }
    return [...byStone.values()];
  }
  function availableTotals(lots,sizing,limits){
    const available=lots.filter(lot=>!lot.sold&&!lot.reserved&&!lot.upcoming&&!lot.inProduction);
    const rows=available.map(p=>sizing.sizeMatch(p,...limits));
    const total=k=>rows.every(r=>r[k]!=null)?Number(rows.reduce((n,r)=>n+r[k],0).toFixed(10)):null;
    return {available:available.length,slabs:total('count'),area:total('area'),
      partial:rows.some(r=>r.active&&!r.complete)};
  }
  if(typeof module==='object'&&module.exports){module.exports={groups,availableTotals};return}
  if(salesUnlocked)return;
  const say=LucraReview.say;
  const key='lucraStoneView.v1';
  let byStone=false;
  try{byStone=localStorage.getItem(key)==='stone'}catch{}
  const grouped=()=>byStone&&!sharedCollectionActive&&!document.body.classList.contains('sales-mode');
  const node=(tag,cls,text='')=>{
    const el=document.createElement(tag);
    el.className=cls;el.textContent=text;
    if(tag==='button')el.type='button';
    return el;
  };
  const bar=node('div','stone-tools');
  const strip=node('div','stone-palette');
  strip.setAttribute('role','group');
  strip.setAttribute('aria-label',say('Base colors','Zemin renkleri'));
  const toggle=node('div','stone-toggle');
  toggle.setAttribute('role','group');
  toggle.setAttribute('aria-label',say('Browse inventory','Stoka göz at'));
  const lotMode=node('button','',say('By lot','Lotlar'));
  const stoneMode=node('button','',say('By stone','Taşlar'));
  lotMode.id='byLot';stoneMode.id='byStone';
  toggle.append(lotMode,stoneMode);
  bar.append(strip,toggle);
  document.querySelector('.catalog-head').after(bar);
  const reset=node('button','base-reset',say('Reset','Sıfırla'));
  reset.setAttribute('aria-label',say('Clear base colors','Zemin renklerini temizle'));
  reset.onclick=()=>{restoreColours({...colourState(),choices:[],veins:false});render()};
  strip.append(reset);
  const buttons=new Map();
  for(const [value,colour] of Object.entries(swatches)){
    const b=node('button','base-swatch');
    b.dataset.base=value;
    b.style.setProperty('--swatch',colour);
    b.onclick=()=>{
      const selected=colourChoices.has(value);
      if(selected)colourChoices.delete(value);else colourChoices.add(value);
      veinToggle.checked=false;
      render();
    };
    buttons.set(value,b);strip.append(b);
  }
  function updateBar(){
    bar.hidden=sharedCollectionActive;
    if(bar.hidden)return;
    stoneMode.setAttribute('aria-pressed',String(grouped()));
    lotMode.setAttribute('aria-pressed',String(!grouped()));
    const model=window.LucraDrawer?.applied()||catalogueChoices();
    const pool=filteredProducts(search.value,false,{...model,colours:{...model.colours,choices:[],veins:false}});
    const counts=new Map();
    for(const p of pool)if(p.baseColour)counts.set(p.baseColour,(counts.get(p.baseColour)||0)+1);
    reset.hidden=!colourChoices.size;
    strip.hidden=!counts.size&&!colourChoices.size;
    for(const [value,b] of buttons){
      const selected=colourChoices.has(value);
      const n=counts.get(value)||0;
      b.hidden=!n&&!selected;
      b.title=visualTagLabel(value)+' · '+countLabel(n,'bundleSingular','bundles');
      b.setAttribute('aria-label',b.title);
      b.setAttribute('aria-pressed',String(selected));
    }
    const {query}=effectiveCatalogue();
    const parts=catalogueSearch().parse(query);
    const missing=parts.filter(p=>p.kind==='pattern'||p.kind==='intensity')
      .filter(p=>!products.some(l=>p.kind==='pattern'?l.patternTags.includes(p.value):l.visualIntensity===p.value));
    if(!empty.hidden && missing.length){
      emptyDetail.textContent=say('No verified tags yet for ','Henüz doğrulanmamış özellikler · ')+
        missing.map(p=>visualTagLabel(p.value)).join(', ')+say('. Remove that filter to see other matches.','. Diğer sonuçlar için bu filtreyi kaldırın.');
    }
  }
  grid.addEventListener('catalogue-rendered',updateBar);
  function view(stone){
    if(stone===byStone)return;
    const y=scrollY;
    byStone=stone;
    try{localStorage.setItem(key,stone?'stone':'lot')}catch{}
    render();
    scrollTo({top:y,behavior:'instant'});
  }
  stoneMode.onclick=()=>view(true);
  lotMode.onclick=()=>view(false);

  const selections=new WeakMap();
  const describe=lot=>({
    family:LucraMaterials.family(lot)||productKey(lot),
    // Family aliases can share color tags while having a different cut.
    variant:LucraLotMetadata.familyKey(lot.name),
    finishes:finishLabels(lot)
  });
  const lotsLabel=n=>countLabel(n,'bundleSingular','bundles');
  const area=n=>displayArea(n)+' '+LucraUnits.area;
  function renderStones(visible){
    const sets=groups(visible,describe);
    const representatives=sets.map(lots=>lots.find(availableLot)||lots[0]);
    renderCatalogCards(representatives);
    const limits=slabRequirements();
    for(const [index,lots] of sets.entries()){
      const p=representatives[index],card=catalogCards.get(productKey(p));
      selections.set(card,lots);
      card.classList.add('stone-group');
      card.querySelectorAll('.card-image button:not(.preview-photo-retry),.catalog-image-position').forEach(el=>el.remove());
      const summary=availableTotals(lots,LucraSizing,limits);
      const action=node('button','stone-open',p.name);
      action.setAttribute('aria-haspopup','dialog');
      action.setAttribute('aria-label',p.name+' · '+lotsLabel(lots.length));
      const title=node('h3','');title.append(action);
      const status=node('div','stone-status',lotsLabel(lots.length)+' · '+summary.available+' '+say('available','mevcut'));
      const facts=summary.available?[
        summary.slabs==null?say('Quantity to confirm','Adet teyit edilmeli'):countLabel(summary.slabs,'slab','slabs'),
        summary.area==null?say('Area to confirm','Alan teyit edilmeli'):area(summary.area)
      ].join(' · '):[...new Set(lots.map(statusLabel))].join(' · ');
      const detail=node('p','stone-facts',(summary.partial?'≥ ':'')+facts);
      const spec=node('p','stone-finish',[...finishLabels(p),limits[0]||limits[1]?say('Fitting slabs','Uygun plakalar'):''].filter(Boolean).join(' · '));
      let summaryBox=card.querySelector('.stone-summary');
      if(!summaryBox){summaryBox=node('div','stone-summary');card.append(summaryBox)}
      summaryBox.replaceChildren(status,title,detail,spec);
    }
  }
  const panel=node('dialog','stone-picker');
  panel.id='stonePicker';
  panel.setAttribute('aria-labelledby','stoneTitle');
  const header=node('header',''),title=node('h2',''),close=node('button','', '×');
  title.id='stoneTitle';
  close.setAttribute('aria-label',say('Close lots','Lotları kapat'));
  close.onclick=()=>panel.close();
  header.append(title,close);
  const list=node('div','stone-rows');
  panel.append(header,list);
  document.body.append(panel);
  function choose(card){
    const lots=selections.get(card);
    if(!lots)return;
    title.textContent=lots[0].name+' · '+lotsLabel(lots.length);
    list.replaceChildren();
    for(const lot of lots){
      const id=productKey(lot);
      const row=node('button','stone-row');
      const thumb=catalogCardImage(lot);
      if(thumb?.thumbSrc||thumb?.src){
        const img=node('img','');img.alt='';img.loading='lazy';img.onerror=()=>img.remove();
        img.src=thumb.thumbSrc||thumb.src;row.append(img);
      }
      const text=node('span','');
      const info=[productBlockLabel(lot)||lot.name,statusLabel(lot)];
      const saved=node('span','stone-saved',' · '+say('Saved','Kaydedildi'));
      saved.dataset.lot=id;
      saved.hidden=!presentationSelection.has(id);
      const fit=LucraSizing.sizeMatch(lot,...slabRequirements());
      text.append(node('strong','',info.join(' · ')),node('span','',productStock(lot)),
        node('small','',cardSpecifications(lot)||say('Details to confirm','Bilgiler teyit edilmeli')));
      if(fit.active)text.append(node('small','',fitLabel(lot,fit)));
      text.firstChild.append(saved);
      row.append(text,node('b','','›'));
      row.onclick=()=>openProduct(id);
      list.append(row);
    }
    if(!panel.open){
      history.pushState({...history.state,stonePicker:true},'',location.href);
      panel.showModal();
    }
  }
  dialog.addEventListener('close',()=>{
    if(panel.open)for(const flag of list.querySelectorAll('.stone-saved'))
      flag.hidden=!presentationSelection.has(flag.dataset.lot);
  });
  panel.onclose=()=>{if(history.state?.stonePicker)history.back()};
  window.addEventListener('popstate',()=>{if(panel.open&&!history.state?.stonePicker)panel.close()});
  window.LucraDiscovery={grouped,renderStones,choose,resetWaste(){document.getElementById('waste').value=''}};
})(typeof window==='undefined'?this:window);
