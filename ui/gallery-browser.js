(() => {
  const $=id=>document.getElementById(id);
  const {reference,resolve,restore}=window.LucraSlabPreferences;
  const indexDialog=$('photoIndex'), grid=$('photoGrid'), filters=$('photoFilters');
  const browse=$('browsePhotos'), prefer=$('preferPhoto'), feedback=$('photoFeedback');
  const say=(en,tr)=>language==='tr'?tr:en;
  const titles=()=>({slab:t('gallerySlabs'),extra:say('Extra views','Ek görseller'),saved:say('Preferred','Tercihler')});
  const heart='<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21 3.7 12.4C-2 5.9 6.8-.7 12 6.1 17.2-.7 26 5.9 20.3 12.4Z"/></svg>';
  const key=window.LucraProjects?.keys.photos||'lucraPhotoPreferences.v1:'+location.pathname.replace(/index\.html$/,'');
  const local=()=>!sharedCollectionActive && !salesUnlocked && !document.body.classList.contains('sales-mode');
  // Use the normal list action before the mobile adapter adds its own notification.
  const saveLot=togglePresentationSelection;
  let saved=new Map(), group, observer;
  const session=Date.now();
  const indexState=()=>history.state?.__lucraPhotoIndex?.session===session?history.state.__lucraPhotoIndex:null;
  try{saved=restore(localStorage.getItem(key))}catch{}
  function persist(next=saved){
    try{(window.LucraProjects||localStorage).setItem(key,JSON.stringify([...next]));return true}catch{return false}
  }
  // Explicit list removals clear preferences. Keep them only for the existing Undo.
  function removeLots(ids){
    const removed=ids.filter(id=>saved.has(id)).map(id=>[id,saved.get(id)]);
    if(!removed.length)return;
    for(const [id] of removed)saved.delete(id);
    persist();
    return ()=>{
      for(const [id,entry] of removed){
        if(presentationSelection.has(id) && !saved.has(id))saved.set(id,entry);
      }
      persist();
    };
  }
  function choices(lot){
    const id=productKey(lot);
    const refs=local() && presentationSelection.has(id) && saved.get(id)?.refs;
    return refs ? resolve(lot,refs) : {valid:[],stale:[]};
  }
  const label=ref=>ref.slab?say('Slab ','Plaka ')+ref.slab:say('Photo · ','Fotoğraf · ')+ref.label;
  const canPick=lot=>local() && !lot.sold && Boolean(lot.stableFolderId||lot.folderId);
  function describe(valid){
    const numbers=valid.filter(r=>r.slab).map(r=>r.slab);
    return [
      numbers.length && say(numbers.length===1?'Preferred slab ':'Preferred slabs ','Tercih edilen plaka ')+numbers.join(', '),
      ...valid.filter(r=>!r.slab).map(r=>say('Preferred photo · ','Tercih edilen fotoğraf · ')+r.label)
    ].filter(Boolean).join(' · ');
  }
  function message(lot){
    const {valid}=choices(lot);
    if(!valid.length)return '';
    const photos=valid.filter(r=>!r.slab).map(r=>photoUrl(lot,true,lot.images[r.index],null));
    return [describe(valid),say('Please confirm availability. No reservation.','Lütfen stok durumunu teyit edin. Rezervasyon değildir.'),...photos].join('\n');
  }
  function quoteOption(host,lot){
    const {valid,stale}=choices(lot);
    if(valid.length){
      const option=document.createElement('label');
      option.className='quote-picks';
      option.innerHTML='<input type="checkbox" data-include-picks checked><span></span>';
      option.lastChild.textContent=say('Include in quote · ','Teklife ekle · ')+describe(valid);
      if(photoNotice(lot)){
        const note=document.createElement('small');
        note.textContent=say('Sales will need to confirm the pictured slabs.','Görsellerdeki plakalar için satış ekibinin teyidi gerekir.');
        option.lastChild.append(document.createElement('br'),note);
      }
      host.append(option);
    }
    if(stale.length){
      const note=document.createElement('small');
      note.className='pick-alert';
      note.textContent=say('Unavailable preferences excluded. Review in My List.','Mevcut olmayan tercihler hariç tutuldu. Listemden kontrol edin.');
      host.append(note);
    }
  }
  function listAction(host,lot){
    const {valid,stale}=choices(lot);
    if(!valid.length && !stale.length)return;
    const button=document.createElement('button');
    button.type='button';button.className='list-picks';
    button.textContent=stale.length?say('Review unavailable picks','Eksik tercihleri kontrol et'):
      say('Preferred','Tercihler')+' ('+valid.length+')';
    button.classList.toggle('pick-alert',!!stale.length);
    button.addEventListener('click',()=>{
      button.focus({preventScroll:true});
      openProduct(productKey(lot));
      if(dialog.open)openIndex('saved');
    });
    host.append(button);
  }
  function photoNotice(lot){
    if (!lot.images.length) return '';
    if (lot.sold) return say('Sold. Photos for reference only.','Satıldı. Fotoğraflar yalnızca referans içindir.');
    const listed=lot.pcs==null?'':say(lot.pcs+' '+(lot.pcs===1?'slab':'slabs')+' listed. ',lot.pcs+' plaka listeleniyor. ');
    if (lot.reserved) return say('Reserved · ','Rezerve · ')+listed+
      say('Confirm specific slabs with Sales.','Plaka seçiminizi satış ekibiyle teyit edin.');
    if (lot.inProduction || lot.upcoming || lot.pcs == null)
      return say('Ask Sales which slabs are available.','Mevcut plakaları satış ekibine sorun.');
    if (lot.slabImageCount > lot.pcs)
      return listed+say('Ask Sales which photos match current stock.',
        'Güncel stoktaki plakaların fotoğraflarını satış ekibine sorun.');
    return '';
  }
  // Removing an existing choice never depends on loading its image again.
  let displayedPhoto=null;
  function photoReady(photo){
    displayedPhoto=photo;
    const image=currentProduct.images[imageIndex];
    prefer.disabled=!reference(image)||(prefer.getAttribute('aria-pressed')!=='true'&&displayedPhoto!==image);
  }
  function update(section){
    const lot=currentProduct, image=section==='video'?null:lot.images[imageIndex];
    const ref=reference(image), {valid,stale}=choices(lot);
    const enabled=canPick(lot);
    $('photoActions').hidden=!lot.images.length && !stale.length;
    browse.querySelector('span').textContent=say('All photos','Fotoğraflar');
    $('jumpCaption').textContent=say('Jump','Git')+' ⌄';
    prefer.hidden=!image || !enabled;
    const chosen=ref && valid.some(r=>r.id===ref.id);
    prefer.disabled=!ref||(!chosen&&displayedPhoto!==image);
    const noun=ref?.slab?say('slab ','plaka ')+ref.slab:say('photo','fotoğraf');
    const action=chosen?say('Preferred','Seçildi'):say('Prefer '+noun,ref?.slab?'Plaka '+ref.slab+' seç':'Fotoğrafı seç');
    prefer.innerHTML=heart+'<span>'+escapeHtml(action)+'</span>';
    prefer.setAttribute('aria-pressed',String(!!chosen));
    prefer.setAttribute('aria-label',chosen?say('Remove preference for '+noun,'Tercihi kaldır · '+noun):action);
    const availability=$('photoAvailability');
    availability.textContent=image?photoNotice(lot):'';
    availability.hidden=!availability.textContent;
    const status=$('pickStatus');
    status.textContent=stale.length?say('Some preferences need review. Open All photos.','Bazı tercihleri kontrol edin. Fotoğrafları açın.'):
      !ref && image && enabled?say('Photo ID unavailable.','Fotoğraf kimliği bulunamadı.'):
      valid.length?say('My List · '+valid.length+' preferred · No reservation','Listem · '+valid.length+' tercih · Rezervasyon değildir'):'';
    status.hidden=!status.textContent;
  }
  function change(ref,remove=false){
    const lot=currentProduct,id=productKey(lot);
    if(!ref || !local() || (!remove && !canPick(lot)))return;
    const {valid}=choices(lot);
    const add=!remove && !valid.some(r=>r.id===ref.id);
    // Only offer a preference in the next quote after its project accepted it.
    const pending=new Map(saved);
    const refs=(saved.get(id)?.refs||[]).filter(r=>r.id!==ref.id);
    if(add)refs.push(ref);
    if(refs.length)pending.set(id,{name:lot.name+' '+lot.code,refs});
    else pending.delete(id);
    const target=indexDialog.open?feedback:$('pickStatus');
    if((add && !presentationSelection.has(id) && saveLot(id,true)===false) || !persist(pending)){
      target.textContent=say('Not saved. Reload and check your project.','Kaydedilemedi. Sayfayı yenileyip projenizi kontrol edin.');
      target.hidden=false;return;
    }
    saved=pending;
    renderPresentationCollection();
    update(showingGalleryVideos?'video':lot.images[imageIndex]?.type);
    const notice=add?say('Saved to My List · No reservation','Listeme kaydedildi · Rezervasyon değildir'):
      say('Preference removed. The lot stays in My List.','Tercih kaldırıldı. Lot listede kaldı.');
    target.textContent=notice;target.hidden=false;
    if(!indexDialog.open)return;
    if(group==='saved'){
      draw();
      (grid.querySelector('button')||filters.querySelector('[aria-pressed=true]')).focus();
    }else{
      const next=choices(lot);
      for(const b of grid.querySelectorAll('[data-pick]'))paintHeart(b,next.valid);
      updateFilters(next);
    }
  }
  function updateFilters({valid,stale}){
    for(const b of filters.children){
      const type=b.dataset.group;
      const n=type==='saved'?valid.length+stale.length:galleryIndexes[type].length;
      b.textContent=titles()[type]+' ('+n+')';
      b.setAttribute('aria-pressed',String(group===type));
    }
  }
  function paintHeart(button,valid){
    const ref=reference(currentProduct.images[Number(button.dataset.pick)]);
    const on=valid.some(r=>r.id===ref.id);
    const thumb=button.parentNode.querySelector('img');
    button.disabled=!on&&!thumb?.naturalWidth;
    button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',(on?say('Remove preference · ','Tercihi kaldır · '):say('Prefer · ','Tercih et · '))+label(ref));
  }
  function loadThumb(img){
    img.src=img.dataset.src;
    img.removeAttribute('data-src');
  }
  function draw(){
    observer?.disconnect();
    grid.replaceChildren();
    grid.scrollTop=0;
    const selected=choices(currentProduct);
    updateFilters(selected);
    const indexes=group==='saved'?selected.valid.map(r=>r.index):galleryIndexes[group];
    const fragment=document.createDocumentFragment();
    for(const i of indexes){
      const image=currentProduct.images[i],ref=reference(image);
      const tile=document.createElement('div');
      tile.className='photo-tile';
      const view=document.createElement('button');
      view.type='button';view.dataset.view=i;
      view.setAttribute('aria-current',String(!showingGalleryVideos && i===imageIndex));
      const name=galleryImageLabel(image);
      const position=galleryIndexes[image.type].indexOf(i)+1;
      const number=say('Photo ','Fotoğraf ')+position;
      const caption=name||number;
      view.setAttribute('aria-label',say('Open ','Aç · ')+[name,number].filter(Boolean).join(' · '));
      view.innerHTML='<span class="photo-thumb"></span><span class="photo-caption"></span>';
      view.lastChild.textContent=caption;
      const thumb=document.createElement('img');
      thumb.alt='';thumb.loading='lazy';thumb.decoding='async';
      thumb.onerror=()=>{thumb.parentNode?.replaceChildren(say('Open photo','Fotoğrafı aç'))};
      if(image.thumbSrc){
        thumb.dataset.src=image.thumbSrc;
        view.firstChild.append(thumb);
      }else view.firstChild.textContent=number;
      tile.append(view);
      if(ref && canPick(currentProduct)){
        const pick=document.createElement('button');
        pick.type='button';pick.dataset.pick=i;pick.innerHTML=heart;
        tile.append(pick);
        paintHeart(pick,selected.valid);
        thumb.onload=()=>{pick.disabled=false};
      }
      fragment.append(tile);
    }
    if(group==='saved'){
      for(const ref of selected.stale){
        const invalid=document.createElement('div');
        invalid.className='photo-stale';
        invalid.textContent=label(ref)+say(' · Unavailable. Excluded from quotes.',' · Mevcut değil. Teklife eklenmedi.');
        const remove=document.createElement('button');
        remove.type='button';remove.textContent=say('Remove','Kaldır');
        remove.onclick=()=>change(ref,true);
        invalid.append(remove);fragment.append(invalid);
      }
      if(!fragment.childElementCount){
        const empty=document.createElement('p');
        empty.textContent=say('Use the heart to save a slab or photo.','Plaka veya fotoğraf kaydetmek için kalbe dokunun.');
        fragment.append(empty);
      }
    }
    grid.append(fragment);
    if('IntersectionObserver' in window){
      observer=new IntersectionObserver(entries=>{
        for(const entry of entries)if(entry.isIntersecting && entry.target.dataset.src){
          observer.unobserve(entry.target);loadThumb(entry.target);
        }
      },{root:grid,rootMargin:'100px'});
    }
    for(const img of grid.querySelectorAll('img'))observer?observer.observe(img):loadThumb(img);
    grid.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
  }
  function openIndex(type){
    group=type;
    const lot=currentProduct;
    $('photoIndexTitle').textContent=lot.name+' · '+lot.code;
    const instruction=canPick(lot)?
      say('The heart saves a preference without reserving a slab.',
          'Kalp simgesi tercihinizi kaydeder. Rezervasyon yapmaz.'):
      say('Select a photo to open it.','Görüntülemek için bir fotoğraf seçin.');
    $('photoIndexHelp').textContent=[photoNotice(lot),instruction].filter(Boolean).join(' ');
    $('closePhotoIndex').setAttribute('aria-label',say('Close photo index','Fotoğraf dizinini kapat'));
    filters.setAttribute('aria-label',say('Photo groups','Fotoğraf grupları'));
    filters.replaceChildren();feedback.textContent='';
    for(const name of ['slab','extra','saved']){
      if(name==='saved'?!local():!galleryIndexes[name].length)continue;
      const b=document.createElement('button');b.type='button';b.dataset.group=name;
      b.onclick=()=>{group=name;feedback.textContent='';draw()};
      filters.append(b);
    }
    if(!indexState()){
      history.pushState({...history.state,__lucraPhotoIndex:{session,type}},'',location.href);
    }
    indexDialog.showModal();
    draw();
    (grid.querySelector('[aria-current=true]')||filters.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
  }
  prefer.onclick=()=>change(reference(currentProduct.images[imageIndex]));
  browse.onclick=()=>openIndex(showingGalleryVideos?(galleryIndexes.slab.length?'slab':'extra'):currentProduct.images[imageIndex]?.type||'saved');
  $('closePhotoIndex').onclick=()=>indexDialog.close();
  grid.onclick=event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if('pick' in button.dataset)change(reference(currentProduct.images[Number(button.dataset.pick)]));
    if('view' in button.dataset){
      imageIndex=Number(button.dataset.view);showingGalleryVideos=false;
      updateGallery();indexDialog.close();
    }
  };
  grid.onkeydown=event=>{
    const b=event.target.closest('.photo-tile button');
    if(!b)return;
    const list=[...grid.querySelectorAll('pick' in b.dataset?'[data-pick]':'[data-view]')];
    const n=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const i=list.indexOf(b);
    const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-n,ArrowDown:i+n,Home:0,End:list.length-1}[event.key];
    if(next===undefined)return;
    event.preventDefault();list[next]?.focus();
  };
  window.addEventListener('popstate',()=>{
    const type=indexState()?.type;
    if(indexDialog.open && !type)indexDialog.close();
    else if(!indexDialog.open && type && dialog.open)openIndex(type);
  });
  indexDialog.onclose=()=>{
    if(indexDialog.open)return;
    if(dialog.open && indexState())history.back();
    observer?.disconnect();grid.replaceChildren();
    if(dialog.open)(browse.closest('[hidden]')?$('dialogClose'):browse).focus({preventScroll:true});
  };
  dialog.addEventListener('close',()=>indexDialog.close());
  window.LucraGallery={update,photoReady,listAction,quoteOption,message,removeLots,choices};
})();
