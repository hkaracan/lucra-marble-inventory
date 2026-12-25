(() => {
  const { floorModel, say, plural } = window.LucraContainerDisplay;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tray = document.createElement('aside');
  tray.className = 'lucra-flight';
  tray.hidden = true;
  tray.setAttribute('popover','manual');

  tray.innerHTML = `<button type="button" class="flight-open" aria-haspopup="dialog" aria-controls="cbWorkspace">
    <span class="flight-model"></span>
    <span class="flight-info"><span class="flight-project"></span><strong></strong><span class="what"></span><span class="weight"></span></span>
    </button><button type="button" class="flight-undo">Undo</button><span class="flight-meter"><i></i></span>`;
  const text=document.createElement('span');
  text.className='cb-sr-only';text.role='status';text.setAttribute('aria-live','polite');
  document.body.append(tray,text);
  const get=s=>tray.querySelector(s);
  const control=get('.flight-open'),undo=get('.flight-undo'),art=get('.flight-model');
  let onOpen,onUndo,timer,exitTimer,source,expires,scrollStart=0,watch,anchorIndex;
  const times=new Map();
  function hide(now=false){
    clearTimeout(timer);clearTimeout(exitTimer);
    const finish=()=>{
      if(tray.hidePopover&&tray.matches(':popover-open'))tray.hidePopover();
      tray.hidden=true;tray.classList.remove('closing');times.clear();
      source=null;art.replaceChildren();onUndo=onOpen=null;
      watch?.removeEventListener('scroll',onScroll);watch=null;
    };
    if(now||motion.matches||tray.hidden)finish();
    else{tray.classList.add('closing');exitTimer=setTimeout(finish,248)}
  }
  const at=()=>watch===window?scrollY:watch?.scrollTop||0;
  function onScroll(){
    if(tray.hidden||tray.classList.contains('closing')||tray.contains(document.activeElement))return;
    if(Math.abs(at()-scrollStart)>40&&performance.now()>expires-4250)hide();
  }
  function later(ms=4650){clearTimeout(timer);timer=setTimeout(()=>{if(!tray.contains(document.activeElement))hide()},ms)}
  function place(){
    if(tray.hidden)return;
    const dialog=tray.closest('dialog');
    const footer=dialog?.querySelector('.preview-product-save')||(!dialog&&document.querySelector('.preview-nav'));
    const vw=document.documentElement.clientWidth,h=innerHeight;
    const top=(dialog?.querySelector('.preview-product-toolbar')||document.querySelector('.site-header'))?.getBoundingClientRect().bottom||0;
    const base=footer?.getClientRects().length?Math.max(0,h-footer.getBoundingClientRect().top)+10:(vw<=1024?16:24);
    tray.style.bottom=base+'px';tray.style.top='auto';
    const z=tray.getBoundingClientRect(),y=h-base-z.height;
    const obstacles=[...(dialog||document).querySelectorAll('[data-photo-lot]')]
      .map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.left<vw&&b.right>vw-z.width-(vw<721?14:24)&&b.bottom>y-8&&b.top<h-base+8);
    const a=obstacles.sort((a,b)=>a.top-b.top)[0];
    // Do not cover the quantity button, even when it is in the very last column.
    if(a && a.right>vw-z.width-28 && a.top<h-base+8 && a.bottom>h-base-z.height-10){
      const offset=h-a.top+12;
      if(offset+z.height<h-top-4)tray.style.bottom=offset+'px';
      else if(a.bottom+z.height+12<h){tray.style.top=(a.bottom+8)+'px';tray.style.bottom='auto'}
    }
  }
  function show({p,products,entry,index,code,reserved,previousWeight=0,message='',from,open,restore}){
    const modal=from?.closest('dialog[open]')||document.body;
    const fresh=tray.hidden||tray.parentElement!==modal||tray.classList.contains('closing');
    if(fresh)hide(true);
    clearTimeout(exitTimer);clearTimeout(timer);
    watch?.removeEventListener('scroll',onScroll);
    source=from;onOpen=open;onUndo=restore;
    const now=performance.now(), nextScene=index!==anchorIndex;
    anchorIndex=index;expires=now+4650;
    if(nextScene)times.clear();
    if(fresh){
      if(tray.parentElement!==modal)modal.append(tray);
      tray.hidden=false;
      if(tray.showPopover&&!tray.matches(':popover-open'))tray.showPopover();
    }
    watch=modal===document.body?window:modal;scrollStart=at();
    watch.addEventListener('scroll',onScroll,{passive:true});
    const duration=motion.matches?0:1600;
    for(const [k,v] of times)if(now-v>duration)times.delete(k);
    // Separate the starts of repeated taps while updating quantities immediately.
    const wait = Math.min(540, Math.max(fresh ? 255 : 35, ...Array.from(times.values(), t => t - now + 185)));
    if (entry) times.set(entry, now + wait);
    tray.classList.toggle('issue',Boolean(message));
    tray.setAttribute('aria-label',say('Container update','Konteyner güncellemesi'));
    undo.textContent=say('Undo','Geri al');
    const head=say('Container ','Konteyner ')+(index+1);
    const percent=Math.round(p.kg/p.limit*100);
    tray.classList.toggle('reserved',!!reserved);
    const body=message||(reserved ? (entry ? say('Reserved · +1 bundle','Rezerve · +1 bandıl') : say('Reserved · Included','Rezerve · Eklendi')) : code+say(' · +1 bundle',' · +1 bandıl'));
    const count=plural(p.units.length,'bundle');
    const project=window.LucraProjects?.destination||'';
    get('.flight-project').textContent=project;
    get('strong').textContent=head; get('.what').textContent=body;
    get('.weight').textContent=say(percent+'% of payload','Yük kapasitesi %'+percent);
    undo.hidden=!restore;
    const description=[head,project,reserved ? code+say('. Reserved, availability unconfirmed','. Rezerve, stok teyit edilmedi') : '',body,count,say(percent+'% of estimated weight capacity','Tahmini yük kapasitesi %'+percent)].filter(Boolean).join('. ');
    control.setAttribute('aria-label',say('View ','Görüntüle · ')+description);
    text.textContent=description;
    art.innerHTML=floorModel(p.spec, p.layout, products, {entering: entry ? [entry] : [], compact: true, delay: wait});
    // Continue any other arrivals while a quick succession of taps updates the layout.
    for(const el of art.querySelectorAll('[data-cargo]')){
      const start=times.get(el.dataset.cargo);
      if(start==null||el.dataset.cargo===entry)continue;
      el.classList.add('cb-bundle-in');
      el.style.setProperty('--entry-delay',Math.round(start-now)+'ms');
    }
    const bar=get('.flight-meter i');
    if(fresh||nextScene){
      bar.style.transition='none';bar.style.transform='scaleX('+Math.min(1,previousWeight/p.limit)+')';
      void bar.getBoundingClientRect();bar.style.transition='';
    }
    bar.style.transform='scaleX('+Math.min(1,p.kg/p.limit)+')';
    place();later();
    for(const el of [source?.querySelector('.pin'),document.querySelector('.catalogue-container-total')]){
      if(el){el.classList.remove('ticked');void el.offsetWidth;el.classList.add('ticked')}
    }
  }
  control.addEventListener('click',()=>{let f=onOpen;hide(true);f?.()});
  undo.addEventListener('click',()=>{let f=onUndo,s=source;hide(true);f?.();s?.focus({preventScroll:true});text.textContent=say('Last addition undone.','Son ekleme geri alındı.')});
  tray.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')clearTimeout(timer)});
  tray.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')later(2600)});
  tray.addEventListener('focusin',()=>clearTimeout(timer));tray.addEventListener('focusout',()=>later(2800));
  window.addEventListener('resize',place,{passive:true});
  document.addEventListener('close',e=>{if(e.target.contains(tray))hide(true)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tray.hidden&&!document.querySelector('dialog[open]'))hide(true)});
  document.addEventListener('click',e=>{
    if(!tray.hidden&&!tray.contains(e.target)&&!e.target.closest('[data-photo-lot]'))hide(true);
  },true);

  const cart = () => window.LucraContainerCart;
  let selected = 0, arrival = '';
  function open() {
    hide(true);
    cart().openBuilder([], {container:selected, arrival});
    arrival = '';
  }
  function displayChange(control, message, restore, previousWeight = 0) {
    const { products, shipment } = cart().snapshot();
    const lot = products.get(control.dataset.photoLot);
    const code = lot.code && lot.code !== '—' ? lot.code : lot.name;
    selected = Math.min(selected, shipment.plans.length - 1);
    show({ p: shipment.plans[selected], products, entry: arrival, index: selected, code, reserved: lot.reserved, message, from: control, open, restore, previousWeight });
  }

  function changed({ id, before, after, previous, restore, control }) {
    const { shipment } = cart().snapshot();
    const dest = shipment.plans.findIndex(p => p.units.some(u => u.lotId === id && u.number === after));
    if (dest >= 0) selected = dest;
    arrival = after > before && dest >= 0 ? id + ':' + after : '';
    const waiting = dest < 0;

    displayChange(control, waiting ? say('Review fit in plan','Planda kontrol et') : '', restore, previous.plans[selected]?.kg);
  }
  window.LucraContainerSummary = {
    open, changed, issue(button, message) { arrival = ''; displayChange(button, message); }
  };
})();
