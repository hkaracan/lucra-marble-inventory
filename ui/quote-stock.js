// Read-only comparison. Never replace the catalogue underneath an open project or plan.
(() => {
  const say=LucraReview.say;
  const panel=document.createElement('dialog');
  panel.id='quoteStockCheck';
  panel.setAttribute('aria-labelledby','stockCheckTitle');
  panel.setAttribute('aria-describedby','stockCheckNote');
  document.body.append(panel);
  let checking=false;

  async function snapshot(signal){
    const source=isGithubPages?'data/catalogue.json':'data/inventory.json';
    const response=await fetch(source+'?ts='+Date.now(),{cache:'no-store',signal});
    if(!response.ok)throw Error('Stock unavailable');
    const data=await response.json();
    const stamp=Date.parse(data?.syncedAt);
    if(!Number.isFinite(stamp) || stamp<Date.parse(syncedAt) || !Array.isArray(data.products) ||
      !data.products.length || data.syncStatus?.status==='failed' || data.report?.folderErrors || data.errors?.length ||
      (isGithubPages && Date.now()-stamp>=7*86400000))throw Error('Invalid stock snapshot');
    const records=catalogueProducts(LucraLotMetadata.customerSnapshot(data).products);
    if(!records.length)throw Error('Empty catalogue');
    return records;
  }

  function fact(n,unit){
    if(n==null || String(n).trim()==='')return say('Unlisted','Belirtilmemiş');
    if(unit==='pcs')return countLabel(n,'slab','slabs');
    return unit==='m²'?displayArea(n)+' '+LucraUnits.area:LucraUnits.gauge(n);
  }
  const packing=lot=>JSON.stringify([lot.dimensions,lot.lines?.map(r=>[r?.block,r?.pcs,r?.widthCm,r?.heightCm,r?.sqm])]);
  const identity=lot=>[lot.name,productBlockLabel(lot)].filter(Boolean).join(' · ');
  function differences(items,records){
    const byKey=new Map(records.map(p=>[productKey(p),p]));
    const seen=new Set(), ambiguous=new Set();
    for(const lot of records){
      const base=bundleBase(lot);
      if(seen.has(base))ambiguous.add(base);
      seen.add(base);
    }
    const selected=new Set(items.map(item=>bundleBase(item.lot)));
    const codes=new Set(),duplicates=new Set();
    for(const lot of records){
      if(codes.has(lot.code))duplicates.add(lot.code);
      codes.add(lot.code);
    }
    const pool=records.filter(p=>availableLot(p) && !ambiguous.has(bundleBase(p)) &&
      !selected.has(bundleBase(p)) && !duplicates.has(p.code));
    const describe=lot=>({family:LucraMaterials.family(lot),finishes:[...new Set(catalogueFacets(lot).surfaceFilter)]});
    return items.flatMap(item=>{
      const {lot,photos=[]}=item;
      const current=byKey.get(productKey(lot));
      const changes=[];
      if(!current)changes.push(say('No longer listed','Artık listelenmiyor'));
      else if(item.offer && duplicates.has(lot.code))
        changes.push(say('Multiple lots now use this code. Please verify the block.','Bu kod artık birden fazla lotta kullanılıyor. Bloğu teyit edin.'));
      else if(ambiguous.has(bundleBase(lot)) || current.code!==lot.code || current.name!==lot.name)
        changes.push(say('Lot reference changed. Confirm the block with Lucra.','Lot bilgisi değişti. Bloğu Lucra ile teyit edin.'));
      else {
        if(item.offer && (describe(current).family!==item.offer.family ||
           current.materialCategory!==lot.materialCategory ||
           JSON.stringify(describe(current).finishes)!==JSON.stringify([item.offer.finish])))
          changes.push(say('Material or finish changed','Malzeme veya yüzey değişti'));
        if(lotStatus(lot)!==lotStatus(current))changes.push(statusLabel(lot)+' → '+statusLabel(current));
        for(const [key,unit] of [['pcs','pcs'],['sqm','m²'],['thicknessMm','mm']]){
          const before=fact(lot[key],unit),after=fact(current[key],unit);
          if(before!==after)changes.push(before+' → '+after);
        }
        if(packing(lot)!==packing(current))changes.push(say('Packing or sizes changed','Paketleme veya ölçüler değişti'));
        if(photos.some(im=>!current.images.some(next=>next.fileId===im.fileId && next.slabNumber===im.slabNumber)))
          changes.push(say('Selected photos changed','Seçilen fotoğraflar değişti'));
      }
      // Reloading a saved list can make the reservation part of the new baseline.
      const alreadyReserved=!changes.length && item.quote && current?.reserved && !salesUnlocked;
      if(alreadyReserved)changes.push(statusLabel(current));
      if(!changes.length)return [];
      const changedStock=item.offer || !current || !availableLot(current) || current.pcs!==lot.pcs ||
        current.sqm!==lot.sqm || packing(current)!==packing(lot) || current.thicknessMm!==lot.thicknessMm;
      const options=changedStock && !item.mixed && !salesUnlocked ?
        LucraLotChoices.replacements(item,pool,describe):null;
      const verified=current && !ambiguous.has(bundleBase(lot)) && current.code===lot.code && current.name===lot.name;
      const original=item.entire && item.requested && options?.length?
        say('Original lot · ','İlk lot · ')+productStock(lot):'';
      return [{lot,name:identity(lot),detail:changes.join(' · '),original,options,alreadyReserved,current:verified?current:null}];
    });
  }

  // A changed lot must not leave the browser as a current offer or an outdated load.
  function enquiry(items,contact,changes,chosen=new Map()){
    const offer=items[0].offer;
    return [say('Hello Lucra, please check current availability and suggest alternatives if needed.',
      'Merhaba Lucra, güncel stok durumunu kontrol edip gerekirse alternatif önerebilir misiniz?'),
      !changes && say('Stock check unavailable. Please verify all quantities.','Stok kontrol edilemedi. Tüm miktarları teyit eder misiniz?'),
      offer && LucraAreaOffers.revised(offer,changes,chosen),
      ...items.map(({lot,request,needs,requested,quote,entire})=>{
        const change=changes?.find(row=>row.lot===lot);
        const proposed=chosen.get(lot);
        const current=proposed || (changes && (change?change.current:lot));
        const stock=current && availableLot(current) && (!offer || !change || proposed);
        const fit=stock && LucraSizing.sizeMatch(current,...(needs||[]));
        const missing=fit && (!fit.active || fit.complete) && fit.count!=null && requested>fit.count?requested-fit.count:0;
        const replaceEntire=entire && proposed && requested;
        return [identity(lot),replaceEntire?
          [say('Original request','İlk talep'),productStock(lot),LucraSizing.describe(needs,language==='tr')].filter(Boolean).join(' · '):
          request && t('quoteRequested')+' · '+request,
          change && say('Catalogue update','Katalog güncellemesi')+' · '+change.detail,
          change?.alreadyReserved && say('If unavailable, please suggest alternatives for the full request.',
            'Mevcut değilse talebin tamamı için alternatif önerir misiniz?'),
          proposed && say('Proposed replacement · ','Önerilen alternatif · ')+identity(proposed),
          replaceEntire && say('Please quote '+countLabel(requested,'slab','slabs')+' from '+proposed.code+' and confirm the area.',
            proposed.code+' bloğundan '+requested+' plaka için teklif ve alan teyidi rica ediyorum.'),
          quote && stock && (fit.active?say('Matching stock · ','Uygun stok · ')+fitLabel(current,fit):
            say('Listed stock · ','Listelenen stok · ')+productStock(current)),
          ...(!offer && stock && quote?quoteAreaShortfalls(current,needs,fit):[]),
          quote && missing && say('Shortfall · '+countLabel(missing,'slab','slabs'),'Eksik · '+missing+' plaka')
        ].filter(Boolean).join('\n');
      }),contact].filter(Boolean).join('\n');
  }
  function replacementField(change,index,chosen){
    const group=document.createElement('fieldset');
    group.className='stock-replacements';
    const legend=document.createElement('legend');
    legend.textContent=change.options.length?say('Available alternatives','Stoktaki alternatifler'):
      say('No close match in stock. Ask Lucra for options.','Stokta yakın eşleşme yok. Lucra’ya danışın.');
    group.append(legend);
    if(!change.options.length)return group;
    function choice(option){
      const lot=option?.lot;
      const label=document.createElement('label'),radio=document.createElement('input');
      radio.type='radio';radio.name='replacement-'+index;
      radio.checked=!lot;
      const description=document.createElement('span');
      description.textContent=say('Let Lucra suggest an alternative','Alternatifi Lucra önersin');
      if(lot){
        radio.value=productKey(lot);
        const name=document.createElement('strong'),detail=document.createElement('small');
        name.textContent=identity(lot);
        detail.textContent=[option.family?say('Same stone','Aynı taş'):say('Similar color','Benzer renk'),
          ...finishLabels(lot),LucraUnits.gauge(lot.thicknessMm),
          option.fit.active?fitLabel(lot,option.fit):productStock(lot)].filter(Boolean).join(' · ');
        description.replaceChildren(name,detail);
      }
      radio.onchange=()=>{
        if(lot)chosen.set(change.lot,lot);else chosen.delete(change.lot);
        // A lot cannot be offered twice for separate quantities.
        const used=new Set([...chosen.values()].map(productKey));
        for(const other of panel.querySelectorAll('.stock-replacements input')){
          other.disabled=!other.checked && used.has(other.value);
        }
      };
      label.append(radio,description);
      if(!lot){group.append(label);return}
      const row=document.createElement('div');
      row.className='stock-choice';
      row.append(LucraSlabPreview.preview(lot),label);
      group.append(row);
    }
    for(const option of change.options)choice(option);
    choice(null);
    return group;
  }
  function show(title,note,changes,actions,chosen){
    panel.innerHTML='<h2 id="stockCheckTitle" tabindex="-1"></h2><p id="stockCheckNote"></p><div></div><div class="stock-options"></div>';
    panel.querySelector('h2').textContent=title;
    panel.querySelector('p').textContent=note;
    for(const [i,change] of changes.entries()){
      const {name,detail,options}=change;
      const row=document.createElement('p'),label=document.createElement('strong');
      label.textContent=name;
      row.append(label,document.createElement('br'),detail);
      if(change.original)row.append(document.createElement('br'),change.original);
      panel.querySelector('div').append(row);
      if(options)panel.querySelector('div').append(replacementField(change,i,chosen));
    }
    for(const [label,action] of actions){
      const button=document.createElement('button');
      button.type='button';
      button.className=action?'primary':'secondary';
      button.textContent=label;
      button.onclick=()=>{panel.close();action?.()};
      panel.lastElementChild.append(button);
    }
    if(!panel.open)panel.showModal();
    panel.querySelector('h2').focus();
    panel.scrollTop=0;
  }
  async function check({items,channel,contact='',current,deliver},review=null){
    if(checking || panel.open || !items.length)return;
    checking=true;
    const controller=new AbortController();
    const back=[say('Back','Geri')];
    const cancel=()=>{controller.abort();panel.close()};
    let prompted=false;
    const pending=setTimeout(()=>{
      prompted=true;
      show(say('Checking stock…','Stok kontrol ediliyor…'),
        say('Checking the latest catalogue.','Son katalog kontrol ediliyor.'),[],[[t('cancel'),cancel]]);
    },650);
    let expired=false;
    const timeout=setTimeout(()=>{expired=true;controller.abort()},8000);
    window.addEventListener('popstate',cancel,{once:true});
    panel.oncancel=cancel;
    let changes;
    try{changes=differences(items,await snapshot(controller.signal))}
    catch{changes=null}
    finally{
      clearTimeout(timeout);clearTimeout(pending);
      checking=false;
      panel.oncancel=null;
      window.removeEventListener('popstate',cancel);
      panel.close();
    }
    if((controller.signal.aborted && !expired) || !current())return;
    const proceed=message=>{if(current())deliver(message)};
    // Revalidate the chosen block and the original changes immediately before
    // handoff. A different snapshot never silently swaps in a different lot.
    if(review && changes){
      const same=changes.length===review.changes.length && changes.every((change,i)=>{
        const prior=review.changes[i],selected=review.chosen.get(change.lot);
        return change.lot===prior.lot && change.detail===prior.detail && (!selected ||
          change.options?.some(({lot})=>productKey(lot)===productKey(selected) &&
            identity(lot)===identity(selected) && lot.pcs===selected.pcs && lot.sqm===selected.sqm &&
            lot.thicknessMm===selected.thicknessMm && packing(lot)===packing(selected) &&
            LucraSlabPreview.photos(lot).map(p=>p.fileId).join(',')===LucraSlabPreview.photos(selected).map(p=>p.fileId).join(',')));
      });
      if(same){
        const send=()=>proceed(enquiry(items,contact,changes,review.chosen));
        if(!prompted && navigator.userActivation?.isActive!==false)return send();
        return show(say('Stock checked','Stok kontrol edildi'),
          [...review.chosen.values()].map(identity).join(' · '),[],
          [[channel==='copy'?say('Copy request','Talebi kopyala'):t(channel==='email'?'quoteEmailDraft':'quoteWhatsAppDraft'),send],back]);
      }
      if(!changes.length)return show(say('Stock changed again','Stok tekrar değişti'),
        say('Review your original selection before continuing.','Devam etmeden önce ilk seçiminizi kontrol edin.'),[],[back]);
    }
    if(changes && !changes.length){
      // Restore a user gesture after a slow request for mobile browsers and clipboard access.
      if(!prompted && navigator.userActivation?.isActive!==false)return deliver();
      const label=channel==='copy'?say('Copy','Kopyala'):t(channel==='email'?'quoteEmailDraft':'quoteWhatsAppDraft');
      return show(say('Stock checked','Stok kontrol edildi'),say('No changes in the latest catalogue.','Son katalogda değişiklik yok.'),
        [],[[label,()=>proceed()],back]);
    }
    const action=channel==='copy'?say('Copy availability request','Stok talebini kopyala'):
      channel==='email'?say('Ask by email','E-posta ile sor'):say('Ask on WhatsApp','WhatsApp ile sor');
    const retry=()=>{if(current())check({items,channel,contact,current,deliver})};
    const note=say('Your selections are unchanged. You can ask about availability and alternatives without sending the original quote or plan.',
      'Seçimleriniz korundu. İlk teklifi veya planı göndermeden stok ve alternatif sorabilirsiniz.');
    const chosen=new Map();
    const ask=()=>chosen.size?check({items,channel,contact,current,deliver},{chosen,changes}):proceed(enquiry(items,contact,changes));
    const info=review && changes?say('Stock changed again. Please review the options. ','Stok tekrar değişti. Seçenekleri kontrol edin. '):'';
    const help=changes?.some(c=>c.options?.length)?say('Choose a replacement to ask about. Your list and plan stay unchanged.',
      'Sormak istediğiniz alternatifi seçin. Listeniz ve planınız değişmez.'):note;
    const heading=changes?.every(c=>c.alreadyReserved)?say('Check reserved stock','Rezerve stoku kontrol edin'):
      changes?say('Stock has changed','Stok değişti'):say('Couldn’t check stock','Stok kontrol edilemedi');
    show(heading,info+help,changes||[],
      [...(changes?[]:[[say('Try again','Tekrar dene'),retry]]),[action,ask],back],chosen);
  }
  function availableLink(parent,lot,needs){
    if(!window.LucraCriteria || salesUnlocked)return;
    parent.querySelector('.available-matches')?.remove();
    // Build a new, public filter URL. Never carry the current query, project,
    // selection, or contact information into the buyer's new tab.
    const fields={dimensionFilter:'',sortSelect:'recommended'};
    const keys=['minSlabLength','minSlabWidth','minSlabs','maxSlabs','minArea','maxArea','thicknessFilter','minFitArea'];
    keys.forEach((key,i)=>{fields[key]=needs?.[i]??''});
    if(needs?.[9]){fields.minFitArea=needs[8];fields.waste=needs[9]}
    const category=lot.materialCategory||'all';
    const url=LucraCriteria.link(location.href,{fields,status:'available',category,colours:{choices:[]}},'');
    if(language==='tr')url.searchParams.set('lang','tr');
    const link=document.createElement('a');
    link.className='available-matches';
    link.target='_blank';link.rel='noopener noreferrer';
    link.href=url.href;
    link.textContent=say('See available matches ↗','Uygun stokları gör ↗');
    parent.append(link);
  }
  window.LucraQuoteStock={check,availableLink};
})();
