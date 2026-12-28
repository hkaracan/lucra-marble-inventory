/* A proposal is private to this dialog until the buyer accepts it. */
(() => {
  const {say}=window.LucraReview;
  const {escape:esc,lotLabel,decimalInput,decimalText}=window.LucraContainerDisplay;
  const core=window.LucraContainerCore;
  const dialog=document.createElement('dialog');
  dialog.id='cbPreview';
  dialog.className='container-builder';
  dialog.setAttribute('aria-labelledby','cbPreviewTitle');
  document.body.append(dialog);
  const kg=value=>Math.round(value).toLocaleString(language==='tr'?'tr-TR':'en-GB')+' kg';
  const describe=lot=>({family:LucraMaterials.family(lot),finish:finishLabels(lot).join(' / ')});
  const $=id=>dialog.querySelector('#'+id);

  function open({state,shipment,active,products,allowed,saved,split,needsFor,savedOnly,commit,origin,inspect}) {
    const plan=shipment.plans[active];
    const eligible=allowed.filter(id=>{
      const lot=products.get(id);
      return !core.enquiryOnly(lot) && !lot.reserved && lot.units.length;
    }).sort((a,b)=>lotLabel(products.get(a)).localeCompare(lotLabel(products.get(b)),language));
    const defaultId=[origin,plan.units[0]?.lotId,...saved,...eligible].find(id=>eligible.includes(id));
    const starting=needsFor(defaultId)||[];
    const label=say('Container ','Konteyner ')+(active+1)+' · '+plan.config.type+' ft';
    dialog.innerHTML=`
      <div class="cp-head"><div><small>${label}</small>
        <h2 id="cbPreviewTitle">${split?say('Combine lots','Lotları birleştir'):say('Fill container','Konteyneri doldur')}</h2></div>
        <button type="button" id="cpClose" aria-label="${say('Close preview','Önizlemeyi kapat')}">×</button></div>
      <div class="cp-body">
        <div class="cp-fields">
        ${split?`<label>${say('Start with','İlk lot')}<select id="cpBase">${eligible.map(id=>`<option value="${esc(id)}" ${defaultId===id?'selected':''}>${esc(lotLabel(products.get(id)))}</option>`).join('')}</select></label>
          <div class="cp-counts"><label>${say('Slabs to add','Eklenecek plaka')}<input type="number" id="cpTarget" min="1" max="10000" required inputmode="numeric" value="${starting[2]||20}"></label>
          <label>${LucraUnits.units(say('Min length, cm','Min. boy, cm'))}<input id="cpLength" type="text" inputmode="decimal" placeholder="—" value="${decimalText(LucraUnits.initial(starting[0],0))}"></label>
          <label>${LucraUnits.units(say('Min width, cm','Min. en, cm'))}<input id="cpWidth" type="text" inputmode="decimal" placeholder="—" value="${decimalText(LucraUnits.initial(starting[1],1))}"></label></div>`
        :`<label>${say('Choose from','Kaynak')}<select id="cpScope">
          <option value="all">${say('All available lots','Stoktaki tüm lotlar')}</option>
          <option value="selected">${say('Lots already in the plan','Plandaki lotlar')}</option>
          <option value="saved" ${savedOnly?'selected':''}>${say('My List','Listem')}</option>
        </select></label>`}
        </div>
        <div id="cpResult" aria-live="polite"></div>
      </div>
      <div class="cp-foot">
        <label id="cpConsent" hidden><input type="checkbox" id="cpMix">${say('I accept different blocks. Tone and finish may vary.','Farklı blokları kabul ediyorum. Ton ve yüzey değişebilir.')}</label>
        <div><button class="cb-action" id="cpCancel">${say('Cancel','Vazgeç')}</button>
        <button class="cb-action cb-dark" id="cpApply" disabled>${say('Add to plan','Plana ekle')}</button></div>
      </div>`;
    const loaded=plan.units.reduce((sum,u)=>sum+u.slabs,0);
    // Use the same eligibility rules as the quote, scoped to this container.
    function projectedFit(draft,container) {
      const facts=core.loadFacts(draft,{used:[container],unplaced:[]},products);
      if(facts.placed===facts.unrestricted)return '';
      const warning=facts.unknown || facts.alternatives;
      const summary=LucraReview.totals(facts);
      return `<p class="${warning?'cp-warning':'cp-hint'} cp-fit">${esc(summary)}</p>`;
    }
    let result,usedTotal=false;
    const mix=$('cpMix'),apply=$('cpApply'),consent=$('cpConsent'),out=$('cpResult');
    function enable(){apply.disabled=!result?.additions.length || !consent.hidden && !mix.checked;}
    function update() {
      mix.checked=false;
      consent.hidden=true;
      result=null;
      enable();
      const dimensions=split?[$('cpLength'),$('cpWidth')].map((field,i)=>LucraUnits.edit(decimalInput(field,0,LucraUnits.lengthValue(1000)),starting[i],i)):null;
      if(dialog.querySelector('input:invalid')){
        out.textContent=say('Use a whole slab count from 1 to 10,000 and valid dimensions.','1–10.000 arasında tam sayı ve geçerli ölçüler girin.');
        return;
      }
      const target=split?Number($('cpTarget').value):null;
      const base=split?$('cpBase').value:plan.units[0]?.lotId;
      const source=split?'all':$('cpScope').value;
      const ids=eligible.filter(id=>source==='all' || (source==='saved'?saved.has(id):state.lots.some(item=>item.id===id)));
      const request=split?LucraSizing.requirements([...dimensions,null,null,...starting.slice(4)]):null;
      const needed=id=>needsFor(id)||needsFor(base);
      result=LucraContainerProposals.preview({state,shipment,active,products,ids,base,target,request,needsFor:needed,describe});
      const why=split?say('Starts with the chosen block. Other stones of the same type may be included.','Seçilen bloktan başlar. Aynı türde başka taşlar da önerilebilir.'):
        say('Uses whole bundles and keeps existing placements. Only available stock is considered.','Mevcut yerleşimi korur ve yalnızca stoktaki tam bandılları kullanır.');
      const conditions=split?request:needsFor(base);
      const intro=`<p class="cp-hint">${why}${conditions?' '+esc(LucraSizing.describe(conditions,language==='tr')):''}</p>`;
      if(!result.additions.length){
        const min=core.packing.minBundleSlabs;
        const reasons={
          minimum:say('This planner needs at least '+min+' slabs per bundle. Ask Sales about smaller quantities.','Bu planda bandıl başına en az '+min+' plaka gerekir. Daha azı için satış ekibine danışın.'),
          stock:say('No suitable bundles. Try another lot or adjust the requirements.','Uygun bandıl yok. Başka bir lot veya ölçü deneyin.'),
          pending:say('Review unplaced bundles in the plan first.','Önce yerleşmeyen bandılları kontrol edin.'),
          limit:say('This plan has reached its request limit.','Plan istek sınırına ulaştı.'),
          capacity:say('No suitable bundle fits the remaining space and payload. Check equipment or add a container.','Kalan alan ve yük sınırına uygun bandıl yok. Ekipmanı kontrol edin veya konteyner ekleyin.')
        };
        out.innerHTML=intro+projectedFit(state,plan)+`<p class="cp-warning">${split?target+say(' unfilled. ',' eksik. '):''}${reasons[result.reason]}</p>`;
        return;
      }
      const next=result.shipment.plans[active];
      const lots=new Map();
      const pending=core.splitFacts(state,shipment,products).reduce((n,g)=>n+g.unverified+g.unfilled,0);
      const enquiries=(state.enquiries||[]).reduce((n,e)=>n+e.slabs,0);
      for(const {id,unit,cut,needs} of result.additions) {
        if(!lots.has(id))lots.set(id,{slabs:0,count:0,cut:false,needs});
        const row=lots.get(id);
        row.count++;row.slabs+=unit.slabs;row.cut||=cut||unit.repack;
      }
      consent.hidden=new Set([...lots.keys(),...(base?[base]:[])]).size<2;
      const percent=n=>say(Math.round(n*100)+'%','%'+Math.round(n*100));
      const capacity=p=>p.spec.bundleSpaces?p.units.length+'/'+p.spec.bundleSpaces:percent(p.layout.fill);
      const free=next.spec.bundleSpaces-next.units.length;
      const remaining=next.spec.bundleSpaces?free+say(free===1?' space left':' spaces left',' boş alan'):
        percent(1-next.layout.fill)+say(' floor free',' boş taban alanı');
      const unavailable=split && !lots.has(base);
      const commonStone=split && loaded && plan.units.every(unit=>{
        const lot=products.get(unit.lotId);
        return !lot.reserved && describe(lot).family===describe(products.get(base)).family &&
          core.decision(lot,request,unit).matching===unit.slabs;
      });
      const canSubtract=commonStone && !usedTotal && target-loaded>=core.packing.minBundleSlabs;
      const arithmetic=loaded?say(
        loaded+' already planned + '+result.slabs+' to add = '+(loaded+result.slabs)+' slabs in Container '+(active+1),
        loaded+' planda + '+result.slabs+' eklenecek = Konteyner '+(active+1)+' için '+(loaded+result.slabs)+' plaka'
      ):'';
      const metric=(name,before,after,note)=>`<div><span>${name}</span><strong>${before} → ${after}</strong><small>${note}</small></div>`;
      out.innerHTML=intro+`
        <div class="cp-metrics">
        ${metric(say('Estimated load','Tahmini yük'),kg(plan.kg),kg(next.kg),kg(Math.max(0,next.limit-next.kg))+say(' left',' kaldı'))}
        ${metric(plan.spec.bundleSpaces?say('Bundle spaces','Bandıl alanları'):say('Floor used','Taban kullanımı'),capacity(plan),capacity(next),remaining)}
        </div>
        <h3>${split?result.slabs+' / '+target+say(' slabs planned',' plaka planlandı'):'+'+result.slabs+say(' slabs',' plaka')+' · '+result.additions.length+say(' bundles',' bandıl')}</h3>
        ${arithmetic?`<div class="cp-sum">${arithmetic}${canSubtract?`<button type="button" id="cpTotal">${say('Make it '+target+' total','Toplam '+target+' plaka olsun')}</button>`:''}</div>`:''}
        ${projectedFit(result.state,next)}
        ${pending || enquiries?`<p class="cp-warning">${say('Separate requests remain open','Diğer talepler açık kalır')} · ${pending+say(' unfilled or unverified',' eksik veya teyitsiz')} · ${enquiries+say(' requested as alternatives',' alternatif talebi')}</p>`:''}
        ${unavailable?`<p class="cp-warning">${say('The starting block has no usable bundle here. Review the alternatives below.','İlk bloktan uygun bandıl yok. Aşağıdaki alternatifleri inceleyin.')}</p>`:''}
        ${result.unfilled?`<p class="cp-warning">${result.unfilled+say(' slabs unfilled. Remaining demand stays separate from the load.',' plaka eksik. Kalan talep yükten ayrı tutulur.')}</p>`:''}
        ${[...lots].map(([id,row])=>{
          const lot=products.get(id),image=productThumbnailImage(lot);
          const tone=lot.baseColour?visualTagLabel(lot.baseColour):say('Tone to confirm','Ton teyit edilmeli');
          const finish=describe(lot).finish||say('Finish to confirm','Yüzey teyit edilmeli');
          const size=LucraSizing.averageSize(lot);
          const prefers=base && products.has(base) && describe(products.get(base)).family;
          const reason=!split && (plan.units.some(unit=>unit.lotId===id)?say('Same block','Aynı blok'):
            prefers && prefers===describe(lot).family?say('Same stone','Aynı taş'):say('Fits the available space','Boş alana uygun'));
          const specs=[reason,tone,finish,size&&!size.partial && LucraUnits.average(size.height,size.width)+say(' avg.',' ort.'),
            row.cut&&say('Repacking required','Yeniden paketlenmeli'),!split && row.needs && LucraSizing.describe(row.needs,language==='tr')].filter(Boolean);
          const photos=image?`<button type="button" data-inspect="${esc(id)}" aria-label="${esc(say('View photos of ','Fotoğrafları gör · ')+lotLabel(lot))}">${say('View photos','Fotoğraflar')}</button>`:'';
          return `<div class="cp-line">${image?.thumbSrc?`<img alt="" src="${esc(image.thumbSrc)}">`:''}<div><b>${esc(lotLabel(lot))}</b><small>${esc(specs.join(' · '))}</small></div><div class="cp-amount"><strong>+${row.slabs} ${say('slabs','plaka')}</strong>${photos}</div></div>`;
        }).join('')}
        ${!split && free>0?`<p class="cp-hint">${say('Open spaces depend on bundle dimensions and remaining weight.','Boş alanlar bandıl ölçülerine ve kalan yük kapasitesine bağlıdır.')}</p>`:''}
        <p class="cp-hint">${say('Estimates only. Sales must confirm stock, packing and color. Nothing is reserved.','Tahmini plandır. Stok, paketleme ve renk satış ekibince teyit edilmelidir. Rezervasyon yapılmaz.')}</p>`;
      enable();
    }
    out.onclick=event=>{
      const photo=event.target.closest('[data-inspect]');
      if(photo)inspect(photo.dataset.inspect);
      if(event.target.id==='cpTotal'){
        $('cpTarget').value=Number($('cpTarget').value)-loaded;
        usedTotal=true;
        update();
        $('cpTarget').focus({preventScroll:true});
      }
    };
    dialog.querySelector('.cp-fields').oninput=()=>{usedTotal=false;update();};
    mix.onchange=enable;
    $('cpCancel').onclick=$('cpClose').onclick=()=>dialog.close();
    apply.onclick=()=>{
      if(apply.disabled)return;
      apply.disabled=true;
      if(!commit(result)) {
        out.textContent=say('Plan changed. Close this preview and try again.','Plan değişti. Önizlemeyi kapatıp tekrar deneyin.');
        return;
      }
      dialog.close();
      document.getElementById('cbUndo').focus();
      document.getElementById('cbWorkspace').scrollTop=0;
    };
    update();
    dialog.showModal();
    dialog.querySelector('.cp-body').scrollTop=0;
  }
  dialog.addEventListener('error',e=>{if(e.target.matches?.('img'))e.target.remove();},true);
  dialog.onclose=()=>{if(!dialog.open)dialog.replaceChildren()};
  window.LucraContainerPreview={open};
})();
