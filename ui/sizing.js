/* Numeric stock helpers shared by the UI and regression checks. */
(function(root) {
  function knownNumber(value) {
    if (value == null || String(value).trim() === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  }
  function sizes(product) {
    const dimensions = (product.dimensions || []).map(value => {
      const match = String(value).match(/^\s*(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)\s*cm\s*$/);
      return match ? match.slice(1).map(number => Number(number.replace(',', '.'))) : null;
    }).filter(pair => pair && pair.every(number => number > 0));
    if (dimensions.length) return dimensions;
    return (product.lines || []).filter(line => knownNumber(line?.pcs) > 0).map(line => [Number(line.widthCm), Number(line.heightCm)]).filter(pair => pair.every(number => Number.isFinite(number) && number > 0));
  }
  function averageSize(product) {
    let width = 0, height = 0, slabs = 0;
    const rows = product.lines || [];
    let incomplete = false;
    for (const line of rows) {
      const pcs = knownNumber(line?.pcs);
      if (!line) { incomplete=true; continue; }
      if (pcs === 0) continue;
      const pair = [knownNumber(line.widthCm), knownNumber(line.heightCm)].sort((a,b) => a-b);
      if (!(pcs > 0) || !pair.every(number => number > 0)) { incomplete = true; continue; }
      width += pair[0] * pcs; height += pair[1] * pcs; slabs += pcs;
    }
    if (slabs > 0) return {width:width/slabs, height:height/slabs, slabs, partial:incomplete || knownNumber(product.pcs) > slabs};
    // A single common size needs no weighting; mixed sizes need slab counts.
    if (!rows.length) {
      const pairs = sizes(product).map(pair => pair.slice().sort((a,b) => a-b));
      if (pairs.length && pairs.every(pair => pair[0] === pairs[0][0] && pair[1] === pairs[0][1]))
        return {width:pairs[0][0], height:pairs[0][1], slabs:knownNumber(product.pcs), partial:false};
    }
    return null;
  }
  function fits(product, length, width) {
    length = Number(length) || 0; width = Number(width) || 0;
    if (length <= 0 && width <= 0) return true;
    return sizes(product).some(([a,b]) => (a >= length && b >= width) || (b >= length && a >= width));
  }
  function sizeMatch(product, length, width, minimum=null, maximum=null) {
    const total = knownNumber(product.pcs);
    const active = length>0 || width>0;
    const within = (n,complete) => (minimum==null || n!=null && n>=minimum) &&
      (maximum==null || complete && n!=null && n<=maximum);
    if (!active) return {active,full:within(total,total!=null),partial:false,count:total,area:knownNumber(product.sqm),areaComplete:knownNumber(product.sqm)!=null};
    let measured=0, count=0, uncertain=false, listed=false;
    // Sum only the individual packing rows that fit, including rotated slabs.
    // A missing row can establish a lower bound but never a whole-lot estimate.
    let matchingArea=0,areaUnknown=false;
    const rows = new Map();
    const matches = (a,b) => a>=length && b>=width || b>=length && a>=width;
    for (const row of product.lines || []) {
      if (!row) { uncertain=true; continue; }
      const pcs=knownNumber(row.pcs);
      if (pcs===0) continue;
      const a=knownNumber(row.widthCm), b=knownNumber(row.heightCm);
      if (!(a>0 && b>0)) { uncertain=true; continue; }
      const size=Math.max(a,b)+' × '+Math.min(a,b)+' cm';
      const group=rows.get(size) || {size,count:0,unknown:false,fits:matches(a,b)};
      rows.set(size,group);
      if (group.fits) listed=true;
      if (!Number.isInteger(pcs)) { group.unknown=uncertain=true; continue; }
      measured+=pcs;
      group.count+=pcs;
      if (group.fits) {
        count+=pcs;
        const recorded=knownNumber(row.sqm);
        const measuredArea=pcs*a*b/10000;
        if(recorded!=null && (!(recorded>0) || Math.abs(recorded-measuredArea)>0.010001))areaUnknown=true;
        else matchingArea+=recorded??measuredArea;
      }
    }
    if (!rows.size && !product.lines?.length) listed=sizes(product).some(([a,b])=>matches(a,b));
    const inconsistent=total!=null && measured>total;
    const complete=!uncertain && total!=null && measured===total;
    if (inconsistent || !count && !complete) count=null;
    const full=count>0 && within(count,complete);
    // Remove only floating-point noise. Do not compare rounded display areas.
    const areaTotal=knownNumber(product.sqm);
    const area=count==null || areaUnknown || areaTotal!=null && matchingArea>areaTotal+0.010001
      ? null:Number(matchingArea.toFixed(10));
    return {active,full,partial:listed && !full && total!==0,count,complete,area,areaComplete:complete&&area!=null,rows:[...rows.values()]};
  }
  // A compact, version-tolerant snapshot. A null snapshot means unrestricted.
  // Length, width, minimum/maximum slabs, minimum/maximum whole lot m², thickness, optional minimum matching m².
  // Matching area at index 7 is always the final target. Older links end
  // there. Net area and allowance are a breakdown, never extra physical stock.
  function allowance(net,percent){
    const n=knownNumber(net),pct=[5,10,15,20].includes(+percent)?+percent:0;
    if(!(n>0))return null;
    const waste=Number((n*pct/100).toFixed(10));
    return {net:n,percent:pct,waste,target:Number((n+waste).toFixed(10))};
  }
  function withAllowance(input,percent){
    const a=allowance(input[7],percent);
    return requirements(a?.percent?[...input.slice(0,7),a.target,a.net,a.percent]:input);
  }
  function breakdown(a,tr=false){
    if(!a)return '';
    const u=root.LucraUnits,show=n=>u?u.targetArea(n)+' '+u.area:n+' m²';
    return 'Net '+show(a.net)+' + '+a.percent+'% '+(tr?'fire':'waste')+' ('+show(a.waste)+') = '+
      show(a.target)+(tr?' gerekli':' required');
  }
  function requirements(input) {
    if (!Array.isArray(input)) return null;
    const values=Array.from({length:7},(_,i)=>{
      const n=knownNumber(input[i]);
      return n!=null && (n>0 || i===3 || i===5) ? n : null;
    });
    const matching=knownNumber(input[7]);
    if(matching>0){
      values.push(matching);
      const a=allowance(input[8],input[9]);
      if(a?.percent && a.target===matching)values.push(a.net,a.percent);
    }
    return values.some(n=>n!=null) ? values : null;
  }
  function describe(input,tr=false) {
    const [l,w,min,max,low,high,mm,matching,net,percent]=requirements(input)||[];
    const u=root.LucraUnits;
    const length=v=>u?u.distance(v):v;
    const area=v=>u?u.areaLimit(v)+' '+u.area:v+' m²';
    return [
      l||w ? [l,w].filter(Boolean).map(length).join(' × ')+' '+(u?.length||'cm')+(l&&w?'':tr?' tek kenar':' on one side'):'',
      min||max!=null ? (tr?'Lot başına uygun stok ':'Matching stock per lot ')+
        (min && max!=null ? min+'–'+max : min ? '≥ '+min : '≤ '+max)+(tr?' plaka':' slabs'):'',
      percent ? breakdown(allowance(net,percent),tr) : matching ? (tr?'uygun alan':'matching area')+' ≥ '+area(matching):'',
      low ? (tr?'lot':'whole lot')+' ≥ '+area(low):'',
      high!=null ? (tr?'lot':'whole lot')+' ≤ '+area(high):'',
      mm ? (u?u.gauge(mm):mm+' mm'):''
    ].filter(Boolean).join(' · ');
  }
  function shortfall(product,request,amount,tr=false) {
    const [l,w,min,max]=requirements(request)||[];
    if(!l&&!w)return '';
    const fit=sizeMatch(product,l,w,min,max);
    const size=describe([l,w],tr);
    const wanted=Math.max(min||0,Number.isInteger(amount)?amount:0);
    if(!fit.complete && (fit.count==null || wanted>fit.count || max!=null))
      return tr?'Ölçüler eksik. Uygun adedi satış ile teyit edin.':'Measurements are incomplete. Ask Sales to confirm the fitting quantity.';
    if(wanted>fit.count) return tr
      ? 'Yalnızca '+fit.count+' plaka '+size+' ölçüsüne uygun. Kalan '+(wanted-fit.count)+' plaka için satışa danışın.'
      : 'Only '+fit.count+' slabs meet '+size+'. Ask Sales about the remaining '+(wanted-fit.count)+'.';
    if(max!=null && amount>max)return tr?'İstek, seçilen üst sınırı aşıyor.':'Request exceeds your selected slab limit.';
    return '';
  }
  function totals(records) {
    const result = {bundles:records.length, slabs:0, area:0, missingSlabs:0, missingArea:0};
    for (const product of records) {
      const slabs = knownNumber(product.pcs), area = knownNumber(product.sqm);
      if (slabs === null) result.missingSlabs++; else result.slabs += slabs;
      if (area === null) result.missingArea++; else result.area += area;
    }
    return result;
  }
  const api = {allowance,withAllowance,breakdown,knownNumber,requirements,describe,shortfall,sizeMatch, fits, sizes, totals, averageSize};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LucraSizing = api;
})(typeof window !== 'undefined' ? window : this);
