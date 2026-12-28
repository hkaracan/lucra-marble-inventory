// Browser printing keeps cross-origin slab photos intact. QR codes are generated locally.
(() => {
  const say=LucraReview.say;
  const esc=escapeHtml;
  const options=document.createElement('dialog');
  options.className='sheet-options';
  options.setAttribute('aria-labelledby','sheetHeading');
  document.body.append(options);
  function galleryLink(lot,photo){
    const url=new URL(isGithubPages?publicBasePageUrl():new URL('beta/',publicSiteBase));
    url.search='';
    if(language==='tr')url.searchParams.set('lang','tr');
    if(photo)url.searchParams.set('photo',photo.fileId);
    url.hash='bundle-'+encodeURIComponent(productKey(lot));
    return url.href;
  }
  function loadQR(){
    if(window.qrcode)return Promise.resolve();
    return new Promise(resolve=>{
      const script=document.createElement('script');
      script.src='ui/vendor/qrcode.js';
      script.onload=script.onerror=resolve;
      document.head.append(script);
    });
  }
  function qr(url){
    if(!window.qrcode)return '';
    const code=window.qrcode(0,'M');
    code.addData(url);code.make();
    return code.createSvgTag(2,8);
  }
  function requested(lot,amounts){
    const [mode,value]=amounts?.get(productKey(lot))||[];
    if(lot.sold || !['entire','slabs','bundles'].includes(mode))return '';
    if(mode!=='entire' && !(Number.isSafeInteger(+value) && +value>0 && +value<=99999))return '';
    return quoteQuantityLabel({mode,quantity:+value,product:lot});
  }
  function sizes(lot,needs){
    const hasMinimum=needs?.[0]||needs?.[1];
    const {rows,complete}=LucraSizing.sizeMatch(lot,...(hasMinimum?needs:[1,1]));
    const entries=rows.length?rows.map(row=>[row.size,row.unknown?null:row.count,hasMinimum&&row.fits]):
      (lot.dimensions||[]).map(size=>[size,null]);
    const criteria=hasMinimum||needs?.[7]?'<p class="sheet-fit">'+esc(LucraNeeds.report(lot,needs))+'</p>':'';
    if(!entries.length)return criteria+'<p>'+esc(t('sizeDetailsNotListed'))+'</p>';
    const label=complete?t('sizeBreakdown'):say('Listed sizes · Confirm quantities','Listelenen ölçüler · Adetleri teyit edin');
    return criteria+'<h3>'+esc(label)+'</h3><div class="sheet-sizes">'+entries.map(([size,n,fits])=>
      '<div'+(fits?' class="sheet-match"':'')+'><span>'+(fits?'✓ ':'')+esc(LucraUnits.listed(size))+'</span>'+
      (n==null?'':'<b>'+esc(countLabel(n,'slab','slabs'))+'</b>')+'</div>').join('')+'</div>';
  }
  function figure(lot,image,preferred){
    const label=galleryImageLabel(image) || t('photo');
    return `<figure><a href="${esc(galleryLink(lot,image))}"><img src="${esc(image.src)}" referrerpolicy="no-referrer" alt="">
      <figcaption>${preferred?say('Preferred','Tercih')+' · ':''}${esc(label)}</figcaption></a></figure>`;
  }
  function page({lot,photos,preferred,amount,needs},title,index,total){
    const url=galleryLink(lot);
    const mm=verifiedThicknessMm(lot);
    const pcs=LucraSizing.knownNumber(lot.pcs),sqm=LucraSizing.knownNumber(lot.sqm);
    const number=(n,unit)=>n==null?say('To confirm','Teyit gerekli'):n+unit;
    const facts=[[t('totalSlabs'),number(pcs,'')],[t('totalArea'),number(sqm==null?null:displayArea(sqm),' '+LucraUnits.area)],
      [say('Thickness','Kalınlık'),mm==null?number(null,''):LucraUnits.gauge(mm)],[say('Surface','Yüzey'),productSurfaceLabel(lot)]];
    const name=[productBlockLabel(lot),statusLabel(lot)].filter(Boolean).join(' · ');
    const note=preferred?say('Preferences only. Please confirm slab availability with Lucra.',
      'Tercihler rezervasyon değildir. Plaka durumunu Lucra ile teyit edin.'):t('availabilityNote');
    return `<section class="sheet-page">
      <div class="sheet-top"><img src="public/lucra-logo.png" alt="Lucra Marble"><div>${esc(title)}<br>
        ${esc(collectionUpdatedLabel())} &nbsp; · &nbsp; ${index+1} / ${total}</div></div>
      <div class="sheet-heading"><h2>${esc(lot.name)}</h2><strong>${esc(name)}</strong></div>
      <div class="sheet-photos" data-count="${photos.length}">${photos.length?photos.map(im=>figure(lot,im,preferred)).join(''):
        esc(say('Contact Lucra for photos','Fotoğraflar için Lucra ile iletişime geçin'))}</div>
      <dl>${facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${amount?`<div class="sheet-request">${esc(amount)}</div>`:''}
      <div class="sheet-measures">${sizes(lot,needs)}</div>
      <div class="sheet-bottom"><div><b>Lucra Marble &nbsp; · &nbsp; Denizli, Türkiye</b>
        <a href="mailto:${lucraQuoteEmail}">${lucraQuoteEmail}</a><p>${esc(note)}</p></div>
        <a href="${esc(url)}">${esc(t('fullGallery'))}${qr(url)}</a></div>
    </section>`;
  }
  function planSummary(dialog,visual){
    const summary=dialog.querySelector('.cq-body').cloneNode(true);
    summary.classList.add('sheet-plan');
    summary.querySelectorAll('button,.cq-picks').forEach(el=>el.remove());
    const heading=document.createElement('h2');
    heading.textContent='Lucra Marble · '+say('Container plan','Konteyner planı');
    summary.prepend(heading);
    if(visual){
      const link=document.createElement('a');
      link.href=visual;
      link.textContent=say('Open the visual container plan','Konteyner planını aç');
      summary.querySelector('.cq-print-url')?.replaceWith(link);
    }
    return summary;
  }
  function prepareImage(image){
    return new Promise(resolve=>{
      const finish=()=>{
        clearTimeout(timer);
        image.onload=image.onerror=null;
        if(!image.naturalWidth){
          const fallback=document.createElement('span');
          fallback.textContent=image.alt || say('View photo online','Fotoğrafı çevrim içi görüntüle');
          image.replaceWith(fallback);
        }
        resolve();
      };
      const timer=setTimeout(finish,10000);
      image.onload=image.onerror=finish;
      if(image.complete)finish();
    });
  }
  async function print(rows,{title,plan,list},includePhotos,includeAmounts){
    const id=plan?'printPlanSheet':list?'printCollectionSheet':'printSheet';
    let sheet=document.getElementById(id);
    if(!sheet){
      sheet=document.createElement('div');
      sheet.id=id;sheet.className='customer-document';
      document.body.append(sheet);
    }
    const pages=rows.flatMap(({lot,picks,amount,needs})=>{
      const preferred=includePhotos && picks.length>0;
      const photos=preferred?picks:[productThumbnailImage(lot)].filter(Boolean);
      return Array.from({length:Math.max(1,Math.ceil(photos.length/4))},(_,i)=>({
        lot,needs,photos:photos.slice(i*4,i*4+4),preferred,amount:includeAmounts?amount:''
      }));
    });
    const progress=document.createElement('p');
    progress.id='sheetHeading';progress.setAttribute('role','status');
    progress.textContent=say('Preparing photos and PDF…','Fotoğraflar ve PDF hazırlanıyor…');
    const cancel=document.createElement('button');
    cancel.className='secondary';cancel.textContent=t('cancel');
    cancel.onclick=()=>options.close();
    options.replaceChildren(progress,cancel);
    if(!options.open)options.showModal();
    const active=()=>options.open && progress.isConnected && (!plan || plan.dialog.open && plan.current());
    const reset=()=>{if(progress.isConnected){sheet.replaceChildren();options.close()}};
    try{
      await Promise.race([loadQR(),new Promise(r=>setTimeout(r,4000))]);
      if(!active())return reset();
      sheet.innerHTML=pages.map((row,i)=>page(row,title,i,pages.length)).join('');
      if(plan)sheet.prepend(planSummary(plan.dialog,plan.visual));
      await Promise.all(Array.from(sheet.querySelectorAll('img'),prepareImage));
      if(!active())return reset();
      options.close();
      const previous=document.title;
      document.title='Lucra Marble · '+title;
      sheet.classList.add('print-ready');
      document.body.classList.add('printing-document');
      const cleanup=()=>{
        window.removeEventListener('afterprint',cleanup);
        document.title=previous;
        document.body.classList.remove('printing-document');
        sheet.classList.remove('print-ready');
        sheet.replaceChildren();
      };
      window.addEventListener('afterprint',cleanup);
      try{window.print()}catch(error){cleanup();throw error}
    }catch{
      reset();
      progress.textContent=say('Unable to print. Try again.','Yazdırılamadı. Tekrar deneyin.');
      options.showModal();
    }
  }
  function open(records,{list=false,plan=null}={}){
    if(options.open || !records.length && !plan)return;
    const title=plan?say('Container plan','Konteyner planı'):list?customerCollectionTitle||t('collectionSheet'):
      [records[0].name,productBlockLabel(records[0])].filter(Boolean).join(' · ');
    const amounts=list && !sharedCollectionActive && !salesUnlocked?window.LucraProjects?.readAmounts?.():null;
    let stale=0;
    const rows=records.map(lot=>{
      const refs=(!plan || plan.includePhotos) && window.LucraGallery?.choices(lot);
      if(refs)stale+=refs.stale.length;
      const picks=refs?refs.valid.map(ref=>lot.images[ref.index]):[];
      const quantity=requested(lot,amounts);
      const amount=plan?plan.quantities.get(lot):quantity?t('quoteRequested')+' · '+quantity:'';
      // A plan can use a lot for multiple purposes. Its own summary owns the requirements.
      const id=productKey(lot);
      const needs=plan||salesUnlocked?null:sharedCollectionActive?LucraNeeds.incoming.get(id):
        list?LucraNeeds.list(id):LucraNeeds.current(id);
      return {lot,picks,amount,needs};
    });
    const count=rows.reduce((n,row)=>n+row.picks.length,0);
    const amountsAvailable=rows.some(row=>row.amount);
    const config={title,plan,list};
    if(plan || !count && !stale && !amountsAvailable)return print(rows,config,!!plan?.includePhotos,!!plan);
    const withPhotos=say(count===1?'Print with 1 preferred photo':'Print with '+count+' preferred photos',
      count+' tercih edilen fotoğrafla yazdır');
    options.innerHTML=`<h2 id="sheetHeading">${say('Customer PDF','Müşteri PDF’i')}</h2>
      <p>${say('Choose what to include, then select Save as PDF in the print window.',
        'Eklenecek bilgileri seçin ve yazdırma ekranında PDF olarak kaydedin.')}</p>
      ${amountsAvailable?`<label><input type="checkbox" data-amounts> ${say('Requested quantities','Talep edilen miktarlar')}</label>`:''}
      ${stale?`<p>${say('Unavailable preferences excluded','Mevcut olmayan tercihler hariç tutuldu')} (${stale})</p>`:''}
      <div class="stock-options"><button class="primary">${count?withPhotos:say('Print / Save PDF','Yazdır / PDF kaydet')}</button>
      ${count?`<button class="secondary" data-overview>${say('Print without preferences','Tercihler olmadan yazdır')}</button>`:''}
      <button class="secondary" data-cancel>${t('cancel')}</button></div>`;
    const start=photos=>print(rows,config,photos,!!options.querySelector('[data-amounts]:checked'));
    options.querySelector('.primary').onclick=()=>start(count>0);
    if(count)options.querySelector('[data-overview]').onclick=()=>start(false);
    options.querySelector('[data-cancel]').onclick=()=>options.close();
    options.showModal();
  }
  window.LucraSheets={open};
})();
