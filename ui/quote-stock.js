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
    return items.flatMap(({lot,photos=[]})=>{
      const current=byKey.get(productKey(lot));
      const changes=[];
      if(!current)changes.push(say('No longer listed','Artık listelenmiyor'));
      else if(ambiguous.has(bundleBase(lot)) || current.code!==lot.code || current.name!==lot.name)
        changes.push(say('Lot reference changed. Confirm the block with Lucra.','Lot bilgisi değişti. Bloğu Lucra ile teyit edin.'));
      else {
        if(lotStatus(lot)!==lotStatus(current))changes.push(statusLabel(lot)+' → '+statusLabel(current));
        for(const [key,unit] of [['pcs','pcs'],['sqm','m²'],['thicknessMm','mm']]){
          const before=fact(lot[key],unit),after=fact(current[key],unit);
          if(before!==after)changes.push(before+' → '+after);
        }
        if(packing(lot)!==packing(current))changes.push(say('Packing or sizes changed','Paketleme veya ölçüler değişti'));
        if(photos.some(im=>!current.images.some(next=>next.fileId===im.fileId && next.slabNumber===im.slabNumber)))
          changes.push(say('Selected photos changed','Seçilen fotoğraflar değişti'));
      }
      return changes.length?[{lot,name:identity(lot),detail:changes.join(' · ')}]:[];
    });
  }

  // A changed lot must not leave the browser as a current offer or an outdated load.
  function enquiry(items,contact,changes){
    return [say('Hello Lucra, please check current availability and suggest alternatives if needed.',
      'Merhaba Lucra, güncel stok durumunu kontrol edip gerekirse alternatif önerebilir misiniz?'),
      ...items.map(({lot,request})=>{
        const change=changes?.find(row=>row.lot===lot);
        return [identity(lot),request && t('quoteRequested')+' · '+request,
          change && say('Catalogue update','Katalog güncellemesi')+' · '+change.detail].filter(Boolean).join(' · ');
      }),contact].filter(Boolean).join('\n');
  }
  function show(title,note,changes,actions){
    panel.innerHTML='<h2 id="stockCheckTitle" tabindex="-1"></h2><p id="stockCheckNote"></p><div></div><div class="stock-options"></div>';
    panel.querySelector('h2').textContent=title;
    panel.querySelector('p').textContent=note;
    for(const {name,detail} of changes){
      const row=document.createElement('p'),label=document.createElement('strong');
      label.textContent=name;
      row.append(label,document.createElement('br'),detail);
      panel.querySelector('div').append(row);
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
  }
  async function check({items,channel,contact='',current,deliver}){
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
    show(changes?say('Stock has changed','Stok değişti'):say('Couldn’t check stock','Stok kontrol edilemedi'),note,changes||[],
      [...(changes?[]:[[say('Try again','Tekrar dene'),retry]]),[action,()=>proceed(enquiry(items,contact,changes))],back]);
  }
  window.LucraQuoteStock={check};
})();
