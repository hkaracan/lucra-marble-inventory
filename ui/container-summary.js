(() => {
  const { floorModel } = window.LucraContainerDisplay;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tray = document.createElement('aside');
  tray.className = 'lucra-flight';
  tray.hidden = true;
  tray.setAttribute('popover','manual');
  tray.setAttribute('aria-label','Container update');
  tray.innerHTML = `<button type="button" class="flight-open" aria-haspopup="dialog" aria-controls="cbSummary">
    <span class="flight-model"></span>
    <span class="flight-info"><strong></strong><span class="what"></span><span class="weight"></span></span>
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
  function show({p,products,entry,index,code,previousWeight=0,message='',from,open,restore}){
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
    const head='Container '+(index+1);
    const percent=Math.round(p.kg/p.limit*100);
    const body=message||code+' · +1 bundle';
    const count=p.units.length+' '+(p.units.length===1?'bundle':'bundles');
    get('strong').textContent=head; get('.what').textContent=body;
    get('.weight').textContent=percent+'% of limit';
    undo.hidden=!restore;
    control.setAttribute('aria-label','View '+head+'. '+body+'. '+count+', '+percent+'% of estimated weight capacity');
    text.textContent=[head,body,count,percent+'% of estimated weight capacity'].join('. ');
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
  undo.addEventListener('click',()=>{let f=onUndo,s=source;hide(true);f?.();s?.focus({preventScroll:true});text.textContent='Last addition undone.'});
  tray.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')clearTimeout(timer)});
  tray.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')later(2600)});
  tray.addEventListener('focusin',()=>clearTimeout(timer));tray.addEventListener('focusout',()=>later(2800));
  window.addEventListener('resize',place,{passive:true});
  document.addEventListener('close',e=>{if(e.target.contains(tray))hide(true)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tray.hidden&&!document.querySelector('dialog[open]'))hide(true)});
  document.addEventListener('click',e=>{
    if(!tray.hidden&&!tray.contains(e.target)&&!e.target.closest('[data-photo-lot]'))hide(true);
  },true);
  const plan = document.createElement('dialog');
  plan.id = 'cbSummary';
  plan.setAttribute('aria-label', 'Container plan');
  plan.className = 'cb-summary';
  document.body.append(plan);

  const cart = () => window.LucraContainerCart;
  const { escape: html, plural } = window.LucraContainerDisplay;
  const kg = value => Math.round(value).toLocaleString('en-GB') + ' kg';
  const amount = (units, field) => units.reduce((sum, unit) => sum + unit[field], 0);
  const measures = units => `${plural(amount(units,'slabs'),'slab')} · ${amount(units,'sqm').toFixed(1)} m²`;
  const icon = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const arrow = icon('M10 6l6 6-6 6');
  let selected = 0, arrival = '', undoStep, noteTimer;

  function row(id, units, lot, editable) {
    const im = lot.images?.find(i => i.fileId === lot.thumbnailFileId) || lot.images?.[0];
    const thumb = im?.thumbSrc || im?.src;
    const step = (delta, label, path, disabled = false) =>
      `<button type="button" data-step="${delta}" aria-label="${label} · ${html(lot.name)}" ${disabled ? 'disabled' : ''}>${icon(path)}</button>`;
    return `<div class="line" data-load="${html(id)}">
      ${thumb ? `<img class="rock" alt="" referrerpolicy="no-referrer" src="${html(thumb)}">` : '<span class="rock"></span>'}
      <div class="lineText"><b>${html(lot.name)}</b><small>${html(lot.code)}${lot.reserved ? ' · Reserved' : ''}</small>
      <span>${measures(units)} · ${kg(amount(units,'kg'))}</span></div>
      ${editable && !lot.reserved ? `<div class="step">${step(-1, units.length === 1 ? 'Remove lot' : 'One fewer bundle','M6 12h12')}<b>${units.length}</b>${step(1,'One more bundle','M6 12h12M12 6v12', units.length >= lot.units.length)}</div>` : `<b>${plural(units.length,'bundle')}</b>`}
    </div>`;
  }

  function render() {
    const { products, shipment, state } = cart().snapshot();
    selected = Math.max(0, Math.min(selected, shipment.plans.length - 1));
    const p = shipment.plans[selected];
    const { units, layout, spec, config, limit } = p;
    const percent = Math.round(100 * p.kg / limit);
    const keys = [...new Set(units.map(u => u.lotId))];
    const tabs = shipment.plans.length > 1 ? `<div class="containers">${shipment.plans.map((c,i) =>
      `<button aria-pressed="${selected === i}" data-container="${i}">Container ${i+1}</button>`).join('')}</div>` : '';
    const review = shipment.unplaced.length || shipment.waiting.length;
    const reserved = state.lots.some(item => products.get(item.id)?.reserved);
    const kind = layout.zipper ? 'Estimated zipper layout' : units.length ? 'Estimated floor plan' : 'Empty container';
    const model = floorModel(spec, layout, products, { entering: arrival ? [arrival] : [], delay: 90, label: kind + '. Door on the right.' });
    const items = keys.map(id => row(id, units.filter(u => u.lotId === id), products.get(id), !tabs && !review)).join('');
    const empty = '<div class="introEmpty"><h2>Choose the first lot</h2><p>Tap the container icon on an available slab photo to add a bundle.</p><button class="primary" data-dismiss>Browse inventory</button></div>';
    plan.innerHTML = `<header><button class="plain" data-dismiss>${icon('M14 6l-6 6 6 6')} Inventory</button>
      <button class="plain" data-copy ${state.lots.length ? '' : 'disabled'}>${icon('M9 5l3-3 3 3M12 2v13M6 9H4v12h16V9h-2')} Copy plan</button></header>${tabs}
      <div class="workspace">
        <section class="summary">
          <div class="between"><h1>Container ${selected+1}</h1><span class="type">${html(config.type)} ft standard</span></div>
          <button type="button" class="load-art" data-layout aria-label="View layout and settings · ${kind}">${model}<small>${kind} · Door on the right</small></button>
          <div class="cap">
            <div class="between"><b>${kg(p.kg)}<em> / ${kg(limit)}</em></b><b>${percent}%</b></div>
            <div class="meter"><span style="width:${Math.min(100,percent)}%"></span></div>
            <div class="between minor"><span>${limit >= p.kg ? kg(Math.floor(limit-p.kg)) + ' remaining' : kg(p.kg-limit) + ' over limit'}</span>
            <span>${spec.bundleSpaces ? units.length + ' of ' + spec.bundleSpaces + ' spaces' : plural(units.length,'bundle')}</span></div>
          </div>
          <div class="totals">${measures(units)} <i>·</i> ${plural(units.length,'bundle')}</div>
          <button class="plain pack" data-layout>${icon('M3 4h18v16H3zM3 12h18M12 4v16')} View layout &amp; settings ${arrow}</button>
        </section>
        <section class="items"><div class="between"><h2>Selected lots</h2><button data-dismiss class="plain">${icon('M6 12h12M12 6v12')} Add lots</button></div>
          ${items || (review ? '' : empty)}
          ${review ? '<p class="hold">Some selections need review in Layout &amp; settings before a quote.</p>' : ''}
          ${reserved ? '<p class="hold">Reserved lots need availability confirmation.</p>' : ''}
          ${units.length ? '<button class="plain fit" data-fit>Find bundles that fit '+arrow+'</button>' : ''}
        </section>
        <footer><small>Estimates only. Route limits and securing need confirmation.</small>
        <button class="primary" data-quote ${!shipment.used.length || review ? 'disabled' : ''}>Review for quote ${arrow}</button></footer>
      </div><aside class="step-note" role="status" hidden></aside>`;
    arrival = '';
    const tab = plan.querySelector('[aria-pressed="true"]');
    if (tab) tab.parentNode.scrollLeft = tab.offsetLeft - tab.parentNode.offsetLeft;
  }

  function open() {
    hide(true);
    render();
    if (!plan.open) plan.showModal();
    plan.scrollTop = 0;
  }
  function close() { if (plan.open) plan.close(); }
  function report(message, restore) {
    const note = plan.querySelector('.step-note');
    note.textContent = message;
    undoStep = restore;
    if (restore) note.insertAdjacentHTML('beforeend', '<button type="button" data-undo>Undo</button>');
    note.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.hidden = true; undoStep = null; }, 5200);
  }

  function displayChange(control, message, restore, previousWeight = 0) {
    const { products, shipment } = cart().snapshot();
    const lot = products.get(control.dataset.photoLot);
    const code = lot.code && lot.code !== '—' ? lot.code : lot.name;
    selected = Math.min(selected, shipment.plans.length - 1);
    show({ p: shipment.plans[selected], products, entry: arrival, index: selected, code, message, from: control, open, restore, previousWeight });
  }

  function changed({ id, before, after, previous, restore, control, fromPlan }) {
    const { products, shipment } = cart().snapshot();
    const dest = shipment.plans.findIndex(p => p.units.some(u => u.lotId === id && u.number === after));
    if (dest >= 0) selected = dest;
    arrival = after > before && dest >= 0 ? id + ':' + after : '';
    const waiting = after > before && dest < 0;
    if (fromPlan) {
      render();
      report(waiting ? 'Review fit in layout' : products.get(id).code + ' · ' + plural(after, 'bundle'), restore);
    } else displayChange(control, waiting ? 'Review fit in layout' : '', restore, previous.plans[selected]?.kg);
  }

  plan.addEventListener('click', async event => {
    const b = event.target.closest('button');
    if (!b) {
      const box = plan.getBoundingClientRect();
      if (event.target === plan && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) close();
      return;
    }
    const action = b.dataset;
    if ('dismiss' in action) return close();
    if ('container' in action) {
      selected = Number(action.container);
      render();
      plan.querySelector('[aria-pressed="true"]')?.focus({ preventScroll:true });
    }
    if ('step' in action) {
      const id = b.closest('[data-load]').dataset.load;
      cart().step(id, Number(action.step));
      const line = [...plan.querySelectorAll('[data-load]')].find(row => row.dataset.load === id);
      (line?.querySelector(`[data-step="${action.step}"]:enabled`) || line?.querySelector('button') || plan.querySelector('[data-layout]')).focus({preventScroll:true});
    }
    if ('undo' in action && undoStep) {
      const restored = undoStep();
      report(restored ? 'Change undone' : 'Plan changed in another tab');
    }
    if ('copy' in action) {
      const { shipment, products } = cart().snapshot();
      const lines = shipment.plans.map((p,i) => [`Container ${i+1} · ${p.config.type} ft · ${kg(p.kg)} estimated`,
        ...[...new Set(p.units.map(u=>u.lotId))].map(id => {
          const lot = products.get(id), loaded = p.units.filter(u=>u.lotId===id);
          return `${lot.name} ${lot.code} · ${plural(loaded.length,'bundle')} · ${measures(loaded)}`;
        })].join('\n'));
      if (shipment.unplaced.length || shipment.waiting.length) lines.push('Some selections are awaiting placement.');
      if (shipment.plans.some(p => p.units.some(u=>products.get(u.lotId)?.reserved))) lines.push('Reserved lots subject to confirmation.');
      lines.push('Subject to logistics approval.');
      try { await navigator.clipboard.writeText(lines.join('\n\n')); report('Plan copied'); }
      catch { report('Open Layout & settings to copy a plan link.'); }
    }
    if ('quote' in action || 'layout' in action || 'fit' in action) {
      cart().openBuilder([], { container: selected, fromSummary: true, quote: 'quote' in action });
      if (!('quote' in action)) requestAnimationFrame(() => {
        const focus = document.querySelector('fit' in action ? '#cbSuggestions' : '#cbPlan .cb-diagram');
        if (focus && !focus.hidden) focus.scrollIntoView({block:'center', behavior:'instant'});
      });
    }
  });
  window.LucraContainerSummary = {
    open, close, changed,
    refresh() { if (plan.open) render(); },
    issue(button, message) { arrival = ''; displayChange(button, message); }
  };
})();
