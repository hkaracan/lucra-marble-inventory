/* Search suggestions and public, live result views. Shared views never own
   the recipient's saved browsing controls. */
(() => {
  if(salesUnlocked)return;
  const $=id=>document.getElementById(id);
  const tr=language==='tr';
  const say=(en,tu)=>tr?tu:en;
  const criteria=window.LucraCriteria;
  const suggestion=$('querySuggestion'),apply=$('acceptCriteria'),keep=$('keepQuery');
  const share=$('shareResults'),preview=$('resultsDialog'),banner=$('sharedResults');
  const include=$('queryPreview').querySelector('input'),copy=$('copyResultsLink');
  const notice=$('shareNotice'),manual=$('manualResultsLink');
  const incoming=new URL(location.href);
  const active=incoming.searchParams.has('results') && !sharedCollectionActive && !incoming.hash &&
    !['collection','photo','block','stone','add','fit','view'].some(k=>incoming.searchParams.has(k));
  let proposed,undo,dismissed,invalid=false;
  // Until accepted, preview typed minima without overwriting stored controls.
  // Keep stricter existing constraints in force during the preview.
  function effective(query,model){
    if(query===dismissed||sharedCollectionActive||!query||document.body.classList.contains('sales-mode'))return {query,model};
    const next=criteria.interpret(query,catalogueSearch().protectedTerm,LucraUnits.length);
    if(!next)return {query,model};
    const fields={...model.fields};
    for(const [key,value] of Object.entries(next.fields))if(+value>+fields[key])fields[key]=value;
    return {query:next.query,model:{...model,fields},patch:next.fields};
  }
  window.LucraResults={active,effective,get suggesting(){return Boolean(proposed)}};

  // Give the syntax an example without adding another row on small phones.
  function updateHint(){
    if(sharedCollectionActive)return;
    const example=LucraUnits.imperial?say('Grey 118×70 in 10 slabs','Gri 118×70 in 10 plaka'):say('Grey 300×180 10 slabs','Gri 300×180 10 plaka');
    const hint=say('Search by stone, color, block, size or quantity. Try ','Taş, renk, blok, ölçü veya adet ile ara. Örnek ')+example;
    $('searchLabel').textContent=hint;
    search.setAttribute('aria-label',hint);
    const width=search.clientWidth;
    const short=say('Stone, block or size','Taş, blok veya ölçü');
    const full=say('Stone, color, block or size','Taş, renk, blok veya ölçü');
    const sample=say('White with gold veins','Altın damarlı beyaz');
    search.placeholder=width>405?sample+' · '+example+' · '+(LucraUnits.imperial?'2,000 ft²':'200 m²'):
      document.activeElement===search?(width<175?example.slice(example.indexOf(' ')+1):example):
      width<175?short:sample;
  }
  new ResizeObserver(updateHint).observe(search);
  search.addEventListener('focus',updateHint);
  search.addEventListener('blur',updateHint);
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.isComposing && proposed){
      e.preventDefault();
      apply.focus();
    }
  });

  const title=say('Share results','Sonuçları paylaş');
  share.title=title;
  share.setAttribute('aria-label',title);
  const compact=matchMedia('(max-width:720px)');
  const shareCaption=()=>{share.querySelector('span').textContent=compact.matches?say('Share','Paylaş'):title};
  compact.addEventListener('change',shareCaption);
  shareCaption();
  $('shareResultsTitle').textContent=title;
  $('cancelResults').textContent=say('Close','Kapat');
  manual.setAttribute('aria-label',say('Results link','Sonuç bağlantısı'));
  const copyLabel=say('Copy link','Bağlantıyı kopyala');
  const lots=n=>n+say(n===1?' lot':' lots',' lot');
  const value=n=>LucraUnits.distance(n);
  function minima({minSlabLength:l,minSlabWidth:w,minSlabs:n,minFitArea:a,waste}){
    return [
      l && w ? value(l)+' × '+value(w)+' '+LucraUnits.length : l||w ?
        say('One side at least '+value(l||w)+' '+LucraUnits.length,'Bir kenarı en az '+value(l||w)+' '+LucraUnits.length):'',
      n && n+say(n==='1'?' slab':' slabs',' plaka'),
      a && (+waste?LucraSizing.breakdown(LucraSizing.allowance(a,waste),tr):
        say('Matching ≥ ','Uygun ≥ ')+LucraUnits.areaLimit(a)+' '+LucraUnits.area)
    ].filter(Boolean).join(' · ');
  }
  function summary(model=catalogueChoices()){
    const f=model.fields;
    const tags=activeFilterEntries(model).filter(e=>!e.key.startsWith('term-') &&
      !['search','minSlabLength','minSlabWidth','minSlabs'].includes(e.key))
      .map(e=>e.key==='material-category'?[...$('materialFilter').options].find(o=>o.value===model.category)?.textContent:e.label);
    if(+f.minSlabs)tags.unshift(f.minSlabs+'+ '+say(+f.minSlabs===1?'slab':'slabs','plaka'));
    if(+f.minSlabLength || +f.minSlabWidth)tags.unshift(
      +f.minSlabLength && +f.minSlabWidth?'Min. '+value(f.minSlabLength)+' × '+value(f.minSlabWidth)+' '+LucraUnits.length:
        minima({minSlabLength:f.minSlabLength,minSlabWidth:f.minSlabWidth}));
    return tags;
  }
  function describe(box,main,detail){
    box.querySelector('strong').textContent=main;
    box.querySelector('span').textContent=detail;
    box.hidden=false;
  }

  // On receipt, restore only recognised public options, after the inventory
  // has populated its facets. A valid option may now have zero lots.
  function read(params){
    const m=LucraLotMetadata;
    return criteria.read(params,{
      category:[...$('materialFilter').options].map(o=>o.value),
      status:[...$('inventoryFilters').querySelectorAll('[data-filter]')].map(b=>b.dataset.filter),
      colours:m.colours,accents:m.accentColours,patterns:m.patterns,intensities:m.intensities,waste:true,sortSelect:[...sortSelect.options].map(o=>o.value),
      surfaceFilter:['all',...verifiedSurfaceFinishes],thicknessFilter:['all'],
      patternFilter:['all',...m.patterns],intensityFilter:['all',...m.intensities],
      packingFilter:['all','public'],mediaFilter:['all','with-images','video']
    });
  }
  function restore(model){
    for(const [id,v] of Object.entries(model.fields)){
      const field=$(id);
      if(id==='waste'||field.tagName!=='SELECT' || [...field.options].some(o=>o.value===v))continue;
      const name=id==='thicknessFilter'?LucraUnits.gauge(v):id==='packingFilter'?say('Packing list available','Paketleme listesi var'):
        id==='mediaFilter'?say('Video available','Videolu'):visualTagLabel(v);
      field.add(new Option(name,v));
      field.closest('label').hidden=false;
    }
    $('inventoryFilters').querySelector('[data-filter="'+model.status+'"]').hidden=false;
    search.value=model.query;
    LucraDrawer.setApplied(model);
  }
  Object.assign(window.LucraResults,{read,summary,openSaved(model){
    undo=null;
    dismissed=model.query;
    restore(model);
    render();
  }});
  if(active)grid.addEventListener('catalogue-ready',()=>{
    const model=read(incoming.searchParams);
    const back=banner.querySelector('button');
    back.textContent=say('Back to my search','Aramama dön');
    back.onclick=()=>location.replace(criteria.clean(new URL(location.href)).href);
    if(!model){invalid=true;return}
    restore(model);
  },{once:true});

  function update(){
    updateHint();
    const f=catalogueChoices();
    const q=search.value;
    if(dismissed!==q)dismissed=null;
    if(undo && (q!==undo.next || Object.keys(undo.patch).some(id=>f.fields[id]!==undo.patch[id])))undo=null;
    proposed=null;
    suggestion.hidden=true;
    share.hidden=sharedCollectionActive || !(q.trim() || summary().length);
    if(active){
      if(invalid)describe(banner,say('This results link is invalid or outdated.','Sonuç bağlantısı geçersiz veya eski.'),
        say('Showing your own catalogue.','Kendi kataloğunuz gösteriliyor.'));
      else describe(banner,say('Shared results','Paylaşılan sonuçlar'),
        summary().join(' · ')||say('Your saved search is unchanged.','Kayıtlı aramanız değişmedi.'));
    }
    if(sharedCollectionActive)return;
    if(undo){
      describe(suggestion,say('Minimums applied','Alt sınırlar uygulandı'),minima({...undo.patch,waste:f.fields.waste}));
      keep.hidden=true;
      apply.textContent=say('Undo','Geri al');
      return;
    }
    const next=q===dismissed?null:criteria.interpret(q,catalogueSearch().protectedTerm,LucraUnits.length);
    if(!next){
      // Keep minimums visible after using the drawer or returning to a saved search.
      const {minSlabLength:l,minSlabWidth:w,minSlabs:n,minFitArea:a}=f.fields;
      if(!active && (+l||+w||+n||+a)){
        const note=document.createElement('small');
        note.className='result-minimums';
        note.textContent=[(+l||+w) && '≥ '+[l,w].filter(Number).map(value).join('×')+' '+LucraUnits.length,
          +n && n+'+ '+say(+n===1?'slab':'slabs','plaka'),
          +a && say('Matching ≥ ','Uygun ≥ ')+LucraUnits.targetArea(LucraSizing.allowance(a,f.fields.waste).target)+' '+LucraUnits.area].filter(Boolean).join(' · ');
        $('stockSummaryLabel').append(note);
      }
      return;
    }
    const patch=next.fields;
    if(patch.minSlabs && f.fields.maxSlabs && +patch.minSlabs>+f.fields.maxSlabs)patch.maxSlabs='';
    const old=Object.fromEntries(Object.keys(patch).map(id=>[id,f.fields[id]]));
    const replacing=Object.keys(old).some(id=>old[id]!=='' && old[id]!==patch[id]);
    const fields={...f.fields,...patch};
    const proposedLots=filteredProducts(next.query,false,{...f,fields});
    const n=proposedLots.length;
    const previous=[minima({...old,waste:f.fields.waste}),old.maxSlabs && say('Max. ','En fazla ')+old.maxSlabs+say(' slabs',' plaka')].filter(Boolean).join(' · ');
    const detail=[minima({...patch,waste:fields.waste}),replacing && say('Replaces ','Önceki sınır · ')+previous].filter(Boolean).join(' · ');
    proposed={q,next:next.query,patch,old};
    const combined=!n && +fields.minFitArea>0 && LucraAreaOffers.find({...f,fields},next.query).choices.length;
    const previewCount=combined?say('Combined options','Birleşik seçenekler'):say(lots(n)+' if applied','Uygulanırsa '+n+' lot');
    $('stockSummaryLabel').textContent=previewCount;
    window.LucraInventoryStatistics?.(proposedLots,$('stockSummaryLabel'));
    count.textContent=previewCount;
    describe(suggestion,say('Apply minimum requirements?','Alt sınırlar uygulansın mı?'),detail);
    keep.hidden=false;
    keep.textContent=say('Keep as text','Metin olarak tut');
    apply.textContent=replacing?say('Replace filters','Filtreleri değiştir'):
      combined?say('Show combined options','Birleşik seçenekleri göster'):n?say('Show '+lots(n),n+' lot göster'):say('Apply','Uygula');
    share.hidden=true;
    // A replacement proposal must not imply the displayed rows already use relaxed limits.
    if(replacing){empty.hidden=true;inventoryContactHelp.hidden=true}
  }
  grid.addEventListener('catalogue-rendered',update);
  function change(q,fields){
    for(const [id,v] of Object.entries(fields))LucraUnits.write($(id),v);
    persistSlabDimensions();
    search.value=q;
    render();
  }
  apply.onclick=()=>{
    if(undo){
      const {q,old}=undo;
      undo=null;
      change(q,old);
    }else if(proposed){
      undo=proposed;
      change(undo.next,undo.patch);
    }
  };
  keep.onclick=()=>{
    dismissed=search.value;
    render();
    search.focus({preventScroll:true});
  };

  function previewLink(){
    const q=include.checked?search.value.trim():'';
    const url=criteria.link(basePageUrl(),catalogueChoices(),q);
    const n=filteredProducts(q).length;
    const combined=!n && LucraAreaOffers.find(catalogueChoices(),q).choices.length;
    $('shareExplanation').textContent=(combined?say('Combined options available. ','Birleşik seçenekler var. '):
      tr?'Şu anda '+n+' lot. ':lots(n)+' now. ')+
      say('The link shows current stock when opened. Only the search and filters below are shared.',
          'Bağlantı açıldığında güncel stok gösterilir. Yalnızca aşağıdaki arama ve filtreler paylaşılır.');
    const tags=summary();
    $('criteriaPreview').replaceChildren(...(tags.length?tags:[say('No extra filters','Ek filtre yok')]).map(label=>{
      const tag=document.createElement('span');
      tag.textContent=label;
      return tag;
    }));
    copy.textContent=copyLabel;
    copy.disabled=!url;
    manual.hidden=true;
    notice.textContent=!url?say('Remove personal details or shorten the search and listed size.','Kişisel bilgileri kaldırın veya aramayı ve ölçüyü kısaltın.'):
      include.disabled && search.value.trim()?say('Search text excluded. Check for contact details or a long query.','Arama metni hariç tutuldu. İletişim bilgilerini ve metin uzunluğunu kontrol edin.'):'';
    return url;
  }
  share.onclick=()=>{
    const q=search.value.trim();
    include.closest('label').hidden=!q;
    include.disabled=criteria.sensitive(q);
    include.checked=!!q && !include.disabled;
    include.nextElementSibling.textContent=say('Include search “','Aramayı dahil et “')+q+'”';
    previewLink();
    history.pushState({...history.state,lucraShareResults:true},'',location.href);
    preview.showModal();
  };
  include.onchange=previewLink;
  copy.onclick=async()=>{
    const url=previewLink();
    if(!url)return;
    try{
      await navigator.clipboard.writeText(url.href);
      notice.textContent=say('Results link copied','Sonuç bağlantısı kopyalandı');
    }catch{
      manual.hidden=false;manual.value=url.href;manual.select();
      notice.textContent=say('Select and copy the link below.','Aşağıdaki bağlantıyı seçip kopyalayın.');
    }
  };
  preview.onclose=()=>{if(history.state?.lucraShareResults)history.back()};
  window.addEventListener('popstate',()=>{if(preview.open&&!history.state?.lucraShareResults)preview.close()});
})();
