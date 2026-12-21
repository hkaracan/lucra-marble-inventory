/* A requirement belongs to one selection. List edits, quotes and plan edits
   never mutate the filter inputs or each other's snapshots. */
(() => {
  const s=window.LucraSizing;
  const key='lucraLotRequirements';
  const tr=()=>language==='tr';
  let saved=new Map();
  try { saved=new Map(JSON.parse(localStorage.getItem(key)||'[]')); } catch {}
  const incoming=new Map();
  for(const entry of new URLSearchParams(location.search).getAll('fit')){
    const [id,...parts]=entry.split(',');
    const needs=s.requirements(parts);
    if(needs)incoming.set(id,needs);
  }
  const applied=()=>s.requirements([...slabRequirements(),numberFilterValue(minArea),
    numberFilterValue(maxArea),thicknessFilter.value]);
  const list=id=>s.requirements(saved.get(id));
  function current(id) {
    if(document.querySelector('#previewListDialog[open],.preview-comparison[open]')
      && presentationSelection.has(id))return list(id);
    if(incoming.has(id) && (sharedCollectionActive || location.hash.startsWith('#bundle-') || currentProduct && productKey(currentProduct)===id && dialog.open))return incoming.get(id);
    return applied();
  }
  function remember(id,needs) {
    if(needs)saved.set(id,needs);else saved.delete(id);
    try{localStorage.setItem(key,JSON.stringify([...saved]));}catch{}
  }
  function attach(url,id,needs) {
    if(needs)url.searchParams.append('fit',[id,...needs].join(','));
    return url;
  }
  function report(lot,needs,units){
    if(!needs||!lot)return '';
    const fit=s.sizeMatch(lot,...needs);
    const parts=[s.describe(needs,tr()),fitLabel(lot,fit)];
    if(fit.active && units){
      const n=units.reduce((total,u)=>total+u.slabs,0);
      const count=units.reduce((total,u)=>total+(u.matching||0),0);
      const unknown=units.some(u=>u.matching==null);
      if(n&&!unknown)parts.push(tr()?'Seçimde '+count+' / '+n+' uygun':'Selected load: '+count+' of '+n+' fit');
      if(units.some(u=>u.tooSmall))parts.push(tr()?'Alan tümü için yetersiz':'Area rules out a full match');
      if(units[0]?.excluded)parts.push(tr()?'Paketleme sınırları nedeniyle hariç tutulan plaka: '+units[0].excluded:'Excluded by packing limits: '+units[0].excluded);
      if(!n||units.some(u=>u.confirm))parts.push(tr()?'Satış bandılı teyit etmeli.':'Sales needs to confirm the bundle.');
      const warning=s.shortfall(lot,needs,n,tr());
      if(warning)parts.push(warning);
    }
    return parts.filter(Boolean).join(' · ');
  }
  function editor(lot,needs,onChange,plan=false){
    const labels=tr()?['Min. uzunluk (cm)','Min. genişlik (cm)','Min. plaka','Maks. plaka','Min. lot (m²)','Maks. lot (m²)','Kalınlık (mm)']:
      ['Min. length (cm)','Min. width (cm)','Min. slabs','Max. slabs','Min. lot (m²)','Max. lot (m²)','Thickness (mm)'];
    const panel=document.createElement('dialog');
    panel.className='requirements-editor';
    panel.setAttribute('aria-labelledby','needsHeading');
    panel.innerHTML='<form method="dialog"><h2 id="needsHeading">'+escapeHtml(lot.name+' '+lot.code)+'</h2>'+
      (plan?'<p>'+(tr()?'Değişiklik bu lotun yükünü yeniden hesaplar.':'Changing requirements recalculates this lot’s bundles and resets its partial adjustments.')+'</p>':'')+
      '<div>'+labels.map((label,i)=>'<label>'+label+'<input type="number" min="0" step="'+([2,3].includes(i)?1:'any')+'" inputmode="decimal" value="'+(needs?.[i]??'')+'"></label>').join('')+'</div>'+
      '<output aria-live="polite"></output><footer><button value="cancel" formnovalidate>'+ (tr()?'İptal':'Cancel')+'</button>'+
      '<button value="clear" formnovalidate>'+(tr()?'Kaldır':'Remove')+'</button><button value="save" class="primary">'+(tr()?'Kaydet':'Save')+'</button></footer></form>';
    document.body.append(panel);
    const inputs=[...panel.querySelectorAll('input')];
    const read=()=>s.requirements(inputs.map(input=>input.value));
    const preview=()=>{
      for(const [a,b] of [[2,3],[4,5]])inputs[b].setCustomValidity(inputs[b].value!=='' && +inputs[b].value<+inputs[a].value ?
        (tr()?'Üst sınırı artırın.':'Maximum must be at least the minimum.'):'');
      panel.querySelector('output').textContent=report(lot,read());
    };
    panel.oninput=preview;
    panel.onclose=()=>{
      if(panel.returnValue==='save')onChange(read());
      if(panel.returnValue==='clear')onChange(null);
      panel.remove();
    };
    preview();
    panel.showModal();
  }
  function control(lot,needs,change){
    const button=document.createElement('button');
    button.type='button';button.className='needs-control';
    const label=()=>{
      button.textContent=report(lot,needs)||(tr()?'Ölçü ekle':'Add requirements');
      button.setAttribute('aria-label',(tr()?'Ölçüleri düzenle':'Edit requirements')+' · '+lot.name+' '+lot.code+' · '+button.textContent);
    };
    label();
    button.onclick=event=>{
      event.stopPropagation();
      editor(lot,needs,value=>{needs=value;label();change(value);});
    };
    return button;
  }
  window.LucraNeeds={applied,current,list,remember,attach,report,editor,control,incoming};
})();
