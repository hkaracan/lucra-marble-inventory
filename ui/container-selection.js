(function (root) {
  const commonJs = typeof module !== 'undefined' && module.exports;
  const core = commonJs ? require('./container-core.js') : root.LucraContainerCore;

  function hasDraft(state) {
    const standard = core.standard();
    return state.lots.length > 0 || Boolean(state.enquiries?.length) || state.containers.length > 1 || Boolean(state.destination) ||
      Object.keys(standard).some(key => state.containers[0][key] !== standard[key]);
  }

  function remaining(state, id, lot) {
    const existing=state.lots.find(item=>item.id===id);
    return lot && !lot.reserved ? core.sources(lot,existing ? existing.needs : lot.listNeeds,existing?.packingSize).length - core.quantity(state,id,lot) : 0;
  }

  function summarize(units) {
    const result = { bundles:units.length, slabs:0, area:0, weight:0, missingArea:0, missingWeight:0 };
    for (const unit of units) {
      result.slabs += unit.slabs;
      if (Number.isFinite(unit.sqm)) result.area += unit.sqm;
      else result.missingArea++;
      if (Number.isFinite(unit.kg)) result.weight += unit.kg;
      else result.missingWeight++;
    }
    return result;
  }

  function preview(base, products, amounts, otherUse=new Set()) {
    const state = core.restoreDraft(JSON.stringify(base));
    const ids = new Set(state.lots.map(lot => lot.id));
    const changes = [];
    for (const [id, amount] of amounts) {
      if (!Number.isInteger(amount) || amount < 1) continue;
      const lot = products.get(id);
      const count = Math.min(amount,remaining(state,id,lot));
      if (!count) continue;
      ids.add(id);
      changes.push({ id, lot, count });
    }
    if (ids.size > 100) return { lotLimitExceeded:true };
    if (!changes.length) return { totals:summarize([]), packed:0 };

    // Preserve placements and adjustments before adding quantities to the copied draft.
    const previous = core.planShipment(state,products);
    core.rememberPlacements(state,previous.plans);
    const entering = new Set();
    for (const { id, lot, count } of changes) {
      const before = core.quantity(state,id,lot);
      core.setQuantity(state,id,lot,before + count,false,lot.listNeeds);
      for (let slot=before+1;slot<=before+count;slot++) entering.add(id + ':' + slot);
    }

    const shipment = core.planAfterBundleChange(state,products,{ entering:[...entering] });
    const isNew = unit => entering.has(unit.lotId + ':' + unit.number);
    const selected = [...shipment.selected.values()].flat().filter(isNew);
    // Re-run from the original draft when a requested prefix crosses a
    // conflicting source. Never leave an empty container or mutate the base.
    const blocked=[];
    const reduced=new Map(amounts);
    for(const {id,lot,count} of changes){
      const item=state.lots.find(item=>item.id===id);
      const needs=item.needs;
      if(!needs)continue;
      const units=(shipment.selected.get(id)||[]).filter(isNew);
      const conflicts=units.filter(u=>core.decision(lot,needs,u).suitability==='incompatible');
      if(otherUse.has(id)){
        core.setOtherUse(item,[...(item.otherUse||[]),...conflicts.map(u=>[u.number,u.source])]);
        continue;
      }
      const stop=units.indexOf(conflicts[0]);
      if(stop<0)continue;
      reduced.set(id,stop);
      blocked.push({id,needs,slabs:summarize(units.slice(stop)).slabs,bundles:count-stop});
    }
    if(blocked.length){
      const safe=preview(base,products,reduced,otherUse);
      return {...safe,state:safe.state||core.restoreDraft(JSON.stringify(base)),blocked:[...blocked,...(safe.blocked||[])]};
    }
    const review=selected.filter(u=>{
      const item=state.lots.find(item=>item.id===u.lotId);
      return core.bundleDecision(item,products.get(u.lotId),u).rank>0;
    });
    const packed = shipment.plans.reduce((count,plan) => count + plan.units.filter(isNew).length,0);
    core.rememberPlacements(state,shipment.plans);
    return { state, shipment, review, entering:[...entering], totals:summarize(selected), packed,
      automaticAdded:shipment.plans.length-previous.plans.length };
  }

  const api = { hasDraft, remaining, preview };
  if (commonJs) module.exports = api;
  else root.LucraContainerSelection = api;
})(typeof window !== 'undefined' ? window : this);
