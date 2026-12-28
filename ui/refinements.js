/* Customer enquiries and freshness feedback reuse the original app actions. */
(() => {
  const footer = document.querySelector('body > footer > span');
  const time = document.createElement('time');
  footer.replaceChildren(time);
  function updateFooter() {
    const valid = syncedAt && Number.isFinite(Date.parse(syncedAt));
    time.textContent = valid ? `${t('lastUpdated')}: ${syncDateLabel(syncedAt)}` : 'Last update unavailable';
    if (valid) time.dateTime = new Date(syncedAt).toISOString();
    else time.removeAttribute('datetime');
  }
  const originalRender = render;
  render = function(...args) { const result = originalRender(...args); updateFooter(); return result; };
  updateFooter();

  // A lot quote is one browser-history layer above the gallery or My List.
  const quote = document.querySelector('#shortlistQuoteDialog');
  const session = `quote-${Date.now()}`;
  let activeToken = null, serial = 0, replaying = false;
  const drafts = new Map();
  const ownState = () => history.state?.__lucraQuote?.session === session ? history.state.__lucraQuote : null;
  // Keep buyer details in this tab's memory for this one history entry.
  // Contact fields must never enter history.state, URLs or project storage.
  const contactFields=['quoteContactName','quoteEmail','quotePhone','quoteDelivery',
    'quoteCompany','quoteAddress','quoteProject','quoteNotes'].map(id=>document.getElementById(id));
  function rememberQuantities(token) {
    const draft = drafts.get(token);
    if(!draft)return;
    draft.details=contactFields.map(field=>field.value);
    draft.expanded=document.getElementById('quoteOptional').open;
    draft.options={...draft.options,requirements:new Map(quoteLots.map(item=>[productKey(item.product),item.needs]))};
    draft.quantities = quoteItemsFromForm().map(({product,mode,input,row}) => ({
      key:productKey(product),mode,value:input?.value,includePicks:row.querySelector('[data-include-picks]')?.checked
    }));
  }
  const originalOpen = openShortlistQuoteDialog;
  openShortlistQuoteDialog = function(records = selectedPresentationProducts(), options = {}) {
    const wasOpen = quote.open;
    originalOpen(records, options);
    if (!quote.open || replaying || wasOpen) return;
    activeToken = ++serial;
    drafts.clear();
    drafts.set(activeToken, {options});
    history.pushState({...history.state, __lucraQuote:{session, token:activeToken, keys:records.map(productKey)}}, '', location.href);
  };
  quote.addEventListener('close', () => {
    if (quote.open || activeToken === null) return;
    const token = activeToken;
    rememberQuantities(token);
    activeToken = null;
    if (ownState()?.token === token) history.back();
  });
  window.addEventListener('popstate', () => {
    const state = ownState();
    if (!state) {
      if (quote.open) {
        rememberQuantities(activeToken);
        activeToken = null;
        quote.close();
      }
      return;
    }
    if (quote.open) return;
    const draft = drafts.get(state.token);
    if (draft?.options.plan && !document.querySelector('#cbWorkspace[open]')) return;
    const savedListQuote=draft?.options.fromList && window.LucraProjects?.restoreAmounts;
    const records = savedListQuote ? selectedPresentationProducts() :
      state.keys.map(key => products.find(product => productKey(product) === key)).filter(Boolean);
    replaying = true;
    openShortlistQuoteDialog(records, draft?.options);
    replaying = false;
    if (!quote.open) return;
    activeToken = state.token;
    if(draft?.details){
      contactFields.forEach((field,index)=>{field.value=draft.details[index]});
      document.getElementById('quoteOptional').open=draft.expanded;
    }
    const rows = new Map(quoteItemsFromForm().map(item => [productKey(item.product), item]));
    for (const {key,mode,value,includePicks} of draft?.quantities || []) {
      const row = rows.get(key);
      if (!row?.input) continue;
      if(!savedListQuote){
        row.row.querySelector('select').value = mode;
        row.input.value = value;
      }
      const picks=row.row.querySelector('[data-include-picks]');
      if(picks && includePicks!==undefined)picks.checked=includePicks;
    }
    updateQuoteStockWarnings();
  });
})();

/* One buyer list. Keep the original controls and their event handlers. */
(() => {
  const byId=id=>document.getElementById(id);
  const sheet=byId('previewListDialog'), panel=byId('presentationCollection');
  const say=LucraReview.say;
  const title=byId('presentationCollectionName'),field=title.closest('label');
  const editTitle=say('Edit list title','Liste başlığı');
  title.placeholder=say('Optional title for this list','İsteğe bağlı liste başlığı');
  field.querySelector('span').textContent=say('List title · Visible in shared links','Liste başlığı · Paylaşılan bağlantılarda görünür');
  const edit=document.createElement('button');
  edit.type='button';edit.id='editListTitle';
  edit.setAttribute('aria-controls',title.id);
  sheet.querySelector('header').append(edit);
  function editing(show){
    field.hidden=!show;
    edit.textContent=show?say('Done','Bitti'):editTitle;
    edit.setAttribute('aria-expanded',String(show));
    if(show)title.focus();
    else persistCustomerCollectionTitle();
    byId('presentationCollectionTitle').hidden=!customerCollectionTitle || show;
  }
  field.hidden=true;
  edit.textContent=editTitle;
  edit.setAttribute('aria-expanded','false');
  edit.onclick=()=>editing(field.hidden);
  title.addEventListener('change',persistCustomerCollectionTitle);
  title.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();editing(false);edit.focus()}
  });
  const copy=panel.querySelector('.presentation-collection-copy');
  const summary=document.createElement('p');
  summary.className='preview-list-compact-totals';
  summary.setAttribute('role','status');
  const detail=document.createElement('details');
  detail.className='list-stock-details';
  detail.innerHTML='<summary>'+say('Details','Ayrıntılar')+'</summary>';
  detail.append(byId('presentationCollectionSummary'));
  const line=document.createElement('div');
  line.className='list-stock';
  line.append(summary,detail);
  const actions=panel.querySelector('.presentation-collection-actions');
  const compare=actions.querySelector('.preview-compare-list');
  const share=actions.querySelector('.preview-share-list');
  const container=byId('buildContainerFromList');
  const quote=byId('requestPresentationQuote');
  const utilities=document.createElement('details');
  utilities.className='preview-list-utilities';
  utilities.innerHTML='<summary>'+say('Share, PDF and more','Paylaş, PDF ve diğerleri')+'</summary>';
  const sharingNote=document.createElement('small');
  sharingNote.textContent=say('List links share lots. Preferred slabs stay private.','Liste bağlantısı lotları paylaşır. Tercih ettiğiniz plakalar gizli kalır.');
  utilities.append(sharingNote,actions);
  share.textContent=say('Share My List','Listemi paylaş');
  actions.querySelector('#sharePresentationCollection').hidden=!navigator.share;
  compare.textContent=say('Compare','Karşılaştır');
  container.textContent=say('Build container','Konteyner planla');
  const footer=document.createElement('div');
  footer.className='list-footer';
  footer.append(compare,container,quote);
  const rows=byId('presentationCollectionItems');
  copy.replaceChildren(byId('presentationCollectionTitle'),field,line,rows,utilities,panel.querySelector('.preview-share-feedback'));
  panel.append(footer);
  sheet.addEventListener('close',()=>{
    if(sheet.open)return;
    if(!field.hidden)editing(false);
    utilities.open=detail.open=false;
  });
  const original=renderPresentationCollection;
  renderPresentationCollection=function(...args){
    const result=original(...args);
    const selected=selectedPresentationProducts(), total=LucraSizing.totals(selected);
    byId('previewListTitle').textContent=t('myListNav')+' ('+total.bundles+')';
    byId('previewListEmpty').textContent=say('Bookmark a lot to save it here.','Lotu burada saklamak için yer işaretine dokunun.');
    edit.hidden=!total.bundles;
    const name=byId('presentationCollectionTitle');
    // Reuse the app-owned title after each render without adding a second count.
    name.hidden=!customerCollectionTitle || !field.hidden;
    const incomplete=total.missingArea || total.missingSlabs;
    summary.textContent=[countLabel(total.bundles,'bundleSingular','bundles'),
      total.missingSlabs===total.bundles?say('Slabs unknown','Adet belirsiz'):countLabel(total.slabs,'slab','slabs'),
      total.missingArea===total.bundles?say('Area unknown','Alan belirsiz'):displayArea(total.area)+' '+LucraUnits.area,
      incomplete && say('Known totals only','Bilinen toplamlar')].filter(Boolean).join(' · ');
    const {kgPerSqm,slabThicknessMm}=LucraContainerCore.packing;
    const mismatch=selected.some(p=>verifiedThicknessMm(p) && p.thicknessMm!==slabThicknessMm);
    byId('presentationCollectionSummary').textContent=[
      !total.missingArea && total.area>0 && say(Math.round(total.area*kgPerSqm)+' kg estimated at '+LucraUnits.gauge(slabThicknessMm),LucraUnits.gauge(slabThicknessMm)+' için tahmini '+Math.round(total.area*kgPerSqm).toLocaleString('tr-TR')+' kg'),
      mismatch && say('Verify thickness before loading','Yüklemeden önce kalınlığı teyit edin'),
      collectionUpdatedLabel(),t('availabilityNote')].filter(Boolean).join(' · ');
    compare.disabled=total.bundles<2;
    container.disabled=!total.bundles;
    return result;
  };
  renderPresentationCollection();
})();
