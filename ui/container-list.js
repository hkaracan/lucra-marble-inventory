(() => {
  const core = window.LucraContainerCore;
  const selection = window.LucraContainerSelection;
  const { escape, lotLabel, plural, say } = window.LucraContainerDisplay;
  const number = new Intl.NumberFormat(say('en-GB','tr-TR'),{ maximumFractionDigits:2 });
  const dialog = document.createElement('dialog');
  dialog.id = 'cbListSelection';
  dialog.className = 'container-builder cb-list-dialog';
  dialog.setAttribute('aria-labelledby','cbListTitle');
  dialog.innerHTML = `
    <form class="cb-list-form">
      <header class="cb-list-heading">
        <h2 id="cbListTitle">${say('Choose bundle quantities','Bandıl adetlerini seçin')}</h2>
        <p>${say('Bundle quantities are packing estimates. Review the slabs and shipment weight before adding them to a plan.','Bandıl adetleri tahminidir. Plana eklemeden önce plaka sayısını ve sevkiyat ağırlığını kontrol edin.')}</p>
      </header>
      <div class="cb-list-body">
        <fieldset id="cbListDestination" class="cb-list-options" hidden>
          <legend>${say('Container plan','Konteyner planı')}</legend>
          <label><input type="radio" name="cbListTarget" value="existing" checked> ${say('Add to my saved plan','Kayıtlı planıma ekle')}</label>
          <label><input type="radio" name="cbListTarget" value="separate"> ${say('Start a separate plan','Ayrı plan oluştur')}</label>
          <p id="cbListDestinationNote"></p>
        </fieldset>
        <fieldset class="cb-list-options">
          <legend>${say('Bundle selection','Bandıl seçimi')}</legend>
          <label><input type="radio" name="cbListPreset" value="one" checked> ${say('One bundle from each lot','Her lottan bir bandıl')}</label>
          <label><input type="radio" name="cbListPreset" value="all"> ${say('Entire lots','Lotların tamamı')}</label>
          <label><input type="radio" name="cbListPreset" value="custom"> ${say('Custom bundle quantities','Adetleri kendim belirleyeceğim')}</label>
        </fieldset>
        <p id="cbListPresetNote" class="cb-list-note"></p>
        <div id="cbListLots"></div>
      </div>
      <div class="cb-list-footer">
        <div class="cb-list-summary" role="status">
          <strong id="cbListTotals"></strong>
          <p id="cbListPlacement"></p>
          <p id="cbListFit"></p>
        </div>
        <label id="cbListReview" hidden><input type="checkbox" required aria-describedby="cbListFit"><span></span></label>
        <p id="cbListError" role="alert"></p>
        <div class="cb-list-buttons">
          <button id="cbListCancel" type="button" class="cb-secondary">${say('Cancel','İptal')}</button>
          <button id="cbListConfirm" type="submit" class="cb-primary"></button>
        </div>
      </div>
    </form>`;
  document.body.append(dialog);
  const $ = id => document.getElementById(id);
  const form = dialog.querySelector('form');
  const rows = $('cbListLots');
  let getRecords, records, ids, rawDraft, saved, existing, products, prepared;
  let target, preset, worker, fallbackTimer;
  let amounts = new Map();
  const otherUse = new Set();

  function readDraft() {
    try { return localStorage.getItem(core.draftKey); }
    catch { return null; }
  }

  function base() {
    return target === 'existing' ? saved : core.restoreDraft();
  }

  function available(id) {
    return selection.remaining(base(),id,products.get(id));
  }

  function takeBaseline() {
    rawDraft = readDraft();
    saved = core.restoreDraft(rawDraft);
    existing = selection.hasDraft(saved);
    records = getRecords();
    products = core.indexLots(records);
    for(const [id,lot] of products)lot.listNeeds=LucraNeeds.list(id);
  }

  function measured(total, missing, bundles, unit, approximate = false) {
    if (missing === bundles) return unit === 'kg' ? say('Weight unavailable','Ağırlık bilinmiyor') : say('Area unavailable','Alan bilinmiyor');
    return `${approximate?LucraReview.say('Est. shipping weight ','Tahmini sevkiyat ağırlığı '):''}${number.format(unit==='kg'?Math.round(total):total)} ${unit}${missing?say(' (known only)',' (yalnızca bilinenler)'):''}`;
  }

  function showResult(result, valid) {
    prepared = result;
    const totals = prepared?.totals;
    $('cbListTotals').textContent = totals?.bundles ? [
      plural(totals.bundles,'estimated bundle'), plural(totals.slabs,'slab'),
      measured(LucraUnits.areaValue(totals.area),totals.missingArea,totals.bundles,LucraUnits.area),
      measured(totals.weight,totals.missingWeight,totals.bundles,'kg',true),
    ].join(' · ') : say('No bundles selected','Bandıl seçilmedi');
    const pending = totals ? totals.bundles - prepared.packed : 0;
    $('cbListPlacement').textContent = prepared?.lotLimitExceeded ? say('A plan can contain up to 100 lots. Choose fewer lots or start a separate plan.','Bir plana en fazla 100 lot eklenebilir. Daha az lot seçin veya ayrı bir plan oluşturun.')
      : !valid ? say('Enter a whole bundle quantity within the available amount for each lot.','Her lot için stok sınırını aşmayan tam sayıda bandıl girin.')
      : totals?.bundles ? [
        say(`${plural(prepared.packed,'bundle')} placed in the preview`,`Önizlemeye ${prepared.packed} bandıl yerleştirildi`),
        !totals.missingWeight && window.LucraContainerDisplay.frameNote(totals.bundles),
        pending ? say(`${plural(pending,'bundle')} still ${pending===1?'needs':'need'} review or space`,`${pending} bandıl için kontrol veya ek alan gerekiyor`) : '',
      ].filter(Boolean).join(' · ') : '';
    for(const row of rows.children){
      const id=row.dataset.lot;
      const item=prepared?.state?.lots.find(l=>l.id===id);
      const lot=products.get(id);
      const blocked=prepared?.blocked?.find(r=>r.id===id);
      const units=prepared?.shipment?.selected.get(id)?.filter(u=>prepared.entering.includes(id+':'+u.number));
      const main=units?.filter(u=>!core.isOtherUse(item,u.number));
      const separate=(units||[]).reduce((sum,u)=>sum+(core.isOtherUse(item,u.number)?u.slabs:0),0);
      const action=row.querySelector('[data-other-use]');
      action.hidden=!blocked && !separate;
      action.textContent=separate?LucraReview.say('Undo separate use','Ayrı kullanımı geri al'):LucraReview.say('Add for another use','Başka bir kullanım için ekle');
      const details=(!separate || main.length) && LucraNeeds.report(lot,item?item.needs:lot?.listNeeds,main);
      row.querySelector('[data-needs]').textContent=[LucraReview.basis(units,true),details,separate && separate+LucraReview.say(' slabs for another use',' plaka başka kullanım için'),
        blocked && blocked.slabs+LucraReview.say(' slabs excluded · request alternatives',' plaka hariç · alternatif iste'),
        prepared?.review?.some(u=>u.lotId===id) && LucraReview.weight(lot)].filter(Boolean).join(' · ');
    }
    const check=$('cbListReview'),box=check.querySelector('input');
    check.hidden=box.disabled=!(prepared?.review?.length || prepared?.blocked?.length);
    box.checked=false;
    // Use the same placed load as the builder and quote. The lot-level fit above
    // cannot tell us which physical bundles contain the qualifying slabs.
    const facts=prepared?.review?.length && core.loadFacts(prepared.state,prepared.shipment,products);
    $('cbListFit').textContent=facts?.placed && facts.placed!==facts.unrestricted ?
      (target==='existing'?LucraReview.say('Updated plan · ','Güncel plan · '):'')+LucraReview.totals(facts) : '';
    check.querySelector('span').textContent=[
      prepared?.review?.length && LucraReview.say('Include provisional bundles to continue','Devam etmek için geçici bandılları dahil et'),
      prepared?.blocked?.length && LucraReview.say('Request alternatives for excluded slabs without loading them','Yük dışı plakalar için alternatif iste')
    ].filter(Boolean).join(' · ');
    updateConfirmation();
  }

  function updateConfirmation(){
    const hasSelection=prepared?.totals?.bundles || prepared?.blocked?.length;
    const consent=$('cbListReview').querySelector('input');
    $('cbListConfirm').disabled=!hasSelection || (!consent.disabled && !consent.checked);
  }
  $('cbListReview').addEventListener('change',updateConfirmation);

  function stopCalculation() {
    worker?.terminate();
    worker = null;
    clearTimeout(fallbackTimer);
  }

  function calculate(valid) {
    stopCalculation();
    if (!valid) {
      showResult(null,false);
      return;
    }
    const state = base();
    const selected = [...amounts.values()].reduce((sum,count) => sum + count,0);
    const alreadySelected = state.lots.reduce((sum,lot) => sum + (lot.qty ?? products.get(lot.id)?.units.length ?? 0),0);
    const runLocally = () => showResult(selection.preview(state,products,amounts,otherUse),true);
    if (!selected || selected + alreadySelected <= 32) {
      runLocally();
      return;
    }

    // Large selections can require many packing passes. Keep the picker interactive.
    prepared = null;
    $('cbListTotals').textContent = say('Calculating shipment preview…','Sevkiyat hesaplanıyor…');
    $('cbListPlacement').textContent = '';
    $('cbListFit').textContent = '';
    $('cbListReview').hidden = true;
    $('cbListConfirm').disabled = true;
    if (typeof Worker === 'function' && location.protocol !== 'file:') {
      try {
        const calculation = new Worker('ui/container-selection-worker.js?v=c0115a3d6635');
        worker = calculation;
        calculation.addEventListener('message',event => {
          if (worker !== calculation) return;
          stopCalculation();
          showResult(event.data,true);
        });
        calculation.addEventListener('error',event => {
          event.preventDefault();
          if (worker !== calculation) return;
          stopCalculation();
          fallbackTimer = setTimeout(runLocally,0);
        });
        const lots = new Map([...products].map(([id,{ units,reserved,sold,inProduction,upcoming,example,code,lines,pcs,sqm,thicknessMm,listNeeds }]) => [id,{ units,reserved,sold,inProduction,upcoming,example,code,lines,pcs,sqm,thicknessMm,listNeeds }]));
        calculation.postMessage({ base:state,lots,amounts,otherUse });
        return;
      } catch { stopCalculation(); }
    }
    fallbackTimer = setTimeout(runLocally,0);
  }

  function update() {
    const separate = existing && target === 'separate';
    $('cbListDestination').hidden = !existing;
    $('cbListDestinationNote').textContent = separate
      ? say('Your saved plan stays on this device. Copy the separate plan’s link to keep it.','Kayıtlı planınız bu cihazda kalır. Ayrı planı saklamak için bağlantısını kopyalayın.')
      : say('These quantities add to the bundles already in your saved plan. Existing partial bundles retain their adjustments.','Seçtiğiniz adetler kayıtlı planınıza eklenir. Kısmi bandıl ayarlarınız korunur.');
    $('cbListPresetNote').textContent = preset === 'all'
      ? say('Selects every remaining estimated bundle from eligible lots.','Uygun lotlardaki kalan tüm tahmini bandılları seçer.')
      : say('Reserved lots can be reviewed individually in Container Builder.','Rezerve lotları konteyner planında tek tek inceleyebilirsiniz.');
    const inputs = [...rows.querySelectorAll('input')];
    for (const input of inputs) {
      const value = Number(input.value);
      const max = Number(input.max);
      const row = input.closest('.cb-list-lot');
      row.querySelector('[data-bundle-step="-1"]').disabled = !value;
      row.querySelector('[data-bundle-step="1"]').disabled = value >= max;
    }
    $('cbListConfirm').textContent = separate ? say('Open separate plan','Ayrı planı aç') : target === 'existing' ? say('Add to saved plan','Kayıtlı plana ekle') : say('Start container plan','Planı oluştur');
    calculate(inputs.every(input => input.validity.valid));
  }

  function refreshRows() {
    otherUse.clear();
    form.elements.cbListTarget.value = target === 'existing' ? 'existing' : 'separate';
    form.elements.cbListPreset.value = preset;
    rows.innerHTML = ids.map(id => {
      const lot = products.get(id);
      const record = lot || records.find(product => productKey(product) === id);
      const name = escape(lotLabel(record));
      const max = available(id);
      const inPlan = target === 'existing' && lot ? core.quantity(saved,id,lot) : 0;
      const reason = record?.sold ? say('Sold · awaiting loading','Satıldı · yükleme bekliyor')
        : record?.inProduction ? say('In production · ask Lucra about timing','Üretimde · teslim süresini Lucra’ya sorun')
        : record?.upcoming ? say('Upcoming · ask Lucra about availability','Yakında · stok durumunu Lucra’ya sorun')
        : record?.reserved ? say('Reserved · review availability in Container Builder','Rezerve · stok durumunu konteyner planında kontrol edin')
        : !lot?.units.length ? say('Bundle estimate unavailable','Bandıl sayısı tahmin edilemiyor')
        : say(`${plural(max,'estimated bundle')} available to add${inPlan ? ` · ${plural(inPlan,'bundle')} already selected` : ''}`,`Tahmini ${max} bandıl eklenebilir${inPlan ? ` · ${inPlan} bandıl zaten seçili` : ''}`);
      const value = preset === 'one' ? Math.min(1,max) : preset === 'all' ? max : Math.min(amounts.get(id) || 0,max);
      amounts.set(id,value);
      return `<div class="cb-list-lot" data-lot="${escape(id)}">
        <span><strong>${name}</strong><small>${escape(reason)}</small><small data-needs></small>
          <button type="button" class="cb-link" data-other-use hidden></button></span>
        ${max ? `<div class="cb-list-stepper">
          <button type="button" aria-label="${say(`Remove one bundle from ${name}`,`Bir bandıl çıkar · ${name}`)}" data-bundle-step="-1">−</button>
          <input type="number" min="0" max="${max}" step="1" value="${value}" inputmode="numeric" required aria-label="${say(`Estimated bundles to add · ${name}`,`Eklenecek tahmini bandıl sayısı · ${name}`)}">
          <button type="button" aria-label="${say(`Add one more bundle of ${name}`,`Bir bandıl daha ekle · ${name}`)}" data-bundle-step="1">+</button>
        </div>` : ''}
      </div>`;
    }).join('');
    update();
  }

  function open(readRecords, selectedIds) {
    getRecords = readRecords;
    if (!getRecords() || !selectedIds.length) return;
    ids = [...new Set(selectedIds)];
    takeBaseline();
    target = existing ? 'existing' : 'new';
    preset = 'one';
    amounts = new Map();
    $('cbListError').textContent = '';
    refreshRows();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.cb-list-body').scrollTop = 0;
  }

  form.addEventListener('change',event => {
    if (event.target.name === 'cbListTarget') target = event.target.value;
    else if (event.target.name === 'cbListPreset') preset = event.target.value;
    else return;
    $('cbListError').textContent = '';
    refreshRows();
  });
  function setAmount(input) {
    otherUse.delete(input.closest('[data-lot]').dataset.lot);
    if (input.validity.valid) amounts.set(input.closest('[data-lot]').dataset.lot,Number(input.value));
    preset = 'custom';
    form.elements.cbListPreset.value = preset;
    $('cbListError').textContent = '';
    update();
  }
  rows.addEventListener('input',event => { if (event.target.matches('input')) setAmount(event.target); });
  rows.addEventListener('click',event => {
    const use=event.target.closest('[data-other-use]');
    if(use){
      const id=use.closest('[data-lot]').dataset.lot;
      if(otherUse.has(id))otherUse.delete(id);else otherUse.add(id);
      update();
      return;
    }
    const button = event.target.closest('[data-bundle-step]');
    if (!button) return;
    const input = button.parentElement.querySelector('input');
    const current = Math.min(Number(input.max),Math.max(0,Math.trunc(Number(input.value) || 0)));
    input.value = String(Math.min(Number(input.max),Math.max(0,current + Number(button.dataset.bundleStep))));
    setAmount(input);
    if (button.disabled) input.focus({ preventScroll:true });
  });
  $('cbListCancel').addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => { if (!dialog.open) stopCalculation(); });
  form.addEventListener('submit',event => {
    event.preventDefault();
    if ((!prepared?.totals?.bundles && !prepared?.blocked?.length) || !form.checkValidity()) return;
    if (readDraft() !== rawDraft || records !== getRecords()) {
      const wasExisting = existing;
      takeBaseline();
      if (!existing) target = 'new';
      else if (!wasExisting) target = 'existing';
      refreshRows();
      $('cbListError').textContent = say('The saved plan or inventory changed. Review the updated quantities before continuing.','Kayıtlı plan veya stok değişti. Devam etmeden önce güncel miktarları kontrol edin.');
      return;
    }
    for(const row of prepared.blocked||[])core.addEnquiry(prepared.state,row.id,row.slabs,row.needs);
    dialog.close();
    window.LucraContainerCart.openBuilder([], { prepared:{ ...prepared, separate:existing && target === 'separate' } });
  });
  window.LucraContainerList = { open };
})();
