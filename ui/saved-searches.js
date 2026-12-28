(() => {
  const store=window.LucraProjects;
  if(!store?.ui)return;
  const {say,node,button,bar,show,body,panel,note,sheet,title,warn}=store.ui;
  const $=id=>document.getElementById(id);
  const savedLabel=say('Saved searches','Kayıtlı aramalar');
  const saveLabel=say('Save search','Aramayı kaydet');
  const unavailable=say('Stock update unavailable. Your previous results are unchanged.',
    'Stok güncellemesi alınamadı. Önceki sonuçlarınız korundu.');
  const listButton=button(savedLabel,showSearches,'search-library');
  bar.append(listButton);
  const control=button('',()=>showSearches(control.dataset.save==='yes'));
  control.id='savedSearches';
  control.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg><span></span><b></b>';
  for(const el of [control,listButton]){
    el.setAttribute('aria-haspopup','dialog');
    el.setAttribute('aria-controls',panel.id);
  }
  $('shareResults').before(control);
  const key=store.keys.searches;
  const {check}=store;
  const read=params=>LucraResults.read(new URLSearchParams(params));
  store.validateSearch=({params,label,seen})=>{
    check(typeof params==='string' && params.length<2500 && read(params));
    check(typeof label==='string' && label.length<=600 && typeof seen.at==='string' && Number.isFinite(Date.parse(seen.at)));
    const rows=seen.rows.map(([id,stamp])=>{
      check(typeof id==='string' && /^drive-[-\w]{1,180}$/.test(id) && typeof stamp==='string');
      return [id,stamp];
    });
    return {params,label,seen:{at:seen.at,rows}};
  };
  let entries=[],broken=false,stock,comparisons=[],visibleChanges;
  try{
    entries=JSON.parse(localStorage.getItem(key)||'[]');
    check(Array.isArray(entries));
    for(const entry of entries)check(typeof entry.params==='string' && typeof entry.label==='string' &&
      Array.isArray(entry.seen?.rows) && entry.seen.rows.every(row=>Array.isArray(row)));
  }catch{entries=[];broken=true}
  const current=()=>LucraCriteria.link(basePageUrl(),catalogueChoices(),search.value.trim())?.searchParams.toString();
  function snapshot(model){
    if(!store.fresh || !model)return null;
    const rows=[];
    for(const lot of filteredProducts(model.query,false,model)){
      if(!lot.stableFolderId && !lot.folderId)continue;
      const lines=lot.lines?.map(line=>[line.block,line.widthCm,line.heightCm,line.pcs,line.finish]);
      const stamp=JSON.stringify([lotStatus(lot),lot.pcs,lot.sqm,lot.finish,lot.thicknessMm,lot.dimensions,lines]);
      rows.push([productKey(lot),stamp]);
    }
    return {at:syncedAt,rows};
  }
  const count=change=>change?change.added.length+change.updated.length+change.gone.length:0;
  function refresh(){
    stock=products;
    comparisons=entries.map(entry=>{
      const model=read(entry.params), now=snapshot(model);
      const diff=store.changes(entry.seen,now);
      return {model,now,diff};
    });
    const total=comparisons.filter(c=>count(c.diff)).length;
    const label=total?savedLabel+' · '+total+say(' updated',' güncel'):savedLabel;
    control.querySelector('b').textContent=total||'';
    listButton.replaceChildren(node('span','',savedLabel));
    if(total)listButton.append(node('span','',total+say(' updated',' güncel')));
    listButton.title=label;
    updateButton();
  }
  function updateButton(){
    const applied=!$('shareResults').hidden;
    const params=applied && current();
    const save=applied && !control.querySelector('b').textContent && !entries.some(e=>e.params===params);
    control.dataset.save=save?'yes':'no';
    const text=save?saveLabel:savedLabel;
    control.hidden=sharedCollectionActive || LucraResults.active || LucraResults.suggesting || (!applied && !entries.length);
    control.querySelector('span').textContent=text;
    control.dataset.mobile=save?saveLabel:say('Searches','Aramalar');
    control.title=save?saveLabel:listButton.title;
    control.setAttribute('aria-label',control.title);
  }
  function write(next){
    if(broken){warn();return false}
    try{
      store.setItem(key,JSON.stringify(next));
      entries=next;
      refresh();
      return true;
    }catch{warn();return false}
  }
  function describe(diff){
    if(!diff)return unavailable;
    return [
      diff.added.length && diff.added.length+say(' new',' yeni'),
      diff.updated.length && diff.updated.length+say(' changed',' değişti'),
      diff.gone.length && diff.gone.length+say(' no longer matching',' artık eşleşmiyor')
    ].filter(Boolean).join(' · ')||say('No changes','Değişiklik yok');
  }
  function open(entry,{model,now,diff}){
    if(!model)return;
    if(diff && !write(entries.map(e=>e===entry?{...e,seen:now}:e)))return;
    panel.close();
    if(sheet.open)sheet.close();
    store.savedCategory=model.category;
    visibleChanges=count(diff)?{params:entry.params,diff}:null;
    LucraResults.openSaved(model);
    $('catalog').scrollIntoView({block:'start',behavior:'instant'});
    control.focus({preventScroll:true});
  }
  function showSearches(saveNow=false){
    show(savedLabel);
    refresh();
    body.append(node('p','',[title(store.item),say('This device only','Yalnızca bu cihaz')].join(' · ')));
    const params=current(),model=params && read(params);
    const existing=entries.some(entry=>entry.params===params);
    if(!LucraResults.suggesting && !$('shareResults').hidden && !existing){
      const label=[search.value.trim(),...LucraResults.summary()].filter(Boolean).join(' · ');
      const section=node('section','project-current');
      const save=button(saveLabel,()=>{
        const seen=snapshot(model);
        if(!seen){note.textContent=unavailable;return}
        if(write([{params,label,seen},...entries])){
          showSearches();
          const success=node('p','project-success',say('Search saved. We’ll show changes here when stock updates.',
            'Arama kaydedildi. Stok güncellendiğinde değişiklikleri burada görebilirsiniz.'));
          success.role='status';
          body.prepend(success);
        }
      },'project-primary');
      section.append(node('small','',say('Current search','Geçerli arama')),node('h3','',label),save);
      if(!model || !store.fresh || broken || store.blocked){
        save.disabled=true;
        section.append(node('p','',!model?say('Shorten the search and remove contact details.',
          'Aramayı kısaltın ve iletişim bilgilerini kaldırın.'):unavailable));
      }
      body.append(section);
      if(saveNow===true && !save.disabled){save.click();return}
    }else if(!entries.length){
      body.append(node('p','',say('Search or filter the catalogue, then choose Save search next to the results.',
        'Katalogda arama yapın veya filtreleyin, ardından sonuçların yanındaki Aramayı kaydet seçeneğine dokunun.')));
    }
    if(entries.length)body.append(node('small','',say('Since you last opened each search','Her aramayı son açtığınızdan beri')));
    entries.forEach((entry,i)=>{
      const change=comparisons[i], {model,now,diff}=change;
      const row=node('section','search-row');
      const view=button('',()=>open(entry,change),'project-row');
      const label=model?[model.query,...LucraResults.summary(model)].filter(Boolean).join(' · '):entry.label;
      view.append(node('strong','',label),node('span',count(diff)?'search-delta':'',describe(diff)));
      if(!model)view.disabled=true;
      if(diff){
        for(const [ids,kind] of [[diff.added,say('New','Yeni')],[diff.updated,say('Changed','Değişti')]]){
          if(!ids.length)continue;
          const names=products.filter(lot=>ids.includes(productKey(lot))).map(lot=>lot.code||lot.name);
          view.append(node('span','',kind+' · '+names.slice(0,4).join(' · ')+(names.length>4?' …':'')));
        }
        view.append(node('span','',now.rows.length+say(now.rows.length===1?' match':' matches',' eşleşme')+
          ' · '+say('Open results','Sonuçları aç')));
      }
      const remove=button(say('Remove','Kaldır'),()=>{
        const previous=entries;
        if(!write(entries.filter(e=>e!==entry)))return;
        showSearches();
        const undo=button(say('Undo','Geri al'),()=>{if(write(previous))showSearches()});
        body.prepend(undo);
        undo.focus();
      },'project-danger');
      remove.setAttribute('aria-label',remove.textContent+' · '+label);
      row.append(view,remove);
      body.append(row);
    });
    body.append(node('p','',store.fresh?say('Stock updated ','Stok güncellendi ')+syncDateLabel(syncedAt):unavailable));
    if(store.blocked||broken)warn();
  }
  grid.addEventListener('catalogue-rendered',()=>{
    if(stock!==products || !store.fresh)refresh();
    else updateButton();
    for(const label of grid.querySelectorAll('.search-change'))label.remove();
    if(!visibleChanges)return;
    if(visibleChanges.params!==current()){visibleChanges=null;return}
    for(const kind of ['added','updated'])for(const id of visibleChanges.diff[kind]){
      const heading=catalogCards.get(id)?.querySelector('.card-heading');
      heading?.append(node('span','search-change',kind==='added'?say('New match','Yeni eşleşme'):say('Changed','Değişti')));
    }
  });
})();
