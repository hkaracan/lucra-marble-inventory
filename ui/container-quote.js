(() => {
  const core = window.LucraContainerCore;
  const { escape, floorModel, plural, lotLabel } = window.LucraContainerDisplay;
  const count = (items, key) => items.reduce((n,item) => n + (item[key] || 0),0);
  const kg = n => Math.round(n).toLocaleString('en-GB')+' kg';
  const area = n => n.toLocaleString('en-GB',{maximumFractionDigits:2})+' m²';
  const join = fields => fields.filter(Boolean).join(' · ');

  // The fragment contains stock identifiers and plan data only. Store each ID
  // once, even when a lot spans several containers. Accept previous plan links.
  function link(state, preview = false) {
    const url = new URL(basePageUrl());
    url.search = '';
    if (location.protocol === 'file:') url.pathname = url.pathname.replace(/\/[^/]*$/, '/index.html');
    if (preview) url.searchParams.set('view','quote');
    const ids = new Map(state.lots.map((item,i)=>[item.id,i]));
    const data = [
      state.containers.map(c=>[c.type,c.limit,c.securing]),
      state.lots.map(item=>[item.id,item.qty,item.includeReserved?1:0,item.adjustments||[]]),
      (state.placements||[]).map(p=>[ids.get(p.lotId),p.number,p.source,p.container])
    ];
    url.hash = 'plan=b1.'+btoa(JSON.stringify(data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    return url.href;
  }
  function read(raw) {
    try {
      if (!raw.startsWith('b1.')) return core.restoreDraft(decodeURIComponent(raw));
      const [equipment, selection, coords] = JSON.parse(atob(raw.slice(3).replaceAll('-','+').replaceAll('_','/')));
      const containers = equipment.map(([type,limit,securing])=>({type,limit,securing}));
      const lots = selection.map(([id,qty,flag,adjustments])=>({id,qty,includeReserved:flag===1,adjustments}));
      const placements = coords.map(([i,number,source,container])=>({lotId:lots[i]?.id,number,source,container}));
      return core.restoreDraft(JSON.stringify({containers,lots,placements}));
    } catch { return core.restoreDraft(); }
  }

  function describe({shipment,products,state}) {
    const loads = shipment.plans.flatMap((p,index) => {
      if (!p.units.length) return [];
      const rows = [...new Set(p.units.map(unit=>unit.lotId))].map(id=>{
        const lot = products.get(id), units = p.units.filter(u=>u.lotId===id);
        const line = join([plural(units.length,'bundle'), plural(count(units,'slabs'),'slab'), area(count(units,'sqm'))]);
        const note = join([lot.reserved && 'Reserved, confirm availability', units.some(u=>u.originalSlabs>u.slabs) && 'Reduced bundle']);
        return {lot, line, note, qty:units.length, weight:kg(count(units,'kg'))};
      });
      const title = `Container ${index+1} · ${p.config.type} ft`;
      const scale = join([plural(p.units.length,'bundle'),area(p.area),kg(p.kg)+' est.']);
      return [{title,scale,rows,p,products}];
    });
    const pending = [];
    for (const issue of shipment.unplaced) {
      const lot = products.get(issue.lotId);
      const key = lotLabel(lot)+' · '+issue.reason;
      const existing = pending.find(item=>item.key===key);
      if (existing) existing.qty += issue.count ?? 0;
      else pending.push({key,qty:issue.count??0});
    }
    const review = pending.map(item=>join([item.key,item.qty && plural(item.qty,'bundle')]));
    const all = shipment.used.flatMap(p=>p.units);
    const total = join([plural(loads.length,'container'),plural(all.length,'bundle'),plural(count(all,'slabs'),'slab')]);
    const message = [
      'Hello Lucra Marble, could you confirm availability and pricing for this selection?',
      loads.length > 1 && join([total,area(count(shipment.used,'area')),kg(count(shipment.used,'kg'))+' est.']),
      ...loads.map(({title,scale,rows})=>[title+' · '+scale,...rows.map(({lot,line,note})=>'• '+join([lotLabel(lot),line,note]))].join('\n')),
      review.length && ['Pending review (excluded from load totals)',...review.map(r=>'• '+r)].join('\n'),
      'Please reply here so we can discuss the details.'
    ].filter(Boolean).join('\n\n');
    const visual = location.protocol === 'file:' ? '' : link(state,true);
    return {loads,review,total,message,visual,area:area(count(shipment.used,'area')),weight:kg(count(shipment.used,'kg'))};
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'cbRequest';
  dialog.className = 'container-builder';
  dialog.setAttribute('aria-labelledby','cbRequestTitle');
  document.body.append(dialog);
  dialog.addEventListener('error', event=>{
    if (event.target.matches?.('.cq-lines img')) event.target.replaceWith(document.createElement('i'));
  },true);
  function requestCard({title,scale,rows,p,products},index,loads) {
    return `<section class="cq-load"><h3>${title}</h3>${loads.length>1?`<p>${scale}</p>`:''}
      <div class="cq-drawing">${floorModel(p.spec,p.layout,products,{label:title})}</div>
      <div class="cq-lines">${rows.map(({lot,line,note,weight})=>{
        const im = productThumbnailImage(lot);
        const url = im?.thumbSrc || im?.src;
        return `<article>${url?`<img src="${escape(url)}" referrerpolicy="no-referrer" alt="">`:'<i></i>'}
          <div><h4>${escape(lot.name)}</h4><strong>${escape(lot.code||'—')}</strong>
          <p>${line}</p>${note?`<small>${escape(note)}</small>`:''}</div><b>${weight}</b></article>`;
      }).join('')}</div>
      ${p.config.securing ? `<small>Includes ${kg(p.config.securing)} securing weight</small>` : ''}</section>`;
  }

  let body='', full='', subject='';
  function open(input) {
    const data = describe(input);
    const {loads,total,review,message,visual} = data;
    subject = 'Lucra Marble · Quote request · '+(loads[0]?.rows[0]?.lot.code || 'Container plan')+(loads.length>1?' · '+loads.length+' containers':'');
    full = message + (visual ? '\n\nView the container plan\n'+visual : '');
    body = full;
    let tip = 'Review the draft in WhatsApp or email before sending.';
    // Keep the channel URL practical. Never cut a material line or a link.
    if (encodeURIComponent(body).length > 1750) {
      const short = [
        'Hello Lucra Marble, could you quote this selection?',
        loads.length && join([total,data.area,data.weight+' est.']),
        review.length && 'Some items need review.',
      ].filter(Boolean).join('\n')+'\n';
      if (visual && encodeURIComponent(short+visual).length<=1750) {
        body = short+visual;
        tip = 'The message includes a link to the full breakdown.';
      } else {
        const summary = loads.map(({title,rows})=>title+'\n'+rows.map(({lot,qty})=>
          (lot.code && lot.code!=='—' ? lot.code : lot.name)+' × '+qty).join(', ')).join('\n');
        const extra = 'I will share the full breakdown separately.';
        const withCodes = short+'\nBundles by block\n'+summary+'\n\n'+extra;
        body = summary && encodeURIComponent(withCodes).length<=1750 ? withCodes : short+extra;
        tip = 'This plan is long. Copy the details or save the PDF and attach it to your message.';
      }
    } else if (!visual) tip = 'Your draft includes the quantities. Use Print / PDF to share photos and the layout.';
    dialog.innerHTML = `<header><div><img src="public/lucra-logo.png" alt="Lucra Marble"><h2 id="cbRequestTitle">Quote request</h2></div>
      <button data-close aria-label="Back to plan">×</button></header>
      <div class="cq-body">
        ${loads.length?`<div class="cq-total"><b>${total}</b><p>${data.area} · ${data.weight} estimated</p></div>`:''}
        ${loads.map(requestCard).join('')}
        ${review.length?`<aside><h3>Pending review</h3><p>Excluded from load totals</p>${review.map(line=>`<p>${escape(line)}</p>`).join('')}</aside>`:''}
        <p class="cq-note">Quantities and weights are estimates. Lucra will confirm availability, packing and prices.</p>
      </div>
      <footer><p id="cqHint" role="status">${tip}</p>
        <div class="cq-buttons"><button data-whatsapp class="cb-action cb-dark">WhatsApp ↗</button><button class="cb-action" data-email>Email ↗</button></div>
        <div class="cq-extras"><button data-copy>Copy details</button><button data-print>Print / PDF</button></div>
      </footer>`;
    if (dialog.open) { dialog.scrollTop=0; return; }
    const previousTitle = document.title;
    document.title = subject;
    dialog.addEventListener('close', () => { document.title = previousTitle; }, {once:true});
    dialog.showModal();
    dialog.scrollTop=0;
  }
  dialog.addEventListener('click',async event=>{
    const b=event.target.closest('button');
    if (!b) return;
    if ('close' in b.dataset) dialog.close();
    if ('whatsapp' in b.dataset) openWhatsApp(body);
    if ('email' in b.dataset) {
      const mail=document.createElement('a');
      mail.href=`mailto:${lucraQuoteEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      mail.click();
    }
    if ('copy' in b.dataset) await copyText(full,b,'Copied');
    if ('print' in b.dataset) window.print();
  });
  window.LucraPlanQuote={open,read,link,describe};
})();
