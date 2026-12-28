// A combined request asks Sales to allocate a total area. It never orders
// every listed slab or changes the buyer's private project or packing plan.
(() => {
  if(salesUnlocked)return;
  const say=LucraReview.say;
  const section=document.createElement('details');
  section.id='areaOffers';section.hidden=true;
  grid.before(section);
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  };
  const area=n=>displayArea(n)+' '+LucraUnits.area;
  const limit=n=>LucraUnits.targetArea(n)+' '+LucraUnits.area;
  const gap=n=>LucraUnits.areaValue(n)<0.01?'< '+area(0.01/LucraUnits.areaValue(1)):area(n);
  const phrase=offer=>offer.shortfall?say('Short by ','Eksik alan ')+gap(offer.shortfall):
    say('Target covered','Hedef karşılanıyor');
  const tone=()=>say('Tone and veining may vary by block. Confirm the match before ordering.',
    'Ton ve damar yapısı bloğa göre değişebilir. Sipariş öncesi uyumu teyit edin.');
  function summary(offer){
    return [say('Requested across lots · ','Toplam talep · ')+limit(offer.target),
      say('Matching stock · ','Uygun stok · ')+area(offer.total),phrase(offer)].join(' · ');
  }
  function stock({fit}){
    return countLabel(fit.count,'slab','slabs')+' · '+area(fit.area);
  }
  const label=offer=>[offer.allowance && LucraSizing.breakdown(offer.allowance,language==='tr'),visualTagLabel(offer.finish),!offer.needs?.[6] && LucraUnits.gauge(offer.rows[0].lot.thicknessMm),
    LucraSizing.describe(offer.needs,language==='tr')].filter(Boolean).join(' · ');
  function request(offer){
    return [say('Please quote a combined order of ','Birlikte toplam ')+limit(offer.target)+
      say(' across these blocks.',' için teklif rica ediyorum.'),label(offer),
      say('Matching stock','Uygun stok')+' · '+area(offer.total)+' · '+phrase(offer),
      ...offer.rows.map(row=>[row.lot.name,row.lot.code,stock(row)].join(' · ')),
      offer.shortfall && say('Please suggest compatible stock for the balance.','Eksik alan için uyumlu stok önerir misiniz?'),
      say('Please confirm the allocation, tone, veining and current availability.',
        'Blok dağılımını, tonu, damar uyumunu ve stok durumunu teyit eder misiniz?')].filter(Boolean).join('\n');
  }
  function open(offer){
    const items=new Map(),requirements=new Map();
    for(const row of offer.rows){
      const id=productKey(row.lot);
      items.set(id,say('Matching stock · ','Uygun stok · ')+stock(row));
      requirements.set(id,offer.needs);
    }
    openShortlistQuoteDialog(offer.rows.map(r=>r.lot),{requirements,
      areaOffer:{...offer,items,summary:summary(offer)+' · '+label(offer)}});
  }
  function group(offer){
    const box=node('article','area-option');
    const head=node('div','area-option-head');
    head.append(node('h3','',offer.rows[0].lot.name),
      node('strong',offer.shortfall?'area-gap':'',area(offer.total)+' · '+phrase(offer)));
    box.append(head,node('small','',[offer.allowance && LucraSizing.breakdown(offer.allowance,language==='tr'),visualTagLabel(offer.finish)+' · '+LucraUnits.gauge(offer.rows[0].lot.thicknessMm)].filter(Boolean).join(' · ')));
    const rows=node('div','area-lots');
    for(const row of offer.rows){
      const block=node('div','area-lot');
      const detail=node('span');
      const link=node('a','',[row.lot.name,row.lot.code].join(' · '));
      const url=new URL(location.href);url.search='';url.hash='bundle-'+encodeURIComponent(productKey(row.lot));
      if(language==='tr')url.searchParams.set('lang','tr');
      if(offer.needs)LucraNeeds.attach(url,productKey(row.lot),offer.needs);
      link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
      detail.append(link,node('small','',row.fit.active?fitLabel(row.lot,row.fit):stock(row)));
      block.append(LucraSlabPreview.preview(row.lot),detail);rows.append(block);
    }
    const quote=node('button','primary',offer.shortfall?say('Ask about the shortfall','Eksik alanı sor'):
      say('Request combined quote','Birlikte teklif iste'));
    quote.type='button';quote.onclick=()=>open(offer);
    const footer=node('div','area-offer-actions');
    footer.append(node('small','',tone()),quote);
    box.append(rows,footer);
    return box;
  }
  function find(model,query=search.value){
    ({query,model}=window.LucraResults?.effective(query,model)||{query,model});
    if(catalogueSearch().parse(query).some(part=>part.kind==='same'))return {choices:[]};
    const needs=LucraSizing.withAllowance(['minSlabLength','minSlabWidth','minSlabs','maxSlabs',
      'minArea','maxArea','thicknessFilter','minFitArea'].map(key=>model.fields[key]),model.fields.waste);
    const target=needs?.[7];
    if(!target || sharedCollectionActive || !['all','available','recent'].includes(model.status))return {choices:[]};
    const pool=filteredProducts(query,false,{...model,fields:{...model.fields,minFitArea:''}}).filter(availableLot);
    const choices=LucraLotChoices.areaOffers(pool,needs,lot=>({
      family:LucraMaterials.family(lot),finishes:catalogueFacets(lot).surfaceFilter
    }),products);
    return {choices,target,hasSingle:pool.some(lot=>LucraSizing.sizeMatch(lot,...needs).area>=target)};
  }
  let previous='';
  function renderOffers(){
    const model=window.LucraDrawer?.applied()||catalogueChoices();
    const {choices,target,hasSingle}=find(model);
    section.hidden=true;
    if(!choices.length){previous='';section.replaceChildren();return}
    if(!hasSingle && !empty.hidden){
      const caption=document.querySelector('#stockSummaryLabel');
      if(caption)caption.textContent=say('No single lot','Tek lot yok');
      emptyTitle.textContent=say('No single lot meets the target','Tek bir lot hedefi karşılamıyor');
      emptyDetail.textContent=say('Consider a combination above or adjust the filters.',
        'Yukarıdaki lotları birlikte değerlendirin veya filtreleri değiştirin.');
    }
    const key=JSON.stringify([search.value,model]);
    if(previous!==key)section.open=!hasSingle;
    previous=key;
    const heading=node('summary','',say('Combine lots for ','Lotları birleştir · ')+limit(target));
    const content=node('div','area-options');
    section.replaceChildren(heading,content);
    const show=()=>{
      if(!section.open || content.childElementCount)return;
      for(const offer of choices)content.append(group(offer));
    };
    section.ontoggle=show;section.hidden=false;show();
  }
  // A changed block no longer contributes to the total. Count only unchanged
  // blocks and alternatives explicitly selected and rechecked by the buyer.
  function revised(offer,changes,chosen){
    const result=[say('Requested across lots · ','Toplam talep · ')+limit(offer.target),label(offer)];
    if(changes){
      const total=Number(offer.rows.reduce((n,row)=>{
        const replacement=chosen.get(row.lot);
        if(replacement)return n+LucraSizing.sizeMatch(replacement,...(offer.needs||[])).area;
        return n+(changes.some(c=>c.lot===row.lot)?0:row.fit.area);
      },0).toFixed(10));
      result.push(say('Matching stock for this proposal · ','Bu öneriye uygun stok · ')+area(total));
      if(total<offer.target)result.push(say('Still needed · ','Kalan ihtiyaç · ')+gap(offer.target-total));
    }
    result.push(say('Please confirm allocation, tone and veining across blocks.',
      'Blok dağılımını, tonu ve damar uyumunu teyit eder misiniz?'));
    return result.join('\n');
  }
  window.LucraAreaOffers={request,revised,find};
  grid.addEventListener('catalogue-rendered',renderOffers);
})();
