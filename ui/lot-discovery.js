/* One exact block, available substitutes and a device-local return path. */
(() => {
  if(salesUnlocked)return;
  const choices=window.LucraLotChoices;
  const byId=id=>document.getElementById(id);
  const say=(en,tr)=>language==='tr'?tr:en;
  const privateView=()=>sharedCollectionActive || window.LucraResults?.active ||
    document.body.classList.contains('sales-mode');
  const describe=lot=>({family:LucraMaterials.family(lot),finishes:catalogueFacets(lot).surfaceFilter});
  function element(tag,cls,text) {
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  function button(cls,text,click) {
    const el=element('button',cls,text);
    el.type='button';
    el.addEventListener('click',click);
    return el;
  }
  function lotRow(lot,detail,photo=productThumbnailImage(lot)) {
    const row=button('lot-row','',()=>{
      openProduct(productKey(lot));
      if(dialog.open) {
        dialog.scrollTop=0;
        dialog.querySelector('.dialog-info').scrollTop=0;
      }
    });
    if(photo?.thumbSrc || photo?.src) {
      const img=element('img','lot-thumb');
      img.alt='';
      img.loading='lazy';
      img.onerror=()=>img.remove();
      img.src=photo.thumbSrc||photo.src;
      row.append(img);
    }
    const label=element('span','lot-row-label');
    label.append(element('strong','',[lot.name,lot.code].filter(Boolean).join(' · ')),element('small','',detail));
    row.append(label);
    return row;
  }

  function sizeComparison(source,lot) {
    const a=LucraSizing.averageSize(source),b=LucraSizing.averageSize(lot);
    if(!b || b.partial)return say('Size to confirm','Ölçü teyit edilmeli');
    const label=say('Avg. ','Ort. ')+LucraUnits.average(b.height,b.width);
    if(!a || a.partial)return label;
    const length=Math.round(b.height)-Math.round(a.height);
    const width=Math.round(b.width)-Math.round(a.width);
    const differences=[];
    if(length)differences.push(LucraUnits.distance(Math.abs(length))+' '+LucraUnits.length+' '+(length<0?say('shorter','daha kısa'):say('longer','daha uzun')));
    if(width)differences.push(LucraUnits.distance(Math.abs(width))+' '+LucraUnits.length+' '+(width<0?say('narrower','daha dar'):say('wider','daha geniş')));
    return label+(differences.length?' · '+differences.join(', '):'');
  }

  function alternatives(lot,needs) {
    const section=element('div','lot-options');
    const rows=element('div','lot-options-list');
    rows.hidden=true;
    const toggle=button('lot-toggle',say('See alternatives','Alternatifleri gör'),()=>{
      rows.hidden=!rows.hidden;
      toggle.setAttribute('aria-expanded',String(!rows.hidden));
      if(rows.hidden)return;
      requestAnimationFrame(()=>section.scrollIntoView({block:'nearest',behavior:'instant'}));
      if(rows.childElementCount)return;
      const filters=window.LucraDrawer?.applied()||catalogueChoices();
      const pool=filteredProducts('',false,{...filters,status:'all'}).filter(window.lucraMatchesMaterialCategory);
      const ranked=choices.rank(lot,pool,needs,describe);
      if(!ranked.length) {
        rows.append(element('p','',say('No available lots match these requirements.','Bu gereksinimlere uygun stokta lot yok.')));
        return;
      }
      rows.append(element('p','',say('Available now','Stokta')+(needs?' · '+LucraSizing.describe(needs,language==='tr'):'')));
      for(const {lot:other,fit,family,colour,finish} of ranked) {
        const differences=[
          family?say('Same stone','Aynı taş'):materialLabel(other),
          colour?say('Same base color','Aynı zemin rengi'):visualTagLabel(other.baseColour||''),
          finish?say('Same finish','Aynı yüzey'):finishLabels(other).join(' / '),
          fit.active?fitLabel(other,fit):productStock(other)
        ];
        const row=lotRow(other,differences.filter(Boolean).join(' · '),LucraSlabPreview.photos(other)[0]||null);
        row.querySelector('.lot-row-label').append(element('small','lot-difference',sizeComparison(lot,other)));
        rows.append(row);
      }
    });
    toggle.setAttribute('aria-expanded','false');
    section.append(toggle);
    if(needs?.[2] && !catalogueSearch().parse(effectiveCatalogue().query).some(p=>p.kind==='same') && !lot.reserved && !enquiryOnly(lot) && !dialog.open && window.LucraContainerPreview) {
      section.append(button('lot-toggle lot-combine',say('Combine lots','Lotları birleştir'),
        ()=>window.LucraContainerCart.openBuilder([],{combine:productKey(lot)})));
    }
    section.append(rows);
    return section;
  }

  function blockActions(lot) {
    const actions=element('div','block-actions');
    actions.append(button('secondary',say('View lot','Lotu incele'),()=>openProduct(productKey(lot))));
    if(!lot.reserved && !lot.sold && !enquiryOnly(lot))
      actions.append(button('primary',t('requestQuote'),()=>openShortlistQuoteDialog([lot])));
    return actions;
  }

  grid.addEventListener('catalogue-rendered',()=>{
    byId('emptyState').querySelector('.lot-options')?.remove();
    const exact=choices.exact(search.value,catalogueSearch().match(search.value));
    const needs=LucraNeeds.applied();
    const allow=!privateView();
    if(allow && exact && !empty.hidden && choices.needsOptions(exact,needs))
      byId('emptySearchDetail').after(alternatives(exact,needs));
    if(window.LucraDiscovery?.grouped())return;
    for(const card of catalogCards.values()) {
      const lot=cardProducts.get(card);
      const wide=allow && lot===exact && catalogCards.size===1;
      card.classList.toggle('block-result',wide);
      const info=card.querySelector('.card-info');
      const actions=info.querySelector('.block-actions');
      if(wide && !actions)info.append(blockActions(lot));
      if(!wide)actions?.remove();
      info.querySelector('.lot-options')?.remove();
      if(allow && choices.needsOptions(lot,needs))
        info.querySelector('.card-actions').before(alternatives(lot,needs));
    }
  });

  // A link sent by someone else must neither expose nor contribute to personal history.
  const entry=new URL(location.href);
  const fromLink=Boolean(entry.hash && entry.hash!=='#catalog') ||
    ['collection','results','block','stone','photo','fit','view','add','plan'].some(k=>entry.searchParams.has(k));
  const key=window.LucraProjects?.keys.recent||'lucraRecentLots.v1:'+entry.pathname.replace(/index\.html$/,'');
  const sheet=byId('previewListDialog');
  function recent() {
    try {
      const ids=JSON.parse(localStorage.getItem(key)||'[]');
      return Array.isArray(ids)?ids.slice(0,6):[];
    } catch { return []; }
  }
  function renderRecent() {
    const body=byId('previewListBody');
    const old=body.querySelector('.lot-recent');
    const expanded=old?.open;
    old?.remove();
    if(fromLink || privateView())return;
    const lots=recent().map(id=>products.find(lot=>productKey(lot)===id)).filter(Boolean);
    if(!lots.length)return;
    const section=element('details','lot-recent');
    section.open=Boolean(expanded);
    section.append(element('summary','',say('Recently viewed','Son görüntülenenler')+' ('+lots.length+')'));
    const bar=element('div','lot-recent-bar');
    const clear=button('lot-clear',say('Clear history','Geçmişi temizle'),()=>{
      try { localStorage.removeItem(key); } catch { return; }
      section.remove();
      sheet.querySelector('[data-preview-close]').focus();
    });
    bar.append(element('span','',say('This device only','Yalnızca bu cihaz')),clear);
    section.append(bar);
    for(const lot of lots)section.append(lotRow(lot,[statusLabel(lot),cardSpecifications(lot)].filter(Boolean).join(' · ')));
    body.append(section);
  }
  new MutationObserver(()=>{if(sheet.open)renderRecent();}).observe(sheet,{attributes:true,attributeFilter:['open']});
  const show=openProduct;
  openProduct=function(id) {
    show(id);
    if(!dialog.open || !currentProduct || productKey(currentProduct)!==id)return;
    dialog.querySelector('.lot-options')?.remove();
    if(privateView())return;
    const needs=LucraNeeds.current(id);
    if(choices.needsOptions(currentProduct,needs))byId('fitSummary').after(alternatives(currentProduct,needs));
    if(fromLink)return;
    const ids=[id,...recent().filter(other=>other!==id)].slice(0,6);
    try { localStorage.setItem(key,JSON.stringify(ids)); } catch {}
    // Preserve the focused row until My List reopens.
  };
})();
