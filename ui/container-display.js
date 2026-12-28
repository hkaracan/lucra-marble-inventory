(() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  function lotLabel(lot) {
    const tr=typeof language!=='undefined' && language==='tr';
    if(!lot)return tr?'Mevcut olmayan lot':'Unavailable lot';
    return lot.name + (lot.code && lot.code !== '—' ? (tr?' · Blok ':' · Block ') + lot.code : '');
  }
  // Cart scripts load before the catalogue has selected the language.
  const isTurkish=()=>typeof language!=='undefined' && language==='tr';
  const say=(en,tr)=>isTurkish()?tr:en;
  // Native number inputs can silently drop a pasted decimal comma.
  function decimalInput(input,min=0,max=Number.MAX_VALUE,area=false){
    const raw=area?LucraUnits.areaInput(input.value):input.value.trim();
    const value=raw===''?null:/^(?:\d+|\d*[.,]\d+)$/.test(raw)?Number(raw.replace(',','.')):NaN;
    const valid=value===null || (value>=min && value<=max);
    input.setCustomValidity(valid?'':say('Enter a number in range without thousands separators.','Belirtilen aralıkta, binlik ayırıcı kullanmadan bir sayı girin.'));
    return value;
  }
  const decimalText=value=>String(value??'').replace('.',say('.',','));
  const nouns={
    slab:'plaka',bundle:'bandıl',lot:'lot',container:'konteyner',
    'estimated bundle':'tahmini bandıl','empty container':'boş konteyner',
    'planned container':'konteyner','reserved lot':'rezerve lot','unavailable lot':'mevcut olmayan lot'
  };
  const plural=(count,noun)=>isTurkish() && nouns[noun]
    ? count+' '+nouns[noun] : `${count} ${noun}${count === 1 ? '' : 's'}`;
  const reasons={
    'Lot unavailable':'Lot mevcut değil','Sold · awaiting loading':'Satıldı · yükleme bekliyor',
    'In production':'Üretimde','Upcoming':'Yakında','Reserved lot needs confirmation':'Rezerve lot için teyit gerekli',
    'Bundle split needs review':'Bandıl dağılımını kontrol edin','Quantity no longer available':'Seçilen miktar artık mevcut değil',
    'Slab length unavailable':'Plaka uzunluğu bilinmiyor','Bundle weight unavailable':'Bandıl ağırlığı bilinmiyor',
    'Awaiting a fit decision':'Yerleşim kararı bekleniyor','Missing slab dimensions and area':'Plaka ölçüleri ve alanı eksik',
    'Exceeds door width':'Kapı genişliğini aşıyor','No floor position found':'Tabanda uygun yer yok',
    'Missing slab dimensions':'Plaka ölçüleri eksik','Missing slab area':'Plaka alanı eksik'
  };
  const issueLabel=reason=>isTurkish() ? reasons[reason] || 'Yerleşimi kontrol edin' : reason;
  function frameNote(bundles, securing=0) {
    if (!bundles) return '';
    const tr = typeof language!=='undefined' && language==='tr';
    const kg = n => Math.round(n).toLocaleString(tr?'tr-TR':'en-GB')+' kg';
    const frames = kg(bundles * window.LucraContainerCore.packing.frameKg);
    if (tr) return frames+' çerçeve'+(securing?' ve '+kg(securing)+' sabitleme':'')+' dahil';
    return 'Includes '+frames+' of frames'+(securing?' and '+kg(securing)+' for securing':'');
  }
  // Layouts contain copies of the packed units. Keep labels local to the
  // rendered shipment so opening a shared plan cannot relabel a saved one.
  const separateBundles=new WeakSet();
  function prepareShipment(shipment,state) {
    assignLotColors(shipment);
    const slots=new Map(state.lots.filter(i=>i.otherUse).map(i=>[i.id,new Map(i.otherUse)]));
    const mark=unit=>{
      if(slots.get(unit.lotId)?.has(unit.number))separateBundles.add(unit);
      else separateBundles.delete(unit);
    };
    for(const plan of shipment.plans){
      plan.units.forEach(mark);
      plan.layout.placed.forEach(mark);
    }
    for(const {unit} of shipment.waiting)mark(unit);
  }
  function fitDescription(unit) {
    if(separateBundles.has(unit))return document.documentElement.lang==='tr'?' · Başka bir kullanım için':' · For another use';
    if(unit.confirm==null)return '';
    const tr=document.documentElement.lang==='tr';
    const matching=unit.matching==null ? (tr?'Adet teyit edilmeli':'Fit count unknown') :
      tr ? unit.matching+' / '+unit.slabs+' uygun' : unit.matching+' of '+unit.slabs+' fit';
    return ' · '+matching+(unit.confirm?(tr?' · Satış teyidi gerekli':' · Confirm with Sales'):'');
  }
  const bundleEstimate = unit => `${plural(unit.slabs, 'slab')} · ${Number.isFinite(unit.kg)
    ? `≈${Math.round(unit.kg).toLocaleString(say('en-GB','tr-TR'))} kg` : say('Weight unavailable','Ağırlık bilinmiyor')}${fitDescription(unit)}`;
  const colors = ['#79ddd2', '#f2bc86', '#a9cafa', '#d7bdf3', '#b7d98e', '#efa9ad', '#f3da91', '#f3b4dc'];
  const planColors = new Map();
  function assignLotColors(shipment) {
    planColors.clear();
    const groups = shipment.plans.map(plan => new Set(plan.units.map(unit => unit.lotId)));
    for (const id of shipment.selected.keys()) {
      const neighbours = groups.filter(group => group.has(id)).flatMap(group => [...group]);
      const taken = new Set(neighbours.map(key => planColors.get(key)));
      const preferred = lotColor(id);
      const unused = colors.filter(color => !taken.has(color));
      const fresh = unused.filter(color => ![...planColors.values()].includes(color));
      const options = fresh.length ? fresh : unused;
      planColors.set(id, options.includes(preferred) ? preferred : options[0] ?? preferred);
    }
  }
  function lotColor(id) {
    if (planColors.has(id)) return planColors.get(id);
    let index = 0;
    for (const char of id) index = (31 * index + char.charCodeAt(0)) % colors.length;
    return colors[index];
  }
  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 9 13-7 7 4v9l-13 7-7-4zM2 9l7 4 13-7M9 13v9m4-11v8m4-10v8M5.5 11v8"/></svg>';
  const reservedLabel = () => `<span class="cb-reserved-label">${say('Reserved · availability unconfirmed','Rezerve · stok teyit edilmedi')}</span>`;

  function capacityIcon(fill, count, needsReview, canMoveBundles) {
    const fullRibs = Math.round(fill * 8);
    const ribs = Array.from({ length: 8 }, (_, i) =>
      `<rect x="${6.9 + i * 3}" y="9.4" width="1.65" height="9.2" rx=".4" fill="currentColor" opacity="${i < fullRibs ? '1' : '.24'}"/>`).join('');
    return `<svg viewBox="0 0 36 27" fill="none" aria-hidden="true">
      <rect x="3.5" y="6" width="29" height="16" rx="1" stroke="currentColor" stroke-width="1.75"/>
      ${ribs}
      <path d="M3.5 22v2h3.5m22 0h3.5v-2" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      ${needsReview ? '<circle cx="4" cy="23" r="3" fill="#a34b33" stroke="#fff" stroke-width="1.1"/>' : ''}
    </svg>${count > 1 ? `<span class="cb-cart-count" aria-hidden="true">${count}</span>` : ''}
    ${canMoveBundles ? '<span class="cb-cart-move" aria-hidden="true">←</span>' : ''}`;
  }

  function automaticContainerTitle(first, count) {
    if(isTurkish())return count===1?`Konteyner ${first} otomatik eklendi`:`${count} konteyner otomatik eklendi`;
    return count === 1 ? `Container ${first} added automatically` : `${count} containers added automatically`;
  }

  function bundleMoveDecision(move) {
    if (!move) return '';
    const count = move.units.length;
    return `<div class="cb-move-decision">
      <p>${say(`${plural(count, 'bundle')} can move from Container ${move.from + 1} to Container ${move.to + 1}.`,`${count} bandıl ${move.from + 1}. konteynerden ${move.to + 1}. konteynere taşınabilir.`)}</p>
      <button type="button" class="cb-secondary" data-cb-fit="move">${say(`Move ${plural(count, 'bundle')}`,`${count} bandılı taşı`)}</button>
    </div>`;
  }

  function confirmReservedLot(lot) {
    const dialog = document.createElement('dialog');
    dialog.className = 'cb-reserved-dialog';
    dialog.setAttribute('aria-labelledby', 'cbReservedTitle');
    dialog.setAttribute('aria-describedby', 'cbReservedText');
    dialog.innerHTML = `<form method="dialog">
      <h2 id="cbReservedTitle">${say('Reserved lot','Rezerve lot')}</h2>
      <p id="cbReservedText"><strong>${escape(lotLabel(lot))}</strong>${say(' is reserved. You can include it in the estimate while Lucra Marble confirms availability.',' rezerve. Lucra Marble stok durumunu teyit ederken bu lotu plana dahil edebilirsiniz.')}</p>
      <div class="cb-reserved-actions"><button value="cancel" autofocus>${say('Cancel','İptal')}</button><button class="cb-reserved-add" value="add">${say('Add anyway','Yine de ekle')}</button></div>
    </form>`;
    return new Promise(resolve => {
      dialog.addEventListener('close', () => {
        dialog.remove();
        resolve(dialog.returnValue === 'add');
      }, { once: true });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  function bundleEstimates(units) {
    if (!units.length) return '';
    return `<ul class="cb-bundle-estimates" role="list" aria-label="${say('Estimated packed weight by bundle','Bandıl başına tahmini paketli ağırlık')}">${units.map(unit =>
      `<li title="${say(`Bundle ${unit.number}`,`Bandıl ${unit.number}`)}">${bundleEstimate(unit)}</li>`).join('')}</ul>`;
  }

  function fitReason(issue) {
    if(isTurkish()){
      switch(issue.kind){
        case 'bundle-count':return `Bu konteyner ${issue.limit} bandıl sınırına ulaştı.`;
        case 'payload':return `Bu bandıl yük sınırını ${Math.ceil(issue.excessKg - 1e-8).toLocaleString('tr-TR')} kg aşar.`;
        case 'width':return `Düz yerleşim boşluklarla birlikte ${issue.requiredMm/10} cm genişlik gerektiriyor. İç genişlik ${issue.capacityMm/10} cm.`;
        case 'long':return `${issue.maxMm/10} cm üzerindeki plakaların şaşırtmalı yerleşimini depo ekibi kontrol etmeli.`;
        case 'zipper-space':return `Plakalar ve çerçeveler arasında ${issue.gapMm/10} cm boşluk bırakan şaşırtmalı bir yerleşim bulunamadı.`;
        default:return `${issue.lengthMm/10} × ${issue.widthMm/10} cm boyutlarındaki bandıl için yer yok.`;
      }
    }
    if (issue.kind === 'bundle-count') return `This container has reached its ${issue.limit}-bundle limit.`;
    if (issue.kind === 'payload') return `The bundle would exceed the payload by ${Math.ceil(issue.excessKg - 1e-8).toLocaleString('en-GB')} kg.`;
    if (issue.kind === 'width') return `Straight placement needs ${issue.requiredMm / 10} cm across the floor including gaps. The interior is ${issue.capacityMm / 10} cm wide.`;
    if (issue.kind === 'long') return `Zipper placement above ${issue.maxMm / 10} cm needs warehouse review.`;
    if (issue.kind === 'zipper-space') return `No staggered layout was found with ${issue.gapMm / 10} cm clearances around the slab bodies and frames.`;
    return `There’s no floor position for a ${issue.lengthMm / 10} × ${issue.widthMm / 10} cm bundle.`;
  }

  function longSlabNote(plan) {
    const max = window.LucraContainerCore.packing.zipperMaxLengthMm;
    return plan.spec.zipper && plan.units.some(unit => unit.length > max)
      ? say(`Slabs over ${max / 10} cm need warehouse review for zipper loading.`,`${max / 10} cm üzerindeki plakaların şaşırtmalı yüklemesini depo ekibi kontrol etmeli.`) : '';
  }

  function fitDecision(shipment, products) {
    const first = shipment.waiting[0];
    if (!first) return '';
    const { unit, comparedContainer, issues, alternative, canAddContainer, nextIssues } = first;
    return `<section class="cb-fit-decision" aria-labelledby="cbFitTitle">
      <h3 id="cbFitTitle">${plural(shipment.waiting.length, 'bundle')}${say(' waiting for space',' yer bekliyor')}</h3>
      <p>${escape(lotLabel(products.get(unit.lotId)))} · ${say(`Bundle ${unit.number}`,`Bandıl ${unit.number}`)} · ${bundleEstimate(unit)}</p>
      <p><strong>${say(`Container ${comparedContainer + 1}`,`Konteyner ${comparedContainer + 1}`)}</strong> · ${escape(issues.map(fitReason).join(' '))}</p>
      ${issues[0]?.kind === 'bundle-count' && nextIssues.length ?
        `<p><strong>${say(`New ${first.nextType} ft container`,`Yeni ${first.nextType} ft konteyner`)}</strong> · ${escape(nextIssues.map(fitReason).join(' '))}</p>` : ''}
      ${alternative ? `<p><strong>${plural(alternative.slabs, 'slab')}${say(` can fit in Container ${alternative.container + 1}.`,` ${alternative.container + 1}. konteynere sığar.`)}</strong>
        ${plural(alternative.leftOut, 'slab')}${say(' would stay out of this load.',' bu yükün dışında kalır.')}</p>` : ''}
      <div class="cb-fit-actions">
        ${alternative ? `<button type="button" class="cb-primary" data-cb-fit="resize">${say(`Use ${alternative.slabs} slabs`,`${alternative.slabs} plaka kullan`)}</button>` : ''}
        ${canAddContainer && shipment.plans.length < 100 ? `<button type="button" class="cb-secondary" data-cb-fit="add-container">${say(`Add another ${first.nextType} ft`,`Bir ${first.nextType} ft konteyner daha ekle`)}</button>` : ''}
      </div>
      </section>`;
  }

  function quantityMarkup(qty, max, label, reserved = false, missingSize = false, detail = false) {
    if (!max) return '';
    const safe = escape(label);
    const warningClass = reserved || missingSize ? ' cb-lot-reserved' : '';
    const sizeWarning = missingSize ? say('. Slab dimensions needed for packing','. Paketleme için plaka ölçüleri gerekli') : '';
    if (!qty) {
      const action = detail ? say(`Add to container: one estimated bundle of ${safe}`,`Konteynere ekle · ${safe} · yaklaşık bir bandıl`) : say(`Add one estimated bundle of ${safe} to container`,`Konteynere yaklaşık bir bandıl ekle · ${safe}`);
      return `<button type="button" class="cb-quick-add${warningClass}" data-cb-quantity="1" aria-label="${action}${sizeWarning}" title="${missingSize ? say('Add for review · Slab dimensions needed','Kontrol için ekle · Plaka ölçüleri gerekli') : say('Add to container','Konteynere ekle')}">${icon}${detail ? `<span>${say(say('Add to container','Konteynere ekle'),'Konteynere ekle')}</span>` : ''}${!detail || missingSize ? `<span aria-hidden="true">${missingSize ? '!' : '+'}</span>` : ''}</button>`;
    }
    return `<div class="cb-stepper${warningClass}" role="group" aria-label="${say(`Bundle quantity for ${safe}`,`Bandıl adedi · ${safe}`)}${reserved ? say('. Availability unconfirmed','. Stok teyit edilmedi') : ''}${sizeWarning}">
      <span class="cb-stepper-label">${missingSize ? say('Size needed','Ölçü gerekli') : reserved && !detail ? say('Reserved · Bundles','Rezerve · Bandıllar') : say('Bundles','Bandıllar')}</span>
      <div class="cb-stepper-controls">
        <button type="button" data-cb-quantity="-1" aria-label="${say(`Remove one bundle of ${safe}`,`Bir bandıl çıkar · ${safe}`)}">−</button>
        <output aria-label="${say('Selected bundles','Seçilen bandıllar')}">${qty}</output>
        <button type="button" data-cb-quantity="1" aria-label="${say(`Add one more bundle of ${safe}`,`Bir bandıl daha ekle · ${safe}`)}" aria-disabled="${qty >= max}" title="${qty >= max ? say('All estimated bundles selected','Tahmini bandılların tümü seçildi') : say('Add a bundle','Bir bandıl ekle')}">+</button>
      </div>
    </div>`;
  }

  // The bundles themselves expose details by touch, mouse and keyboard.
  function bindDiagram(parent) {
    function toggle(event) {
      const diagram = event.target.closest('.cb-floor-model')?.closest('.cb-diagram');
      const detail = diagram?.querySelector('.cb-inspection');
      if (!detail) return;
      const target = event.target.closest('[data-shape]');
      const selected = target?.getAttribute('aria-pressed') === 'false' ? target : null;
      detail.textContent = selected?.getAttribute('aria-label') || '';
      for (const shape of diagram.querySelectorAll('[data-shape]')) {
        shape.setAttribute('aria-pressed', String(shape === selected));
        shape.classList.toggle('cb-inspect-muted', !!selected && shape !== selected);
      }
    }
    parent.addEventListener('click', toggle);
    parent.addEventListener('keydown', event => {
      if (!event.target.matches('[data-shape]') || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) toggle(event);
    });
  }

  // One drawing for the cart, summary, layout inspector and list/quote journeys.
  // Work in millimetres. The frame occupies only the middle of the slab. Thin
  // white insets separate adjacent ends without moving either load footprint.
  let floorSequence = 0;
  function floorModel(spec, layout, products, { entering = [], leaving = [], delay = 0, compact = false, interactive = false, label = say('Estimated container floor plan','Tahmini konteyner yerleşim planı') } = {}) {
    const { frameLengthMm } = window.LucraContainerCore.packing;
    const { length: L, width: W } = spec;
    const uid = 'floor' + (++floorSequence);
    const paint = name => 'url(#' + uid + name + ')';
    const rect = (x, y, w, h, fill, radius = 0, attrs = '') =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" ${attrs}/>`;
    const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('');
    const gradient = (name, a, b, c, horizontal = false) =>
      `<linearGradient id="${uid + name}" x2="${+horizontal}" y2="${+!horizontal}"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
    const defs = [
      gradient('steel','#48617c','#2b425c','#182f46'),
      gradient('deck','#c2d1d4','#f4f7f5','#e0eae9'),
      gradient('wood','#ffe1ac','#e5b270','#bb8245',true),
      gradient('stone','#92a5b3','#ede6dc','#9caaaf')
    ];
    const deck = rect(-110, -110, L + 220, W + 220, paint('steel'), 85)
      + rect(0, 0, L, W, paint('deck'), 24)
      + repeat(Math.floor(L / 230), i => rect(i * 230, 0, 12, W, '#173c510d'))
      + repeat(2, n => repeat(Math.floor(L / 220), i =>
        rect(60 + i * 220, n ? W + 33 : -77, 112, 44, '#93adbd', 12)))
      + rect(L, 30, 118, W - 60, '#e6edee')
      + `<path d="M${L} 0v${W}" stroke="#6c929b" stroke-width="22" stroke-dasharray="68 65"/>
        <path d="M${L} -56l398 337M${L} ${W+56}l398 -337" fill="none" stroke="#213d54" stroke-width="98"/>
        <path d="M${L} -56l398 337M${L} ${W+56}l398 -337" fill="none" stroke="#a8c1ce" stroke-width="32"/>`;
    let sequence = 0;
    const guides = [], loads = [], moving = [];
    layout.placed.forEach((unit, index) => {
      const { x, y, length, width, lotId, number, slabDepth } = unit;
      const lot = products.get(lotId) || {};
      const code = lot.code && lot.code !== '—' ? lot.code : '#' + number;
      const key = lotId + ':' + number;
      const arriving = entering.includes(key) || entering.includes(lotId);
      const exiting = leaving.includes(key);
      const span = unit.frameSpan ?? layout.zipper?.frameSpan ?? Math.min(length, frameLengthMm);
      const mid = x + length / 2, center = y + width / 2;
      const left = mid - span / 2;
      const top = center - slabDepth / 2;
      const pad = Math.min(slabDepth * .13, compact ? 21 : 13);
      const line = compact ? 24 : 14;
      const lag = delay + Math.min(220, (arriving || exiting) ? sequence++ * 90 : 0);
      const css = `--entry-x:${L + 470 - x}px;--entry-delay:${lag}ms`;
      const tone = arriving ? '#00796f' : '#263f59';
      const photo = lot.images?.find(im => im.fileId === lot.thumbnailFileId) || lot.images?.[0];
      const src = photo?.thumbSrc || photo?.src;
      if (arriving) {
        guides.push(`<g class="cb-arrival-guide" style="${css}">${rect(x,top,length,slabDepth,'#07a39421',26,'stroke="#008b80" stroke-width="20" stroke-dasharray="60 40"')}${rect(left,y,span,width,'#0d93882b',24)}</g>`);
      }
      const title = `${lotLabel(lot)} · ${say(`Bundle ${number}`,`Bandıl ${number}`)} · ${bundleEstimate(unit)} · ${length/10} × ${width/10} cm`;
      // Keep both exposed ends narrow, and isolate the full-depth timber saddle.
      const content = rect(left, y + 10, span, width - 20, arriving ? '#8cd9cb' : '#b7c6ce', 28, 'stroke="#fff" stroke-width="15"')
        + rect(x, top + pad, length, slabDepth - pad * 2, tone, 24, `stroke="white" stroke-width="${line}" paint-order="stroke"`)
        + rect(x + 18, top + pad + 14, length - 36, Math.max(2, slabDepth - 2 * pad - 28), paint('stone'), 9)
        + (src ? `<image x="${x+22}" y="${top + pad + 14}" width="${length-44}" height="${Math.max(2,slabDepth-2*pad-28)}" preserveAspectRatio="xMidYMid slice" referrerpolicy="no-referrer" href="${escape(src)}"/>` : '')
        + repeat(2, i => rect(x + (i ? length - 53 : 4), top + pad, 49, slabDepth - 2 * pad, tone, 14))
        + repeat(2, i => {
          const a = left + (i ? span - 95 : 0);
          return rect(a,y+8,95,width-16,paint('wood'),12) + rect(a+37,y+8,22,width-16,'#584738');
        })
        + rect(mid-397,center-147,794,294,tone,55,'class="cb-floor-badge"')
        + (compact ? '' : `<text x="${mid}" y="${center+4}" fill="#fff" font-family="Arial,sans-serif" font-weight="700" dominant-baseline="central" text-anchor="middle" font-size="${Math.min(202, 1110 / code.length)}">${escape(code)}</text>`);
      const direction = exiting ? 'cb-bundle-out' : arriving ? 'cb-bundle-in' : '';
      const action = interactive ? ` role="button" tabindex="0" aria-pressed="false" aria-label="${escape(title)}"` : '';
      (arriving || exiting ? moving : loads).push(`<g data-shape="${index+1}"${action} data-cargo="${escape(key)}" data-bundle-lot="${escape(lotId)}" class="${direction}" style="${css}"><title>${escape(title)}</title>${content}</g>`);
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" class="cb-floor-model" viewBox="-275 -350 ${L + 780} ${W + 700}" role="${interactive ? 'group' : 'img'}" aria-label="${escape(label)}" focusable="false">
      <defs>${defs.join('')}</defs><g class="cb-floor-deck">${deck}</g>${guides.join('')}${loads.join('')}${moving.join('')}</svg>`;
  }

  function floorDiagram(spec, layout, products, entering = [], suffix = 'main', leaving = []) {
    const { zipper } = layout;
    const heading = zipper ? say('Estimated zipper layout','Tahmini şaşırtmalı yerleşim') : layout.placed.length ? say('Straight rows','Düz sıralar') : say('Top view','Üstten görünüm');
    const placed = plural(layout.placed.length, 'bundle') + say(' placed',' yerleştirildi');
    const inspectable = layout.placed.length > 0 && (suffix === 'main' || suffix === 'Cart');
    const { clearanceMm, frameLengthMm } = window.LucraContainerCore.packing;
    const model = floorModel(spec, layout, products, { entering, leaving, interactive: inspectable, compact: suffix === 'Notice', label: heading + say(' with ',' · ') + placed + say('. Door on the right.','. Kapı sağda.') });
    return `<div class="cb-diagram">
      <p class="cb-diagram-title">${heading}${layout.placed.length ? `<span>${clearanceMm / 10}${say(' cm min. clearance',' cm asgari boşluk')}</span>` : ''}</p>
      <div class="cb-diagram-ends"><span>${say('Closed end','Kapalı uç')}</span><span>${say('Door end →','Kapı tarafı →')}</span></div>
      <div class="cb-floor-viewport">${model}</div>
      <div class="cb-diagram-legend" aria-label="${say('Diagram legend','Şema açıklaması')}"><span><i></i> ${say('Slab bundle','Plaka bandılı')}</span><span><i></i> ${frameLengthMm / 10}${say(' cm centered frame',' cm ortalanmış çerçeve')}</span></div>
      <p class="cb-diagram-caption">${decimalText(spec.length / 1000)} × ${decimalText(spec.width / 1000)}${say(' m interior',' m iç ölçüler')}${zipper && layout.placed.some(u => u.x > clearanceMm) ? say(' · Staggered ends',' · Şaşırtmalı uçlar') : ''}</p>
      ${inspectable ? '<p class="cb-inspection" role="status"></p>' : ''}
    </div>`;
  }

  window.LucraContainerDisplay = { say, decimalInput, decimalText, issueLabel, floorModel, bindDiagram, prepareShipment, assignLotColors, escape, icon, capacityIcon, automaticContainerTitle, bundleMoveDecision, confirmReservedLot, get reservedLabel(){return reservedLabel()}, bundleEstimates, fitReason, fitDecision, longSlabNote, lotColor, lotLabel, plural, frameNote, quantityMarkup, floorDiagram };
})();
