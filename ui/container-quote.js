(() => {
  const core = window.LucraContainerCore;
  const { escape, floorModel, plural, lotLabel } = window.LucraContainerDisplay;
  const count = (items, key) => items.reduce((n,item) => n + (item[key] || 0),0);
  const kg = n => Math.round(n).toLocaleString(tr()?'tr-TR':'en-GB')+' kg';
  const area = n => LucraUnits.areaValue(n).toLocaleString(tr()?'tr-TR':'en-GB',{maximumFractionDigits:2})+' '+LucraUnits.area;
  const join = fields => fields.filter(Boolean).join(' · ');

  const {link,read} = window.LucraContainerLinks;
  const block = lot => lot?.code && lot.code !== '—' ? String(lot.code) : lot?.name || 'Unavailable lot';

  const tr=()=>typeof language!=='undefined' && language==='tr';
  const text=(en,tu)=>tr()?tu:en;
  const identity=lot=>tr()?(lot?[lot.name,lot.code].filter(Boolean).join(' · '):'Mevcut olmayan lot'):lotLabel(lot);
  const slabs=n=>tr()?n+' plaka':plural(n,'slab');
  const bundles=n=>tr()?n+' tahmini bandıl':plural(n,'estimated bundle');
  function purpose(row) {
    if(!row.otherUse)return '';
    const numbers=row.units.filter(u=>core.isOtherUse(row.item,u.number)).map(u=>u.number).join(', ');
    return text(slabs(row.otherUse)+' for another use',slabs(row.otherUse)+' başka kullanım için')+
      (row.otherUse===row.slabs?'':text((numbers.includes(',')?' (bundles ':' (bundle ')+numbers+')',' (bandıl '+numbers+')'));
  }
  function packingNote(units) {
    if(units.some(u=>u.originalSlabs>u.slabs))return text('Reduced bundle · Repacking required','Kısmi bandıl · Yeniden paketlenmeli');
    return units.some(u=>u.repack) && text('Repacking required','Yeniden paketlenmeli');
  }
  function splitNotes(state,shipment,products) {
    return core.splitFacts(state,shipment,products).map(group=>join([
      text('Lot allocation','Lot dağılımı'),text(slabs(group.target)+' requested',slabs(group.target)+' talep edildi'),
      ...group.rows.map(row=>join([block(products.get(row.id)),row.estimated && text(row.estimated+' estimated',row.estimated+' tahmini'),
        row.unverified && text(row.unverified+' unverified',row.unverified+' teyitsiz')])),
      text(group.unfilled+' unfilled',group.unfilled+' eksik'),
      text('Included in load where placed. Confirm tone and packing.','Yerleşenler toplam yüke dahildir. Ton ve paketlemeyi teyit edin.')
    ]));
  }
  function areaProgress(state,facts,products) {
    const goals=core.areaProgress(state,facts.rows);
    return goals.map(({target,planned,shortfall,ids})=>{
      const short=shortfall>1e-7;
      // Subtract the same rounded values the buyer sees in the load total.
      const hundredths=n=>Math.round(LucraUnits.areaValue(n)*100+1e-8);
      const format=n=>(n/100).toLocaleString(tr()?'tr-TR':'en-GB',{maximumFractionDigits:2});
      const amount=format(hundredths(planned));
      const remaining=hundredths(target)-hundredths(planned);
      const gap=(remaining>0?format(remaining):text('Under 0.01','0,01’den az'))+' '+LucraUnits.area;
      const label=join([goals.length>1 && ids.map(id=>block(products.get(id))).join(', '),
        text(amount+' of '+area(target)+' planned',area(target)+' hedefin '+amount+' '+LucraUnits.area+' kadarı planlandı'),
        short && text(gap+' short',gap+' eksik')]);
      return {label,short};
    }).sort((a,b)=>Number(b.short)-Number(a.short));
  }
  function describe({shipment,products,state,sharedPlan=false,includePicks=true}) {
    const facts=core.loadFacts(state,shipment,products);
    const notes=state.enquiries||[];
    const constrained=[...facts.rows.map(r=>r.item),...notes];
    const common=!state.lots.some(i=>i.otherUse?.length) && constrained[0]?.needs && constrained.every(i=>JSON.stringify(i.needs)===JSON.stringify(constrained[0].needs))
      ? constrained[0].needs:null;
    const format=needs=>core.describeNeeds(needs,tr());
    const planned=(item,n)=>item.needs?.[2] || item.needs?.[3]!=null
      ? text(slabs(n)+' planned',slabs(n)+' planlandı') : slabs(n);
    const shown=new Set();
    const loads = shipment.plans.flatMap((p,index) => {
      if (!p.units.length) return [];
      const rows = [...new Set(p.units.map(unit=>unit.lotId))].map(id=>{
        const lot = products.get(id), units = p.units.filter(u=>u.lotId===id);
        const row=facts.rows.find(r=>r.item.id===id);
        const n=count(units,'slabs');
        const line = join([bundles(units.length),planned(row.item,n),area(count(units,'sqm'))]);
        const part=core.bundleFacts(row.item,lot,units);
        const {facts:decisions,unknown,matched:fit,alternatives:need}=part;
        const required=row.item.needs && part.otherUse<n;
        const note=join([purpose(part),required && !common && !shown.has(id) && format(row.item.needs),
          required && text(fit+' estimated matches',fit+' tahmini uygun'),
          unknown && text(unknown+' unverified',unknown+' belirsiz'),
          row.item.needs && need && text(need+' need alternatives',need+' alternatif gerekli'),
          decisions.some(f=>f.rank===1||f.rank===2) && text('Confirm packing','Paketlemeyi teyit edin'),
          lot.reserved && text('Reserved, confirm availability','Rezerve, durumu teyit edin'),
          packingNote(units),
          window.LucraReview?.basis(units),
          window.LucraReview?.weight(lot)]);
        if(required)shown.add(id);
        return {lot, line, note, qty:units.length, weight:kg(count(units,'kg'))};
      });
      const title=text('Container ','Konteyner ')+(index+1)+' · '+p.config.type+' ft';
      const scale=join([bundles(p.units.length),area(p.area),kg(p.kg)]);
      return [{title,scale,rows,p,products}];
    });
    const pending=new Map();
    for(const issue of shipment.unplaced){
      const entry=pending.get(issue.lotId)||{qty:0,reasons:new Set()};
      entry.qty=issue.count==null || entry.qty==null ? null : entry.qty+issue.count;
      entry.reasons.add(issue.reason);
      pending.set(issue.lotId,entry);
    }
    const review=[...pending].map(([id,v])=>{
      const lot=products.get(id);
      const item=state.lots.find(i=>i.id===id);
      const pendingUse=item?.otherUse?.map(([n])=>n).filter(number=>!shipment.used.some(p=>p.units.some(u=>u.lotId===id && u.number===number)));
      return join([identity(lot),v.qty==null?text('Confirm quantity','Adet teyidi'):bundles(v.qty),
        pendingUse?.length && text('For another use · Bundle ','Başka kullanım için · Bandıl ')+pendingUse.join(', '),
        (!pendingUse?.length || pendingUse.length!==v.qty) && format(item?.needs),tr()?'Yerleşim veya stok teyidi gerekli':[...v.reasons].join(', ')]);
    });
    const all=shipment.used.flatMap(p=>p.units);
    const total=join([tr()?loads.length+' konteyner':plural(loads.length,'container'),
      tr()?all.length+' bandıl':plural(all.length,'bundle'),slabs(facts.placed)]);
    const sqm=area(count(shipment.used,'area')),weight=kg(count(shipment.used,'kg'));
    const frameNote=window.LucraContainerDisplay.frameNote(all.length,shipment.used.reduce((n,p)=>n+(p.config.securing||0),0));
    const plan=location.protocol==='file:'?null:new URL(link(state,true,products));
    if(plan && ['127.0.0.1','localhost','[::1]'].includes(plan.hostname)){
      const publicPlan=new URL('https://inventory.lucramarble.com/beta/');
      publicPlan.search=plan.search;publicPlan.hash=plan.hash;plan.href=publicPlan.href;
    }
    const visual=plan?.href||'';
    const intro=text('Hello Lucra, could you confirm pricing and availability?','Merhaba Lucra, fiyat ve stok durumunu teyit eder misiniz?');
    const heading=facts.review?text('Provisional load','Geçici yük'):text('Estimated load','Tahmini yük');
    const totals=all.length ? heading+' · '+join([total,sqm,weight]):'';
    const groups=common?text(common[0] || common[1]?'Minimum size':'Lot criteria',common[0] || common[1]?'Minimum ölçü':'Lot kriterleri')+' · '+format(common):'';
    // Preferences are quote notes only. Never serialize them into a plan or
    // combine a received plan with selections stored in the recipient's browser.
    const picks=sharedPlan?[]:facts.rows.flatMap(({lot})=>{
      const note=window.LucraGallery?.message(lot);
      return note?[{summary:join([identity(lot),note.split('\n')[0]]),note:join([identity(lot),note])}]:[];
    });
    const requirements=facts.rows.map(row=>{
      const {item,lot,units,matched,unknown,alternatives,slabs:n}=row;
      const main=n-row.otherUse;
      return join([lot.name,lot.code,bundles(units.length),main?planned(item,n):purpose(row),area(count(units,'sqm')),
        main && purpose(row),main && row.otherUse && text('Main use','Asıl kullanım'),main && !common && format(item.needs),
        item.needs && unknown && matched && text(matched+' estimated matches',matched+' tahmini uygun'),
        main && item.needs && !unknown && text(matched+' of '+main+' estimated matches',main+' plakadan '+matched+' tahmini uygun'),
        unknown && text('Please check dimensions for '+slabs(unknown)+'.',slabs(unknown)+' için ölçüleri teyit eder misiniz?'),
        alternatives && text('Please suggest alternatives for '+slabs(alternatives)+'.',slabs(alternatives)+' için alternatif önerir misiniz?'),
        lot.reserved && text('Reserved. Please check availability.','Rezerve. Stok durumunu teyit eder misiniz?'),
        packingNote(units),
        window.LucraReview?.basis(units),
        row.facts.some(f=>f.modelMismatch) && text('Please verify weight at '+LucraUnits.gauge(lot.thicknessMm)+'.',LucraUnits.gauge(lot.thicknessMm)+' ağırlığını teyit eder misiniz?'),
        row.facts.some(f=>f.reason==='unknownThickness') && text('Please confirm thickness.','Kalınlığı teyit eder misiniz?'),
        row.facts.some(f=>f.rank===1||f.rank===2) && text('Please confirm packing.','Paketlemeyi teyit eder misiniz?')]);
    });
    const alternatives=notes.map(e=>join([identity(products.get(e.id)),slabs(e.slabs),!common && format(e.needs)]));
    const pendingTitle=text('Pending review (excluded from load totals)','Bekleyenler (yüke dahil değil)');
    const altTitle=text('Please suggest alternatives (excluded from load totals)','Alternatif rica ediyorum (yüke dahil değil)');
    const allocations=splitNotes(state,shipment,products);
    const progress=areaProgress(state,facts,products);
    const areas=progress.map(goal=>goal.label);
    const message=[intro,totals,...areas,groups,...allocations,...requirements,...(includePicks?picks.map(p=>p.note):[]),review.length && pendingTitle,...review,
      alternatives.length && altTitle,...alternatives].filter(Boolean).join('\n');
    const details=message;
    const withPlan=visual ? message+'\n\n'+text('Visual container plan','Konteyner planı')+'\n'+visual : message;
    const long=encodeURIComponent(withPlan).length>1750;
    const attached=!!visual&&!long;
    const handoff=text('I will share the full breakdown and plan separately. Please check them before quoting.',
      'Koşulları ve planı ayrıca ileteceğim. Lütfen teklif öncesinde inceleyin.');
    const short=message+'\n'+handoff;
    const summary=[intro,totals,...areas,...allocations,handoff].filter(Boolean).join('\n');
    const body=!long?withPlan:encodeURIComponent(short).length<=1750?short:
      encodeURIComponent(summary).length<=1750?summary:[intro,totals,
        progress.some(goal=>goal.short) && text('Area shortfall. See the full plan.','Alan eksik. Planın tamamına bakın.'),
        text('Mixed lots. See the full allocation before quoting.','Karışık lotlar. Tekliften önce lot dağılımını inceleyin.'),handoff].filter(Boolean).join('\n');
    return {loads,review,total,message,details,progress,allocations,requirements,picks,visual,area:sqm,weight,frameNote,body,attached,full:withPlan,
      long,facts,groups,alternatives,pendingTitle,altTitle};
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
      ${p.config.securing ? `<small>${text("Includes "+kg(p.config.securing)+" securing weight",kg(p.config.securing)+" sabitleme ağırlığı dahil")}</small>` : ''}</section>`;
  }

  let body='', full='', subject='', active;
  function open(input) {
    const data = describe(input);
    active={input,data};
    const {loads,total,review,visual} = data;
    subject = 'Lucra Marble · '+text('Quote request','Teklif isteği')+' · '+(loads.length?block(loads[0].rows[0].lot):text('Container plan','Konteyner planı'))+(loads.length>1?' · '+loads.length+text(' containers',' konteyner'):'');
    full=data.full;
    body = data.body;
    const tip=data.long ? text('Long plan. Copy the full details or attach a PDF before sending the short draft.',
      'Uzun plan. Kısa mesajı göndermeden önce tüm detayları kopyalayın veya PDF ekleyin.') :
      text('Review and edit your draft before sending.','Göndermeden önce taslağı inceleyin.');
    dialog.innerHTML = `<header><div><img src="public/lucra-logo.png" alt="Lucra Marble"><h2 id="cbRequestTitle">${text('Quote request','Teklif isteği')}</h2></div>
      <button data-close aria-label="${text('Back to plan','Plana dön')}">×</button></header>
      <div class="cq-body">
        ${input.stockNotice?`<aside class="cq-warning"><b>${escape(input.stockNotice)}</b>
          <label class="cq-picks"><input type="checkbox" data-cq-confirm><span>${text('I reviewed the current estimates','Güncel tahminleri kontrol ettim')}</span></label></aside>`:''}
        ${loads.length?`<div class="cq-total"><b>${total}</b><p>${data.area} · ${text("Est. shipping weight","Tahmini sevkiyat ağırlığı")} ${data.weight}</p><small>${escape(data.frameNote)}</small></div>`:''}
        ${data.progress.map(goal=>`<p class="${goal.short?'cq-warning':'plan-requirements'}">${escape(goal.label)}</p>`).join('')}
        ${data.facts.review?`<aside class="cq-warning"><b>${text('Provisional plan','Geçici plan')}</b>
          <p>${escape(LucraReview.totals(data.facts))}</p><button data-close class="cb-link">${text('Edit plan','Planı düzenle')}</button></aside>`:''}
        ${data.groups?`<p class="plan-requirements">${escape(data.groups)}</p>`:''}
        ${data.picks.length?`<label class="cq-picks"><input type="checkbox" checked data-cq-picks><span>${text('Include preferences in quote and PDF','Tercihleri teklife ve PDF’e ekle')}${data.picks.map(p=>`<small>${escape(p.summary)}</small>`).join('')}</span></label>`:''}
        ${data.allocations.map(note=>`<aside class="cq-warning">${escape(note)}</aside>`).join('')}
        ${loads.map(requestCard).join('')}
        ${[[data.pendingTitle,review],[data.altTitle,data.alternatives]].map(([title,lines])=>lines.length?
          `<aside><h3>${title}</h3>${lines.map(line=>`<p>${escape(line)}</p>`).join('')}</aside>`:'').join('')}
        ${visual?`<p class="cq-print-url">${escape(visual)}</p>`:''}
        <p class="cq-note">${text('Lucra will confirm availability, packing and prices.','Stok, paketleme ve fiyatlar teyit edilecektir.')}</p>
      </div>
      <footer><p id="cqHint" role="status">${tip}</p>
        <div class="cq-buttons"><button data-whatsapp class="cb-action cb-dark">${t('quoteWhatsAppDraft')} ↗</button><button class="cb-action" data-email>${t('quoteEmailDraft')} ↗</button></div>
        <div class="cq-extras"><button data-copy>${text('Copy details','Detayları kopyala')}</button><button data-print>${text('Print / PDF','Yazdır / PDF')}</button></div>
      </footer>`;
    const confirm=dialog.querySelector('[data-cq-confirm]');
    if(confirm){
      confirm.onchange=()=>{
        for(const button of dialog.querySelectorAll('footer button'))button.disabled=!confirm.checked;
      };
      confirm.onchange();
    }
    dialog.querySelector('.cq-body').scrollTop=0;
    const toggle=dialog.querySelector('[data-cq-picks]');
    if(toggle)toggle.onchange=()=>{
      const next=toggle.checked?data:describe({...input,includePicks:false});
      full=next.full;
      body=next.body;
      dialog.querySelector('#cqHint').textContent=next.long?text('Copy full details or attach a PDF for this long draft.','Uzun taslağın detaylarını kopyalayın veya PDF ekleyin.'):
        text('Review and edit your draft before sending.','Göndermeden önce taslağı inceleyin.');
    };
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
    if (!b || b.disabled) return;
    if ('close' in b.dataset) dialog.close();
    if ('print' in b.dataset){
      const {input,data}=active;
      const quantities=new Map(data.facts.rows.map(row=>[row.lot,text('Planned · ','Planlanan · ')+slabs(row.slabs)]));
      const includePhotos=!input.sharedPlan && !!dialog.querySelector('[data-cq-picks]:checked');
      const current=()=>active.input===input && (!input.draftCurrent || input.draftCurrent());
      return LucraSheets.open([...quantities.keys()],{plan:{dialog,quantities,includePhotos,visual:data.visual,current}});
    }
    const channel=['whatsapp','email','copy'].find(key=>key in b.dataset);
    if(!channel)return;
    const {input,data}=active;
    const {state,products,sharedPlan}=input;
    const include=!sharedPlan && dialog.querySelector('[data-cq-picks]')?.checked;
    const items=[...new Set([...state.lots,...(state.enquiries||[])].map(item=>item.id))].flatMap(id=>{
      const lot=products.get(id);
      if(!lot)return [];
      const row=data.facts.rows.find(r=>r.item.id===id);
      const pending=state.enquiries?.filter(item=>item.id===id)||[];
      const n=(row?.slabs||0)+count(pending,'slabs');
      const needs=row?.item.needs||pending[0]?.needs;
      // A single replacement cannot safely stand in for different purposes.
      const mixed=Boolean(row?.otherUse || pending.some(e=>JSON.stringify(e.needs)!==JSON.stringify(needs)));
      const photos=include && window.LucraGallery?LucraGallery.choices(lot).valid.map(ref=>lot.images[ref.index]):[];
      return [{lot,photos,requested:n,needs,mixed,request:join([n&&slabs(n),!mixed&&core.describeNeeds(needs,tr())])}];
    });
    const original=full;
    const current=()=>dialog.open && active.input===input && full===original && (!input.draftCurrent || input.draftCurrent());
    LucraQuoteStock.check({items,channel,current,deliver:alternative=>{
      if(channel==='copy')return copyText(alternative||full,b,text('Copied','Kopyalandı'));
      const message=alternative||body;
      if(encodeURIComponent(message).length>1750){
        dialog.querySelector('#cqHint').textContent=text('Copy the full request to share it.','Paylaşmak için talebin tamamını kopyalayın.');
        dialog.querySelector('[data-copy]').focus();
        return;
      }
      if(channel==='whatsapp')return openWhatsApp(message);
      const mail=document.createElement('a');
      mail.href=`mailto:${lucraQuoteEmail}?subject=${encodeURIComponent(alternative?t('checkAvailability'):subject)}&body=${encodeURIComponent(message)}`;
      mail.click();
    }});
  });
  window.LucraPlanQuote={open,read,link,describe,splitNotes,areaProgress,stockReview:window.LucraContainerLinks.stockReview};
})();
