(() => {
  const store=window.LucraProjects;
  if(!store?.privatePage)return;
  const $=id=>document.getElementById(id);
  const say=(en,tr)=>language==='tr'?tr:en;
  const title=item=>item.name||say('My project','Projem');
  const projects=say('Projects','Projeler');
  const cancel=say('Cancel','İptal'),remove=say('Delete','Sil');
  function node(tag,cls,text){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  function button(text,action,cls){
    const el=node('button',cls,text);
    el.type='button';
    el.onclick=action;
    return el;
  }
  const sheet=$('previewListDialog'), workspace=$('cbWorkspace');
  const bar=node('div','project-bar');
  const manage=button('',showProjects,'project-switch');
  const plan=button('',showProjects,'project-switch');
  for(const el of [manage,plan]){
    el.setAttribute('aria-haspopup','dialog');
    el.setAttribute('aria-controls','projectPanel');
  }
  bar.append(manage);
  $('previewListBody').prepend(bar);
  $('cbShare').before(plan);
  const panel=node('dialog','project-panel');
  panel.id='projectPanel';
  panel.setAttribute('aria-labelledby','projectHeading');
  const heading=node('h2');
  heading.id='projectHeading';
  const header=node('header');
  const close=button('×',()=>panel.close(),'project-close');
  close.setAttribute('aria-label',say('Close','Kapat'));
  header.append(heading,close);
  const body=node('div','project-body');
  const note=node('p','project-message');
  note.role='status';
  panel.append(header,body,note);
  document.body.append(panel);
  function show(text){
    heading.textContent=text;
    body.replaceChildren();
    note.textContent='';
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    close.focus({preventScroll:true});
  }
  function labels(){
    const text=title(store.item);
    store.destination=(store.item.name || store.data.items.length>1)?text:'';
    if(store.destination){
      $('phoneListLabel').dataset.project=text;
      $('desktopMyList').querySelector('[data-i18n="myListNav"]').dataset.project=text;
    }
    store.updateListLabel();
    manage.replaceChildren(node('span','',projects+say(' · Private',' · Gizli')),node('strong','',text));
    plan.replaceChildren(node('strong','',store.data.items.length===1 && !store.item.name?projects:text));
    for(const el of [manage,plan])el.setAttribute('aria-label',projects+' · '+text);
  }
  const warning=say('Changes may not be saved. Check device storage and reload before switching projects.',
    'Değişiklikler kaydedilmemiş olabilir. Proje değiştirmeden önce cihaz alanını kontrol edin ve sayfayı yenileyin.');
  function warn(){
    for(const target of [bar,$('cbShareFeedback')]){
      if(!target.parentNode.querySelector('.project-warning')){
        const alert=node('p','project-warning',warning);
        alert.role='alert';
        target.after(alert);
      }
    }
    if(panel.open)note.textContent=warning;
  }
  labels();
  window.addEventListener('project-storage-error',warn);
  if(store.blocked)warn();

  const returnKey='lucraProjectReturn.v1';
  function switchProject(action,showUndo=false){
    try{
      action();
    }catch{warn();return}
    // Rebind every editor and its undo history together. No project data in URLs.
    try{sessionStorage.setItem(returnKey,showUndo?'undo':workspace.open?'plan':'list')}catch{}
    location.reload();
  }
  grid.addEventListener('catalogue-rendered',()=>{
    let target;
    try{target=sessionStorage.getItem(returnKey);sessionStorage.removeItem(returnKey)}catch{}
    if(!target)return;
    setTimeout(()=>{
      if(document.querySelector('dialog[open]'))return;
      $(target==='plan'?'cbCartButton':matchMedia('(max-width:959px)').matches?'previewList':'desktopMyList').click();
      if(target==='undo')showProjects();
    });
  },{once:true});

  function unique(base){
    let name=base.slice(0,64), i=2;
    while(store.data.items.some(item=>title(item)===name)){
      const suffix=' ('+(i++)+')';
      name=base.slice(0,64-suffix.length)+suffix;
    }
    return name;
  }
  function edit(heading,initial='',copy,rename=false){
    show(heading);
    const form=node('form'), field=node('label','',say('Private project name','Özel proje adı'));
    const input=node('input');
    input.required=true;
    input.maxLength=64;
    input.autocomplete='off';
    input.value=initial;
    field.append(input);
    const actions=node('div','project-actions');
    const submit=node('button','project-primary',say('Save','Kaydet'));
    actions.append(button(cancel,showProjects),submit);
    form.append(field,node('p','',say('Only on this device. The name stays out of shared links.',
      'Yalnızca bu cihazda. Proje adı paylaşılan bağlantılarda görünmez.')),actions);
    form.onsubmit=e=>{
      e.preventDefault();
      const value=input.value.trim();
      if(!value || store.data.items.some(item=>(!rename||item!==store.item) && title(item)===value)){
        note.textContent=say('Choose a different name.','Farklı bir ad seçin.');
        input.focus();
        return;
      }
      if(rename){
        try{store.rename(value);labels();showProjects()}catch{warn()}
      }else switchProject(()=>store.create(value,copy));
    };
    body.append(form);
    input.focus();input.select();
  }
  const projectFile='lucra-marble-project';
  const maxBytes=4*1024*1024;
  function download(){
    try{
      const file=new Blob([JSON.stringify({format:projectFile,version:1,name:title(store.item),payload:store.collect()})],
        {type:'application/json'});
      store.check(file.size<=maxBytes);
      const a=node('a');
      a.href=URL.createObjectURL(file);
      a.download=projectFile+'.json';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      note.textContent=say('Private backup includes the project name, saved searches, list and plan.',
        'Özel yedek proje adını, kayıtlı aramaları, listeyi ve planı içerir.');
    }catch{note.textContent=say('Could not export this project.','Proje dışa aktarılamadı.')}
  }
  // Accept only the current file schema. Never restore arbitrary storage keys,
  // the active ID, URLs, or a previous browser session from an imported file.
  function validate(payload){
    const {check}=store;
    check(payload && typeof payload==='object' && !Array.isArray(payload));
    const result={};
    const validId=id=>typeof id==='string' && /^(drive|bundle)-[-\w]{1,180}$/.test(id);
    const array=(key,convert)=>{
      if(payload[key]==null)return;
      const entries=JSON.parse(payload[key]);
      check(Array.isArray(entries));
      result[key]=JSON.stringify(entries.map(convert));
    };
    array('list',id=>{check(validId(id));return id});
    array('needs',([id,values])=>{
      const needs=LucraSizing.requirements(values);
      check(validId(id) && needs);
      return [id,needs];
    });
    array('amounts',([id,mode,value])=>{
      check(validId(id) && ['slabs','bundles','entire','undecided'].includes(mode) &&
        typeof value==='string' && /^\d{0,5}$/.test(value));
      return [id,mode,value];
    });
    array('status',({key,name,code,reserved})=>{
      check(validId(key) && typeof name==='string' && typeof code==='string');
      return {key,name,code,reserved:!!reserved};
    });
    if(payload.title!=null){
      check(typeof payload.title==='string');
      result.title=payload.title.slice(0,$('presentationCollectionName').maxLength);
    }
    if(payload.photos!=null){
      const photos=LucraSlabPreferences.restore(payload.photos);
      check(photos.size===JSON.parse(payload.photos).length && [...photos.keys()].every(validId));
      result.photos=JSON.stringify([...photos]);
    }
    if(payload.plan!=null){
      const source=JSON.parse(payload.plan), draft=LucraContainerCore.restoreDraft(payload.plan);
      check(Array.isArray(source?.lots) && Array.isArray(source.containers) &&
        source.containers.length===draft.containers.length && source.lots.length===draft.lots.length &&
        (source.enquiries?.length||0)===(draft.enquiries?.length||0));
      result.plan=JSON.stringify(draft);
    }
    array('searches',store.validateSearch);
    return result;
  }
  const upload=node('input');
  upload.type='file';upload.accept='application/json,.json';
  upload.hidden=true;
  panel.append(upload);
  const importLabel=say('Import as new project','Yeni proje olarak içe aktar');
  upload.onchange=async()=>{
    const file=upload.files[0];
    upload.value='';
    if(!file)return;
    try{
      store.check(file.size<=maxBytes);
      const data=JSON.parse(await file.text());
      store.check(data.format===projectFile && data.version===1);
      edit(importLabel,unique(store.label(data.name)),validate(data.payload));
    }catch{
      note.textContent=say('Invalid or unsupported backup. Your projects are unchanged.',
        'Geçersiz veya desteklenmeyen yedek. Projeleriniz değişmedi.');
    }
  };
  function confirmRemove(){
    show(say('Delete project?','Proje silinsin mi?'));
    body.append(node('strong','',title(store.item)),node('p','',
      say('This removes its list, plan and searches. Only the latest deletion can be undone.',
        'Listesi, planı ve aramaları kaldırılır. Yalnızca son silme geri alınabilir.')));
    const actions=node('div','project-actions');
    actions.append(button(cancel,showProjects),button(remove,()=>switchProject(()=>store.remove(),true),'project-danger'));
    body.append(actions);
  }
  function showProjects(){
    show(projects);
    const {items,removed}=store.data, item=store.item;
    const add=say('New project','Yeni proje'),rename=say('Rename','Yeniden adlandır'),dup=say('Duplicate','Kopyala');
    const active=node('section','project-current');
    active.append(node('small','',say('Current project · This device','Geçerli proje · Bu cihaz')),node('h3','',title(item)));
    const tools=node('div','project-actions');
    tools.append(button(rename,()=>edit(rename,title(item),null,true)),
      button(dup,()=>edit(dup,unique(title(item)),store.collect())),
      button(say('Export','Dışa aktar'),download));
    if(items.length>1)tools.append(button(remove,confirmRemove,'project-danger'));
    active.append(tools);
    if(removed){
      const undo=node('div','project-actions project-undo');
      undo.append(node('span','',say('Deleted · ','Silindi · ')+title(removed)),
        button(say('Undo','Geri al'),()=>switchProject(()=>store.undo())));
      body.append(undo);
    }
    body.append(active,button(add,()=>edit(add),'project-primary'));
    if(items.length>1){
      body.append(node('small','',say('Switch project','Proje değiştir')));
      for(const other of items)if(item!==other){
        body.append(button(title(other),()=>switchProject(()=>store.switchTo(other.id)),'project-row'));
      }
    }
    const backup=node('div','project-actions');
    backup.append(button(say('Import backup','Yedek yükle'),()=>upload.click()));
    if(store.backup){
      const recover=say('Recover original draft','İlk taslağı kurtar');
      backup.append(button(recover,()=>{
        try{edit(recover,unique(say('Recovered project','Kurtarılan proje')),validate(store.recover()))}
        catch{note.textContent=say('Unable to read this backup.','Yedek okunamadı.')}
      }));
    }
    body.append(backup,node('p','',say('Export a backup before clearing browser data. Importing creates a separate copy.',
      'Tarayıcı verilerini temizlemeden önce yedek alın. İçe aktarma ayrı bir kopya oluşturur.')));
    if(store.blocked){
      warn();
      for(const el of body.querySelectorAll('button'))el.disabled=true;
    }
  }
  // Persist only explicit list quantities. Contact details, confirmations,
  // preferred-photo consent and single-lot enquiries stay out of the backup.
  function readAmounts(){
    try{
      const rows=JSON.parse(localStorage.getItem(store.keys.amounts)||'[]');
      return new Map(rows.map(([id,mode,value])=>[id,[mode,value]]));
    }catch{return new Map()}
  }
  store.readAmounts=readAmounts;
  function saveAmounts(amounts){
    try{store.setItem(store.keys.amounts,JSON.stringify([...amounts].map(([id,values])=>[id,...values])))}
    catch{warn()}
  }
  store.resetAmount=id=>{
    const amounts=readAmounts();
    if(amounts.delete(id))saveAmounts(amounts);
  };
  const listQuote=()=>quoteContext.fromList && !quoteContext.plan;
  const listChange=node('div','project-warning');
  listChange.setAttribute('role','alert');
  listChange.hidden=true;
  const reviewLots=button(say('Review updated lots','Güncel lotları incele'),()=>{
    store.syncList();
    const records=selectedPresentationProducts().filter(product=>!product.sold);
    if(!records.length){shortlistQuoteDialog.close();return}
    // Preserve contact fields, local requirements and photo opt-outs for
    // retained lots. New lots still require an explicit quantity selection.
    const requirements=new Map(),excluded=new Set();
    for(const {product,needs,row} of quoteItemsFromForm()){
      const key=productKey(product);
      requirements.set(key,needs);
      if(row.querySelector('[data-include-picks]:not(:checked)'))excluded.add(key);
    }
    setQuoteLots(records,{...quoteContext,requirements});
    renderShortlistQuoteItems();
    for(const {product,row} of quoteItemsFromForm()){
      const picks=row.querySelector('[data-include-picks]');
      if(picks && excluded.has(productKey(product)))picks.checked=false;
    }
    shortlistQuoteError.textContent='';
    $('shortlistQuoteTitle').focus();
  },'secondary');
  listChange.append(node('p','',say('My List changed in another tab. Review the lots before continuing.',
    'Listem başka bir sekmede değişti. Devam etmeden önce lotları kontrol edin.')),reviewLots);
  shortlistQuoteItems.before(listChange);
  function listChanged(){
    if(!shortlistQuoteDialog.open || !listQuote())return false;
    store.syncList();
    const current=selectedPresentationProducts().filter(product=>!product.sold).map(productKey);
    const changed=current.length!==quoteLots.length || quoteLots.some(({product})=>!current.includes(productKey(product)));
    listChange.hidden=!changed;
    return changed;
  }
  let displayed=new Map();
  // Keep untouched inputs (including partially typed numbers) intact. Read
  // the latest values even if the other tab's storage event is still queued.
  function applyAmounts(amounts,editing){
    let changed=false;
    for(const select of shortlistQuoteItems.querySelectorAll('[data-quote-mode]')){
      const id=select.dataset.quoteMode, saved=amounts.get(id);
      if(id===editing || JSON.stringify(displayed.get(id))===JSON.stringify(saved))continue;
      const input=select.closest('.quote-item').querySelector('[data-quote-quantity]');
      select.value=saved?.[0]||'';
      input.value=select.value?saved[1]:'';
      changed=true;
    }
    displayed=amounts;
    if(changed)updateQuoteStockWarnings();
    return changed;
  }
  store.restoreAmounts=()=>{
    listChange.hidden=true;
    if(!listQuote())return;
    displayed=new Map();
    applyAmounts(readAmounts());
  };
  function syncAmounts(){
    if(!shortlistQuoteDialog.open || !listQuote() || !applyAmounts(readAmounts()))return false;
    shortlistQuoteError.textContent=say('Quantities changed in another tab. Review the updated draft.',
      'Miktarlar başka bir sekmede değişti. Güncel taslağı kontrol edin.');
    return true;
  }
  store.quoteChanged=()=>{
    if(!listChanged())return syncAmounts();
    reviewLots.focus();
    reviewLots.scrollIntoView({block:'center'});
    return true;
  };
  window.addEventListener('storage',event=>{
    if(event.key===store.keys.list || event.key===null)listChanged();
    if(event.key===store.keys.amounts || event.key===null)syncAmounts();
  });
  window.addEventListener('pageshow',event=>{if(event.persisted){listChanged();syncAmounts()}});
  shortlistQuoteItems.addEventListener('input',event=>{
    if(!listQuote() || !event.target.matches('[data-quote-mode],[data-quote-quantity]'))return;
    const row=event.target.closest('.quote-item');
    const select=row.querySelector('[data-quote-mode]');
    const id=select.dataset.quoteMode, quantity=Number(row.querySelector('[data-quote-quantity]').value);
    const amounts=readAmounts();
    if(select.value)amounts.set(id,[select.value,Number.isInteger(quantity)&&quantity>0&&quantity<=99999?String(quantity):'']);
    else amounts.delete(id);
    saveAmounts(amounts);
    applyAmounts(amounts,id);
  });
  store.ui={say,node,button,bar,show,body,panel,note,sheet,title,warn};
})();
