/* Catalogue choices use the same quantities and stock decisions as the planner. */
(function(root) {
  const node=typeof module==='object' && module.exports;
  const sizing=node?require('./sizing.js'):root.LucraSizing;
  const core=node?require('./container-core.js'):root.LucraContainerCore;
  const compact=value=>String(value||'').replace(/[\s-]/g,'').toUpperCase();

  function exact(query,match) {
    const text=compact(query);
    if(match.ambiguousCode || match.products.length!==1 || !/^[A-Z]*\d+$/.test(text))return null;
    const lot=match.products[0],code=compact(lot.blockNumber||lot.code);
    return code===text || /^\d+$/.test(text) && code.replace(/^[A-Z]+/,'')===text ? lot : null;
  }

  function needsOptions(lot,needs) {
    const facts=core.decision(lot,needs);
    return facts.stock!=='available' || facts.lotCount===0 || Boolean(needs &&
      (!facts.complete || facts.suitability==='incompatible' ||
       ['unknownArea','unknownFitArea','unknownThickness'].includes(facts.reason)));
  }

  function rank(source,pool,needs,describe) {
    const origin=describe(source),size=sizing.averageSize(source);
    const choices=[];
    for(const lot of pool) {
      if(lot===source || !(lot.pcs>0) || needsOptions(lot,needs))continue;
      const fit=sizing.sizeMatch(lot,...(needs||[]));
      if(!fit.full || !fit.count)continue;
      const info=describe(lot),avg=sizing.averageSize(lot);
      const family=Boolean(origin.family && info.family===origin.family);
      const sameType=source.materialCategory && source.materialCategory!=='other' && source.materialCategory===lot.materialCategory;
      const colour=Boolean(source.baseColour && source.baseColour===lot.baseColour);
      const finish=info.finishes.some(f=>origin.finishes.includes(f));
      const distance=size && avg && !size.partial && !avg.partial ?
        Math.abs(avg.height-size.height)/size.height+Math.abs(avg.width-size.width)/size.width : 1;
      // A close size matters more than a shared finish. Unknown data earns no similarity points.
      const score=Number(family)*10+(sameType?4:0)+Number(colour)*3+Number(finish)+4*Math.max(0,1-2*distance);
      choices.push({lot,fit,score,family,colour,finish});
    }
    return choices.sort((a,b)=>b.score-a.score || a.lot.code.localeCompare(b.lot.code)).slice(0,3);
  }

  // A quote replacement must cover the requested quantity from one available
  // lot. Ranking alone is too permissive for a buyer who has already chosen.
  function replacements({lot:source,needs,requested,bundleCount,offer},pool,describe){
    const origin=describe(source);
    const mm=needs?.[6] || source.thicknessMm;
    const eligible=pool.filter(lot=>{
      if(!lot.code || lot.code==='—' || lot.code===source.code || !Number.isInteger(lot.pcs) ||
         !lot.thicknessMm || mm && lot.thicknessMm!==mm || needsOptions(lot,needs))return false;
      const info=describe(lot);
      const family=origin.family && origin.family===info.family;
      const similar=source.materialCategory && source.materialCategory!=='other' &&
        source.materialCategory===lot.materialCategory && source.baseColour && source.baseColour===lot.baseColour;
      if(offer && (!family || source.materialCategory!==lot.materialCategory ||
         info.finishes.length!==1 || info.finishes[0]!==offer.finish))return false;
      if(!family && !similar)return false;
      if(origin.finishes.length && !info.finishes.some(f=>origin.finishes.includes(f)))return false;
      const fit=sizing.sizeMatch(lot,...(needs||[]));
      if(!fit.full || !fit.count || requested && fit.count<requested)return false;
      if(offer && !fit.areaComplete)return false;
      if(bundleCount){
        // Assess the actual proposed groups in the planner's order. Enough
        // slabs in the whole lot says nothing about the first N bundles.
        const units=core.sources(lot,needs).slice(0,bundleCount);
        if(units.length<bundleCount || units.some(unit=>unit.tooSmall || unit.repack ||
          fit.active && unit.matching!==unit.slabs))return false;
        if(requested && units.reduce((n,u)=>n+u.slabs,0)<requested)return false;
      }
      return true;
    });
    return rank(source,eligible,needs,describe);
  }

  // Filters have already removed unrelated lots. A project target belongs to
  // the group, while dimensions, counts and whole-lot limits still apply per lot.
  function areaOffers(pool,needs,describe,references=pool){
    const target=needs?.[7];
    if(!(target>0))return [];
    const groups=new Map(),keys=new Map(),codes=new Map(),duplicates=new Set();
    for(const lot of references){
      const key=lot.stableFolderId||lot.folderId||lot.bundleKey;
      for(const [map,id] of [[keys,key],[codes,lot.code]]){
        if(!id)continue;
        if(map.has(id)){duplicates.add(map.get(id));duplicates.add(lot)}
        map.set(id,lot);
      }
    }
    const perLot=sizing.requirements(needs.slice(0,7));
    const sum=rows=>Number(rows.reduce((n,row)=>n+row.fit.area,0).toFixed(10));
    for(const lot of pool){
      if(duplicates.has(lot) || !lot.code || lot.code==='—' || !lot.thicknessMm ||
         !Number.isInteger(lot.pcs) || !lot.pcs || lot.reserved || core.enquiryOnly(lot))continue;
      const fit=sizing.sizeMatch(lot,...needs);
      if(needsOptions(lot,perLot) || !fit.full || !fit.count || !fit.areaComplete || !(fit.area>0))continue;
      const {family,finishes}=describe(lot);
      const unique=[...new Set(finishes)];
      if(!family || unique.length!==1 || needs[6] && needs[6]!==lot.thicknessMm)continue;
      const key=JSON.stringify([family,lot.materialCategory,unique[0],lot.thicknessMm]);
      if(!groups.has(key))groups.set(key,{family,finish:unique[0],rows:[]});
      groups.get(key).rows.push({lot,fit});
    }
    const result=[];
    for(const {family,finish,rows} of groups.values()){
      if(rows.length<2 || rows.some(row=>row.fit.area>=target))continue;
      rows.sort((a,b)=>b.fit.area-a.fit.area || a.lot.code.localeCompare(b.lot.code));
      // Use the fewest blocks first. Replace large blocks with smaller ones
      // where possible to reduce excess without dropping below the target.
      const chosen=[];
      for(const row of rows){
        chosen.push(row);
        if(sum(chosen)>=target)break;
      }
      let total=sum(chosen);
      if(total>=target){
        const spare=rows.slice(chosen.length);
        for(let i=0;i<chosen.length;i++){
          for(let j=spare.length-1;j>=0;j--){
            if(spare[j].fit.area>=chosen[i].fit.area)continue;
            if(Number((total-chosen[i].fit.area+spare[j].fit.area).toFixed(10))<target)continue;
            [chosen[i],spare[j]]=[spare[j],chosen[i]];
            total=sum(chosen);
            break;
          }
        }
      }
      const shortfall=Math.max(0,Number((target-total).toFixed(10)));
      result.push({family,finish,target,total,shortfall,rows:chosen,needs:perLot,...(needs[9]?{allowance:sizing.allowance(needs[8],needs[9])}:{})});
    }
    return result.sort((a,b)=>a.shortfall-b.shortfall || a.rows.length-b.rows.length ||
      a.total-b.total || a.family.localeCompare(b.family));
  }

  const api={exact,needsOptions,rank,replacements,areaOffers};
  if(node)module.exports=api;
  else root.LucraLotChoices=api;
})(globalThis);
