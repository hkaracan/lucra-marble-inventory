// Prefer the catalogue cover only when it really is a slab photo from this lot.
(() => {
  const say=LucraReview.say;
  function photos(lot){
    const slabs=lot.images.filter(p=>p.type==='slab' && p.fileId && p.src);
    const first=productThumbnailImage({...lot,images:slabs});
    return first?[first,...slabs.filter(p=>p.fileId!==first.fileId).slice(0,1)]:[];
  }
  function expand(lot,photo,thumb){
    const panel=document.createElement('dialog');
    panel.className='slab-inspect';
    const title=document.createElement('h2');
    title.id='slabInspectTitle';
    title.textContent=[lot.name,lot.code,galleryImageLabel(photo)].filter(Boolean).join(' · ');
    panel.setAttribute('aria-labelledby',title.id);
    const close=document.createElement('button');
    close.type='button';close.textContent=say('Close','Kapat');close.onclick=()=>panel.close();
    const img=document.createElement('img');
    img.alt=title.textContent;
    img.referrerPolicy='no-referrer';
    img.onerror=()=>{img.onerror=null;img.src=thumb};
    img.src=photo.src;
    panel.append(title,close,img);
    document.body.append(panel);
    panel.onclose=()=>panel.remove();
    panel.showModal();
  }
  function preview(lot){
    const choices=photos(lot);
    const holder=document.createElement('div');
    holder.className='slab-preview';
    const unavailable=()=>{holder.textContent=say('No slab photo','Plaka fotoğrafı yok')};
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label',say('Enlarge slab photo','Plaka fotoğrafını büyüt')+' · '+lot.name+' '+lot.code);
    const img=document.createElement('img');
    img.referrerPolicy='no-referrer';img.alt='';
    button.append(img);holder.append(button);
    function load(){
      const photo=choices.shift();
      if(!photo){unavailable();return}
      button.disabled=true;
      img.onload=()=>{button.disabled=false};
      img.onerror=load;
      button.onclick=()=>expand(lot,photo,img.src);
      img.src=photo.thumbSrc||photo.src;
    }
    load();
    return holder;
  }
  window.LucraSlabPreview={preview,photos};
})();
