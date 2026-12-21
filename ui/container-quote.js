(() => {
  const core = window.LucraContainerCore;
  const { escape, floorModel, plural, lotLabel } = window.LucraContainerDisplay;
  const count = (items, key) => items.reduce((n,item) => n + (item[key] || 0),0);
  const kg = n => Math.round(n).toLocaleString('en-GB')+' kg';
  const area = n => n.toLocaleString('en-GB',{maximumFractionDigits:2})+' m²';
  const join = fields => fields.filter(Boolean).join(' · ');

  const {link,read} = window.LucraContainerLinks;
  const block = lot => lot?.code && lot.code !== '—' ? String(lot.code) : lot?.name || 'Unavailable lot';

  // Aggregate each block once, even if it is split across containers. The
  // visual request and PDF retain the individual loads and slab details.
  function blockLine(entries, products, limit = 4) {
    const counts = new Map();
    for (const {lotId,count=1} of entries) counts.set(lotId,(counts.get(lotId)||0)+(count||0));
    const lots = [...counts.keys()].map(id=>products.get(id));
    const labels = lots.map(block);
    const parts = [...counts.values()].slice(0,limit).map((qty,i)=>{
      const lot = lots[i], label = labels[i];
      const name = lot && labels.indexOf(label)!==labels.lastIndexOf(label) ? lotLabel(lot) : label;
      return name+(qty?' × '+qty:'')+(lot?.reserved?' (reserved)':'');
    });
    if (counts.size>limit) parts.push('+'+(counts.size-limit)+' more');
    return join(parts);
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
    const sqm = area(count(shipment.used,'area'));
    const weight = kg(count(shipment.used,'kg'));
    const visual = location.protocol === 'file:' ? '' : link(state,true,products);
    const intro = 'Hi Lucra, could you confirm pricing and availability?';
    const totals = loads.length && join([total,sqm]);
    const blocks = blockLine(all,products,visual?4:Infinity);
    const pendingLine = review.length && join(['Pending review',blockLine(shipment.unplaced,products,visual?3:Infinity)]);
    const requirements=state.lots.flatMap(item=>{
      const lot=products.get(item.id);
      if(!item.needs || !lot || core.enquiryOnly(lot))return [];
      const units=shipment.selected.get(item.id)||[];
      const requested=units.length?plural(count(units,'slabs'),'slab'):plural(item.qty||0,'bundle');
      return [lotLabel(lot)+' · '+requested+' · '+window.LucraNeeds.report(lot,item.needs,units)];
    });
    const message = [intro,totals,blocks,pendingLine,...requirements].filter(Boolean).join('\n');
    const details = [intro,...requirements,
      ...loads.map(({title,scale,rows})=>[title+' · '+scale,...rows.map(({lot,line,note})=>'• '+join([lotLabel(lot),line,note]))].join('\n')),
      review.length && ['Pending review (excluded from load totals)',...review.map(r=>'• '+r)].join('\n'),
    ].filter(Boolean).join('\n\n');

    // Preserve intact links. For exceptionally large plans, offer an explicit
    // handoff via copied details or a PDF rather than sending a partial URL.
    const withPlan = text => visual ? text+'\n\nVisual container plan\n'+visual : text;
    const fits = text => encodeURIComponent(text).length<=1750;
    let body = withPlan(message);
    let attached = Boolean(visual);
    if (!fits(body)) {
      const short = [intro,totals,...requirements,review.length && 'Some items need review.'].filter(Boolean).join('\n');
      if (visual && fits(withPlan(short))) body = withPlan(short);
      else {
        attached = false;
        const summary = [short,blockLine(all,products,Infinity),'I will share the full breakdown separately.'].filter(Boolean).join('\n');
        const handoff='I will share the full breakdown separately.';
        body = fits(summary) ? summary : fits(short+'\n'+handoff) ? short+'\n'+handoff :
          [intro,totals,'Please confirm the per-lot dimensions and fitting quantities in my breakdown.',handoff].filter(Boolean).join('\n');
      }
    }
    return {loads,review,total,message,details,requirements,visual,area:sqm,weight,body,attached};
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
    const {loads,total,review,details,visual,attached} = data;
    subject = 'Lucra Marble · Quote request · '+(loads.length?block(loads[0].rows[0].lot):'Container plan')+(loads.length>1?' · '+loads.length+' containers':'');
    full = details + (visual ? '\n\nVisual container plan\n'+visual : '');
    body = data.body;
    const tip = attached ? 'WhatsApp and email include a short summary and a link to this plan.'
      : visual || body!==data.message ? 'This plan is long. Copy the details or save the PDF and attach it to your message.'
      : 'Your draft includes the quantities. Use Print / PDF to share photos and the layout.';
    dialog.innerHTML = `<header><div><img src="public/lucra-logo.png" alt="Lucra Marble"><h2 id="cbRequestTitle">Quote request</h2></div>
      <button data-close aria-label="Back to plan">×</button></header>
      <div class="cq-body">
        ${loads.length?`<div class="cq-total"><b>${total}</b><p>${data.area} · ${data.weight} estimated</p></div>`:''}
        ${data.requirements.map(line=>`<p class="plan-requirements">${escape(line)}</p>`).join('')}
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
    const restoreTitle=new MutationObserver(()=>{
      if(dialog.open)return;
      restoreTitle.disconnect();
      if(document.title===subject)document.title=previousTitle;
    });
    restoreTitle.observe(dialog,{attributes:true,attributeFilter:['open']});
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
