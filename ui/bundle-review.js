/* Review a dry run. No storage, container or placement changes until acceptance. */
(() => {
  const core=window.LucraContainerCore;
  const {escape,lotLabel}=window.LucraContainerDisplay;
  const say=(en,tr)=>language==='tr'?tr:en;
  const size=needs=>LucraSizing.describe(needs,language==='tr');
  function reason(f){
    const label={
      zero:['No slabs meet the minimum size','Minimum ölçüye uygun plaka yok'],
      unit:['No matching slabs in this bundle','Bu bandılda uygun plaka yok'],
      fitArea:['Too little area meets the minimum size','Ölçüye uygun alan yetersiz'],
      unknownFitArea:['Confirm the area of fitting slabs','Uygun plaka alanını teyit edin'],
      area:['Lot area outside your range','Lot alanı aralık dışında'],
      count:['Slab count outside your range','Plaka adedi aralık dışında'],
      thickness:['Thickness differs','Kalınlık farklı'],
      unknownThickness:['Confirm thickness','Kalınlığı teyit edin'],
      measurements:['Dimensions need confirmation','Ölçüler teyit edilmeli'],
      membership:['Confirm bundle contents','Bandıl içeriğini teyit edin'],
      unknownArea:['Confirm lot area','Lot alanını teyit edin'],
      partial:['Partial match','Kısmen uygun'],
      smallArea:['Area rules out a full match','Alan tüm plakalar için yetersiz'],
      model:['Check weight model','Ağırlık hesabını kontrol edin'],
      excluded:['Packing limits exclude slabs','Paketleme sınırı bazı plakaları dışarıda bırakır'],
      repack:['Confirm packing','Paketleme teyidi gerekli']
    }[f.reason];
    return label?say(...label):'';
  }
  function summary(f){
    const count=f.needs && f.matching!=null && f.suitability!=='incompatible' ?
      (f.rank?say(f.matching+' of '+f.quantity+' estimated matches',f.quantity+' plakadan '+f.matching+' tahmini uygun'):
      say(f.matching+' of '+f.quantity+' meet requirements',f.quantity+' plakadan '+f.matching+' uygun')):'';
    return [count,reason(f)].filter(Boolean).join(' · ');
  }
  function totals(f){
    const other=f.otherUse && say(f.otherUse+' for another use',f.otherUse+' plaka başka kullanım için');
    const alternatives=f.alternatives && say(
      f.alternatives+' need alternatives (included in estimated weight)',
      f.alternatives+' plaka için alternatif gerekli (tahmini ağırlığa dahil)');
    if(f.unknown){
      const decisions=f.rows.flatMap(row=>row.facts).filter(item=>item.needs);
      const matched=decisions.filter(item=>item.matching>0).length;
      const pending=decisions.filter(item=>item.matching==null);
      const bundles=n=>n+(n===1?' bundle':' bundles');
      return [
        f.matched && say(f.matched+' estimated matches in '+bundles(matched),matched+' bandılda '+f.matched+' tahmini uygun plaka'),
        say('Sales must check '+f.unknown+' unverified '+(f.unknown===1?'slab':'slabs')+' in '+bundles(pending.length),
          pending.length+' bandıldaki '+f.unknown+' plaka için satış ekibinin teyidi gerekiyor'),
        pending.every(item=>item.reason==='membership') &&
          say('The lot measurements don’t show which slabs go in each bundle','Lot ölçüleri hangi plakanın hangi bandılda olduğunu göstermiyor'),
        alternatives,other,
        f.unrestricted && say(f.unrestricted+' unrestricted',f.unrestricted+' ölçü koşulsuz')
      ].filter(Boolean).join('. ')+'.';
    }
    return [say(f.placed+' slabs planned',f.placed+' plaka planlandı'),
      f.placed!==f.unrestricted+f.otherUse && say(f.matched+' estimated matches',f.matched+' tahmini uygun'),
      alternatives,other,
      f.unrestricted && f.placed!==f.unrestricted && say(f.unrestricted+' unrestricted',f.unrestricted+' ölçü koşulsuz')].filter(Boolean).join(' · ');
  }
  // Describe the sources actually selected, including mixed-use plans that
  // keep their original packing groups after a change of requirements.
  function basis(units,showCount=false){
    if(!units?.length)return '';
    const refs=[...new Set(units.map(u=>u.ref).filter(Boolean))];
    const n=units.reduce((sum,u)=>sum+u.slabs,0);
    const estimate=refs.length
      ? say('Size-based estimate · Packing group','Ölçüye göre tahmin · Paket grubu')+
        (refs.length===1?' '+refs[0]:say('s · ',' sayısı · ')+refs.length)
      : say('Whole-lot estimate. Size filters can change the slab count.','Lot geneli tahmini. Ölçü filtresi plaka adedini değiştirebilir.');
    return showCount?say('Est. '+n+' slabs','Tahmini '+n+' plaka')+' · '+estimate:estimate;
  }
  function weight(lot){
    const mm=core.packing.slabThicknessMm, actual=lot?.thicknessMm;
    const verified=Number.isFinite(actual) && actual>0;
    return [verified?LucraUnits.gauge(actual):say('Thickness to confirm','Kalınlık teyit edilmeli'),
      say('Weight estimated at '+LucraUnits.gauge(mm),'Ağırlık '+LucraUnits.gauge(mm)+' ile hesaplandı'),
      verified && actual!==mm && say('Verify before loading','Yüklemeden önce doğrulayın')].filter(Boolean).join(' · ');
  }
  // Evaluate the same allocation that will be committed. New containers are
  // created only on the copy. Preserve prior placements and adjusted sources.
  function propose(base,products,id,needs,active=0,grant=false){
    const state=structuredClone(base),lot=products.get(id);
    const before=core.quantity(state,id,lot);
    const current=state.lots.find(item=>item.id===id);
    if(current)needs=current.needs;
    const previous=core.planShipment(state,products);
    core.rememberPlacements(state,previous.plans);
    const pool=previous.available.get(id)??core.sources(lot,needs).slice(before);
    const empty=core.planShipment({containers:[core.nextContainerConfig(state)],lots:[]},products).plans[0];
    const choice=core.candidate(lot,needs,pool,previous.plans.map(core.suggestionCheck),active,
      state.containers.length<100 && core.suggestionCheck(empty));
    if(!core.setQuantity(state,id,lot,before+1,grant,needs))return null;
    if(choice.target<0 && needs)state.containers.push(core.nextContainerConfig(state));
    const preferred={lotId:id,first:before+1,container:choice.target<0?state.containers.length-1:choice.target};
    const entering=[id+':'+(before+1)];
    const shipment=core.planAfterBundleChange(state,products,{entering,preferred});
    const unit=shipment.selected.get(id)?.[before];
    if(!unit)return null;
    const target=shipment.plans.findIndex(plan=>plan.units.includes(unit));
    const placement=target<0?'none':target===active?'active':target>=base.containers.length?'new':'other';
    const facts=core.decision(lot,needs,unit,placement,target);
    return {state,shipment,entering,facts,unit,lot,id,needs};
  }
  function review({facts:f,lot,unit,state,id},canEdit=true){
    const conflict=f.suitability==='incompatible';
    const pending=f.placement==='none';
    const separate=conflict && !pending && (f.stock==='available' || f.stock==='reserved');
    const provisional=f.rank>0 || lot.reserved;
    if(!conflict && !provisional && (f.placement==='active' || !f.needs))return 'accept';
    if(lot.reserved && !f.rank && !f.needs)return 'accept'; // existing reserved confirmation
    const d=document.createElement('dialog');
    d.className='requirements-editor bundle-review';
    d.setAttribute('aria-labelledby','bundleReviewHeading');
    const heading=conflict?say('Doesn’t meet your requirements','Koşullarınıza uymuyor'):
      pending?say('Check placement','Yerleşimi kontrol edin'):say('Review bundle','Bandılı inceleyin');
    const target=pending?say('Pending space, excluded from load totals','Yer bekliyor, yüke dahil değil'):
      say('Container ','Konteyner ')+(f.target+1)+(f.placement==='new'?say(' (new)',' (yeni)'):'');
    const action=conflict?say('Find alternatives','Alternatif bul'):pending?say('Keep pending','Beklemede tut'):
      provisional?say('Add provisionally','Teyit için ekle'):say('Confirm placement','Yerleşimi onayla');
    d.innerHTML='<form method="dialog"><h2 id="bundleReviewHeading">'+heading+'</h2><strong>'+escape(lotLabel(lot))+'</strong>'+
      '<p class="bundle-condition'+(conflict?' bundle-conflict':'')+'">'+escape([size(f.needs),summary(f)].filter(Boolean).join(' · '))+'</p>'+
      '<p>'+escape([unit.slabs+say(' slabs',' plaka'),unit.sqm!=null && LucraUnits.areaValue(unit.sqm).toLocaleString(say('en-GB','tr-TR'),{minimumFractionDigits:2,maximumFractionDigits:2})+' '+LucraUnits.area,unit.kg!=null && Math.round(unit.kg).toLocaleString(say('en-GB','tr-TR'))+' kg',target].filter(Boolean).join(' · '))+'</p>'+
      '<small>'+escape(basis([unit])+' · '+weight(lot))+'</small>'+
      (separate?'<button value="other" aria-describedby="otherUseHint">'+say('Add for another use','Başka bir kullanım için ekle')+'</button>'+
        '<small id="otherUseHint">'+say('Includes this bundle in the load and quote. Your requirements stay the same. It won’t count as a match.',
        'Bandıl yüke ve teklife dahil edilir. Koşullarınız değişmez. Uygun plaka sayısına eklenmez.')+'</small>':'')+
      (canEdit && f.needs?'<button value="edit">'+say('Edit requirements','Koşulları düzenle')+'</button>':'')+
      (conflict?'<button value="enquire">'+say('Request a substitute without loading','Yüklemeden alternatif iste')+'</button>':'')+
      '<footer><button value="cancel" autofocus>'+say('Cancel','İptal')+'</button><button class="primary" value="'+(conflict?'find':'accept')+'">'+action+'</button></footer></form>';
    document.body.append(d);
    return new Promise(resolve=>{
      d.onclose=()=>{
        d.remove();
        if(separate && d.returnValue==='other'){
          const item=state.lots.find(i=>i.id===id);
          core.setOtherUse(item,[...(item.otherUse||[]),[unit.number,unit.source]]);
          resolve('accept');
        }else resolve(d.returnValue);
      };
      d.showModal();
    });
  }
  window.LucraReview={say,reason,summary,totals,basis,weight,propose,review};
})();
