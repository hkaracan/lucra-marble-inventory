/* A requirement belongs to one selection. List edits, quotes and plan edits
   never mutate the filter inputs or each other's snapshots. */
(() => {
  const s=window.LucraSizing;
  const key=window.LucraProjects?.keys.needs||'lucraLotRequirements';
  const tr=()=>language==='tr';
  let saved=new Map();
  function reloadNeeds(){
    try { saved=new Map(JSON.parse(localStorage.getItem(key)||'[]')); } catch {}
  }
  reloadNeeds();
  window.addEventListener('storage',event=>{if(event.key===key||event.key===null)reloadNeeds()});
  window.addEventListener('pageshow',event=>{if(event.persisted)reloadNeeds()});
  const incoming=new Map();
  for(const entry of new URLSearchParams(location.search).getAll('fit')){
    const [id,...parts]=entry.split(',');
    const needs=s.requirements(parts);
    if(needs)incoming.set(id,needs);
  }
  function applied(){
    const f=effectiveCatalogue().model.fields;
    return s.withAllowance(['minSlabLength','minSlabWidth','minSlabs','maxSlabs','minArea','maxArea',
      'thicknessFilter','minFitArea'].map(k=>f[k]),f.waste);
  }
  function allowanceSelect(percent=''){
    const field=document.createElement('select');
    field.setAttribute('aria-label',tr()?'Fire payı':'Waste allowance');
    for(const n of ['',5,10,15,20])field.add(new Option(n?n+'%':tr()?'Yok':'None',n));
    field.value=String(percent||'');
    return field;
  }
  const list=id=>s.requirements(saved.get(id));
  function current(id) {
    if(sharedCollectionActive && incoming.has(id) && !document.querySelector('#previewListDialog[open],.preview-comparison[open]'))return incoming.get(id);
    if(document.querySelector('#previewListDialog[open],.preview-comparison[open]')
      && presentationSelection.has(id))return list(id);
    if(incoming.has(id) && (sharedCollectionActive || location.hash.startsWith('#bundle-') || currentProduct && productKey(currentProduct)===id && dialog.open))return incoming.get(id);
    return applied();
  }
  function remember(id,needs) {
    reloadNeeds();
    if(needs)saved.set(id,needs);else saved.delete(id);
    try{(window.LucraProjects||localStorage).setItem(key,JSON.stringify([...saved]));}catch{}
  }
  function attach(url,id,needs) {
    if(needs)url.searchParams.append('fit',[id,...needs].join(','));
    return url;
  }
  function report(lot,needs,units){
    if(!needs||!lot)return '';
    const fit=s.sizeMatch(lot,...needs);
    const label=fitLabel(lot,fit);
    const parts=[s.describe(needs,tr()),units?.length && label ? (tr()?'Lot genelinde ':'Across the lot, ')+label : label];
    if(units?.length){
      const facts=units.map(unit=>LucraContainerCore.decision(lot,needs,unit));
      const n=units.reduce((total,u)=>total+u.slabs,0);
      const count=facts.reduce((total,f)=>total+(f.matching||0),0);
      if(facts.every(f=>f.matching!=null))parts.push(tr()?'Seçimde '+count+' / '+n+' uygun':'Selected load: '+count+' of '+n+' fit');
      if(facts.some(f=>f.suitability==='incompatible'))parts.push(tr()?'Alternatif gerekli':'Needs alternatives');
      parts.push(...new Set(facts.map(LucraReview.reason).filter(Boolean)));
      if(units[0]?.excluded)parts.push(tr()?'Hariç tutulan plaka: '+units[0].excluded:'Excluded by packing limits: '+units[0].excluded);
      if(facts.some(f=>f.rank && f.rank<3))parts.push(tr()?'Geçici seçim':'Provisional selection');
    }
    return parts.filter(Boolean).join(' · ');
  }
  function editor(lot,needs,onChange,plan=false){
    const original=needs?.[9]?[...needs.slice(0,7),needs[8]]:needs;
    const labels=tr()?['Min. uzunluk (cm)','Min. genişlik (cm)','Lot başına min. plaka','Lot başına maks. plaka','Min. lot (m²)','Maks. lot (m²)','Kalınlık (mm)','Net proje alanı (m²)']:
      ['Min. length (cm)','Min. width (cm)','Min. slabs per lot','Max. slabs per lot','Min. lot (m²)','Max. lot (m²)','Thickness (mm)','Net project area (m²)'];
    const panel=document.createElement('dialog');
    panel.className='requirements-editor';
    panel.setAttribute('aria-labelledby','needsHeading');
    panel.innerHTML='<form method="dialog"><h2 id="needsHeading">'+escapeHtml(lot.name+' '+lot.code)+'</h2>'+
      '<p>'+(tr()?'Adet sınırları lottaki uygun plakalar içindir. Sipariş adedini ayrıca seçin.':'Slab limits filter matching stock in each lot. Choose your order quantity separately.')+'</p>'+
      (plan?'<p>'+(tr()?'Değişiklik bu lotun yükünü yeniden hesaplar.':'Changing requirements recalculates this lot’s bundles and resets its partial adjustments.')+'</p>':'')+
      '<div>'+labels.map((label,i)=>'<label>'+LucraUnits.units(label)+'<input '+([2,3].includes(i)?'type="number" min="0" step="1" inputmode="numeric"':'type="text" inputmode="decimal"')+' value="'+LucraContainerDisplay.decimalText(LucraUnits.initial(original?.[i],i))+'"></label>').join('')+'</div>'+
      '<output aria-live="polite"></output><footer><button value="cancel" formnovalidate>'+ (tr()?'İptal':'Cancel')+'</button>'+
      '<button value="clear" formnovalidate>'+(tr()?'Kaldır':'Remove')+'</button><button value="save" class="primary">'+(tr()?'Kaydet':'Save')+'</button></footer></form>';
    const waste=allowanceSelect(needs?.[9]);
    const label=document.createElement('label');
    label.append(tr()?'Fire payı':'Waste allowance',waste);
    panel.querySelector('form>div').append(label);
    document.body.append(panel);
    const inputs=[...panel.querySelectorAll('input')];
    const stockMm=verifiedThicknessMm(lot);
    // Only explicit edits can replace a more precise, saved measurement.
    const changed=new Set();
    const values=()=>inputs.map((input,i)=>input.type==='number' ? (input.value===''?null:Number(input.value)) : LucraUnits.edit(LucraContainerDisplay.decimalInput(input,0,Number.MAX_VALUE,[4,5,7].includes(i)),changed.has(input)?null:original?.[i],i,stockMm));
    const read=()=>s.withAllowance(values(),waste.value);
    const preview=()=>{
      const numbers=values();
      inputs[3].setCustomValidity('');
      for(const [a,b] of [[2,3],[4,5]])if(inputs[b].validity.valid && numbers[b]!=null && numbers[b]<numbers[a])
        inputs[b].setCustomValidity(tr()?'Üst sınırı artırın.':'Maximum must be at least the minimum.');
      panel.querySelector('output').textContent=panel.querySelector('input:invalid')?'':report(lot,s.withAllowance(numbers,waste.value));
    };
    panel.oninput=event=>{changed.add(event.target);preview()};
    panel.onclose=()=>{
      if(panel.returnValue==='save')onChange(read());
      if(panel.returnValue==='clear')onChange(null);
      panel.remove();
    };
    preview();
    panel.showModal();
    return panel;
  }
  function control(lot,needs,change){
    const button=document.createElement('button');
    button.type='button';button.className='needs-control';
    const label=()=>{
      const facts=report(lot,needs);
      button.textContent=facts?(tr()?'Düzenle · ':'Edit · ')+facts:(tr()?'Ölçü ekle':'Add requirements');
      button.setAttribute('aria-label',(tr()?'Ölçüleri düzenle':'Edit requirements')+' · '+lot.name+' '+lot.code+' · '+button.textContent);
    };
    label();
    button.onclick=event=>{
      event.stopPropagation();
      editor(lot,needs,value=>{needs=value;label();change(value);});
    };
    return button;
  }
  window.LucraNeeds={applied,allowanceSelect,current,list,remember,attach,report,editor,control,incoming};
})();
