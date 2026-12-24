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
       ['unknownArea','unknownThickness'].includes(facts.reason)));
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

  const api={exact,needsOptions,rank};
  if(node)module.exports=api;
  else root.LucraLotChoices=api;
})(globalThis);
