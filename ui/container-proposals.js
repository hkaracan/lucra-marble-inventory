/* Read-only previews. Allocate only unused source bundles, then replay through
   the regular planner to verify the exact existing and proposed placements. */
(function(root){
  const node=typeof module==='object' && module.exports;
  const core=node?require('./container-core.js'):root.LucraContainerCore;
  const sizing=node?require('./sizing.js'):root.LucraSizing;
  const total=(rows,key)=>rows.reduce((n,row)=>n+row[key],0);
  const equal=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);

  function preview({state,shipment,products,active=0,ids,base,target,request,needsFor=()=>null,describe=lot=>({family:lot.name,finish:lot.finish})}) {
    const plan=shipment.plans[active],split=target!=null;
    const empty=reason=>({reason,additions:[],unfilled:split?target:0});
    if(!plan || shipment.unplaced.length)return empty('pending');
    if(split && (!Number.isInteger(target) || target<1 || target>10000 || (state.splits?.length||0)>=100))return empty('limit');
    if(split && target<core.packing.minBundleSlabs)return empty('minimum');
    const allowed=new Set(ids||products.keys());
    const reference=products.get(base);
    if(split && (!allowed.has(base) || !reference || reference.reserved || core.enquiryOnly(reference)))return empty('stock');
    const initial=reference && describe(reference);
    const selected=new Map(state.lots.map(item=>[item.id,item]));
    const rows=[];
    for(const id of allowed) {
      const lot=products.get(id),item=selected.get(id);
      if(!lot || lot.reserved || core.enquiryOnly(lot) || !Number.isInteger(lot.pcs) || lot.pcs<1)continue;
      if(split && lot.materialCategory!==reference.materialCategory)continue;
      if(!item && state.lots.length>=100)continue;
      const expected=sizing.requirements(split?request:needsFor(id));
      // Existing quantities are separate from an additional request. Keep the
      // original lot requirements and source numbering even for a split.
      const needs=item?item.needs:expected;
      if(split && item) {
        const other=needs?.slice();
        if(other)other[2]=other[3]=null;
        if(!equal(sizing.requirements(other),expected))continue;
      }
      if(!sizing.sizeMatch(lot,1,1).complete)continue;
      const info=describe(lot);
      let priority=item?1:0;
      if(reference)priority=(id===base?32:0)+(initial.family && initial.family===info.family?12:0)+
        (reference.baseColour && reference.baseColour===lot.baseColour?5:0)+
        (initial.finish && initial.finish===info.finish?2:0)+(item?1:0);
      const pool=shipment.available.get(id)??core.sources(lot,needs);
      for(const [i,unit] of pool.entries()) {
        const facts=core.decision(lot,needs,unit);
        if(facts.stock!=='available' || facts.modelMismatch || facts.matching!==unit.slabs ||
           facts.rank && !['repack','excluded'].includes(facts.reason) ||
           !unit.length || !(unit.kg>0) || unit.slabs<core.packing.minBundleSlabs)continue;
        rows.push({id,needs,priority,unit,source:unit.source??i+1});
      }
    }
    if(!rows.length)return empty('stock');

    // Bound geometry work even for a large snapshot. Equal geometries reuse
    // suggestionCheck's cache for one immutable load at a time.
    function attempt(lightFirst) {
      const sorted=rows.slice().sort((a,b)=>
        (split||!lightFirst?b.priority-a.priority:0) ||
        (lightFirst?a.unit.kg-b.unit.kg:b.unit.slabs-a.unit.slabs) ||
        b.priority-a.priority || a.id.localeCompare(b.id,'en') || a.source-b.source);
      const added=[],used=new Set(selected.keys());
      let left=target,checks=0,trial={...plan,units:[...plan.units]},fits=core.suggestionCheck(trial);
      for(const row of sorted) {
        if(added.length>=32 || checks>=320 || (split && left<core.packing.minBundleSlabs))break;
        if(!used.has(row.id) && used.size>=100)continue;
        let unit=row.unit;
        if(split) {
          const min=core.packing.minBundleSlabs;
          let size=Math.min(left,unit.slabs);
          // Avoid stranding one or two slabs when two legal groups can fit.
          if(left>size && left-size<min && left>=2*min && !lightFirst)size=left-min;
          for(;size>=min;size--){
            unit=size===row.unit.slabs?row.unit:core.resizeBundle(row.unit,size);
            if(unit && ++checks<=320 && !unit.tooSmall && fits(unit))break;
            unit=null;
          }
          if(!unit)continue;
        } else {
          checks++;
          if(!fits(unit))continue;
        }
        added.push({...row,unit,cut:unit.slabs!==row.unit.slabs});
        used.add(row.id);
        if(split)left-=unit.slabs;
        trial.units.push(unit);
        trial.kg+=unit.kg;
        fits=core.suggestionCheck(trial);
        if(trial.spec.bundleSpaces && trial.units.length>=trial.spec.bundleSpaces)break;
      }
      return added;
    }
    const choices=[attempt(false),attempt(true)].sort((a,b)=>
      total(b.map(r=>r.unit),'slabs')-total(a.map(r=>r.unit),'slabs') ||
      a.filter(r=>r.cut).length-b.filter(r=>r.cut).length ||
      new Set(a.map(r=>r.id)).size-new Set(b.map(r=>r.id)).size);
    const additions=choices[0];
    if(!additions.length)return empty('capacity');
    const draft=structuredClone(state);
    core.rememberPlacements(draft,shipment.plans);
    const parts=[];
    for(const {id,unit,source,cut,needs} of additions){
      const lot=products.get(id);
      const number=core.quantity(draft,id,lot)+1;
      if(!core.setQuantity(draft,id,lot,number,false,needs))return empty('pending');
      const item=draft.lots.find(row=>row.id===id);
      if(cut)(item.adjustments??=[]).push({slot:number,source,slabs:unit.slabs});
      draft.placements.push({lotId:id,number,source,container:active});
      parts.push({id,number,source,slabs:unit.slabs});
    }
    if(split)(draft.splits??=[]).push({target,parts});
    const next=core.planShipment(draft,products);
    if(next.unplaced.length || draft.placements.some(p=>!next.plans[p.container].units.some(u=>
      u.lotId===p.lotId && u.number===p.number && u.source===p.source)))return empty('pending');
    const newLoad=next.plans[active];
    if(parts.some(part=>!newLoad.units.some(u=>u.lotId===part.id && u.number===part.number && u.slabs===part.slabs)))return empty('pending');
    const slabs=total(parts,'slabs');
    return {state:draft,shipment:next,additions,slabs,unfilled:split?target-slabs:0};
  }
  if(node)module.exports={preview};
  else root.LucraContainerProposals={preview};
})(globalThis);
