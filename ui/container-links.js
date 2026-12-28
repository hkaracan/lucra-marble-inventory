(() => {
  const core = window.LucraContainerCore;
  const encode = value => btoa(JSON.stringify(value)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const decode = raw => JSON.parse(atob(raw.replaceAll('-','+').replaceAll('_','/')));

  // Short references come from stable lot IDs, never the order of the
  // catalogue or a block code that could be reused for a different lot.
  function references(products) {
    const byRef = new Map();
    for (const id of products.keys()) {
      const ref = id.slice(-6);
      byRef.set(ref, byRef.has(ref) ? null : id);
    }
    return byRef;
  }

  // Check the full identities as well as the link text. This catches a
  // truncated message or a changed match. It is not an authentication token.
  function checksum(text, lots) {
    let hash = 2166136261;
    for (const char of text+'|'+lots.map(lot=>lot.id).join('|')) {
      hash = Math.imul(hash ^ char.charCodeAt(0),16777619);
    }
    return (hash>>>0).toString(36);
  }

  // Omit only a fully specified, sequential load in container 1. Preserve
  // the original order, source slab groups and container for all exceptions.
  function sequential(lots) {
    const rows = [];
    for (let i=0;i<lots.length;i++) {
      const qty = lots[i].qty;
      if (!qty || rows.length+qty>1000) return null;
      for (let n=1;n<=qty;n++) rows.push([i,n,n,0]);
    }
    return rows;
  }

  // Compare just the selected stock and packing inputs. A catalogue refresh
  // or a new photo elsewhere should never invalidate a buyer's plan.
  function stockStamp(state,products) {
    const ids=new Set([...state.lots,...(state.enquiries||[])].map(item=>item.id));
    const records=[...ids].sort().map(id=>{
      const lot=products.get(id);
      if(!lot)return [id];
      return [id,lot.code,lot.name,!!lot.sold,!!lot.reserved,!!lot.inProduction,!!lot.upcoming,
        lot.pcs,lot.sqm,lot.thicknessMm,lot.lines?.map(row=>[row?.bundleId,row?.bundle,row?.block,
          row?.widthCm,row?.heightCm,row?.pcs,row?.sqm])];
    });
    return checksum(JSON.stringify(records),[]);
  }

  function stockReview(raw,state,products) {
    if(!state.lots.length&&!state.enquiries?.length)return '';
    const stamp=raw.startsWith('b1.')?decode(raw.slice(3))[5]
      :/^[bq]2\./.test(raw)?raw.slice(0,raw.lastIndexOf('.')).split('~')[2]:null;
    if(!stamp)return 'legacy';
    return stamp===stockStamp(state,products)?'':'changed';
  }

  function link(state, preview = false, products) {
    const url = new URL(basePageUrl());
    url.search = '';
    if (typeof language!=='undefined' && language==='tr') url.searchParams.set('lang','tr');
    if (location.protocol === 'file:') url.pathname = url.pathname.replace(/\/[^/]*$/, '/index.html');
    const {lots,containers} = state;
    const ids = new Map(lots.map((item,i)=>[item.id,i]));
    const equipment = containers.map(c=>[c.type,c.limit,c.securing]);
    const coords = (state.placements||[]).map(p=>[ids.get(p.lotId),p.number,p.source,p.container]);
    const splits=state.splits?.map(({target,parts})=>[target,parts.map(p=>[ids.get(p.id),p.number,p.source,p.slabs])]);
    const byRef = products && references(products);
    const use=item=>item.packingSize?[item.otherUse,item.packingSize]:item.otherUse?[item.otherUse]:[];
    if (state.enquiries?.length || !lots.length || !byRef || lots.some(lot=>byRef.get(lot.id.slice(-6))!==lot.id)) {
      // Unknown or colliding references must keep their complete IDs.
      if (preview) url.searchParams.set('view','quote');
      const selection = lots.map(item=>[item.id,item.qty,item.includeReserved?1:0,item.adjustments||[],item.needs,...use(item)]);
      url.hash = 'plan=b1.'+encode([equipment,selection,coords,state.enquiries,...(products?[splits,stockStamp(state,products)]:splits?[splits]:[])]);
      return url.href;
    }

    // Each entry is a six-character key and a base-36 quantity with the
    // reservation flag in the low bit. Additional data is optional.
    const keys = lots.map(lot=>lot.id.slice(-6)+((lot.qty??0)*2+(lot.includeReserved?1:0)).toString(36));
    const standard = containers.length===1 && containers[0].type==='20' &&
      containers[0].limit==null && containers[0].securing==null;
    const cuts = lots.flatMap((lot,i)=>(lot.adjustments||[]).map(a=>[i,a.slot,a.source,a.slabs]));
    let positions = null;
    if (JSON.stringify(coords)!==JSON.stringify(sequential(lots))) {
      // Four digits per placement for ordinary loads. Larger indices retain
      // their numeric representation, with no rounding or dropped bundles.
      positions = coords.every(row=>row.every(n=>Number.isInteger(n) && n>=0 && n<36))
        ? coords.map(row=>row.map(n=>n.toString(36)).join('')).join('') : coords;
    }
    const needs = lots.flatMap((item,i)=>item.needs || item.otherUse || item.packingSize?[[i,item.needs,...use(item)]]:[]);
    const extra = standard && positions===null && !cuts.length && !needs.length && !splits ? ''
      : '~'+encode([standard?null:equipment,positions,cuts,needs,...(splits?[splits]:[])]);
    const text = (preview?'q2.':'b2.')+keys.join('.')+(extra||'~')+'~'+stockStamp(state,products);
    url.hash = 'plan='+text+'.'+checksum(text,lots);
    return url.href;
  }

  function restore(equipment,lots,coords,enquiries,groups) {
    const splits=groups?.map(([target,rows])=>({target,parts:rows.map(([i,number,source,slabs])=>({id:lots[i]?.id,number,source,slabs}))}));
    const containers = equipment.map(([type,limit,securing])=>({type,limit,securing}));
    const placements = coords.map(([i,number,source,container])=>({lotId:lots[i]?.id,number,source,container}));
    return core.restoreDraft(JSON.stringify({containers,lots,placements,enquiries,splits}));
  }

  function readCompact(raw,products) {
    const end = raw.lastIndexOf('.');
    const text = raw.slice(0,end);
    const [keys,extra] = text.slice(3).split('~');
    const byRef = references(products);
    const lots = keys.split('.').map(key=>{
      const id = byRef.get(key.slice(0,6));
      const value = parseInt(key.slice(6),36);
      if (!id || !Number.isInteger(value) || value<0 || value>20001) throw Error('Invalid lot');
      return {id,qty:Math.floor(value/2)||null,includeReserved:Boolean(value%2),adjustments:[]};
    });
    if (lots.length>100 || checksum(text,lots)!==raw.slice(end+1)) throw Error('Incomplete link');
    const [equipment,positions,cuts,needs=[],groups] = extra ? decode(extra) : [null,null,[]];
    for (const [i,values,otherUse,packingSize] of needs) Object.assign(lots[i],{needs:values,otherUse,packingSize});
    for (const [i,slot,source,slabs] of cuts) lots[i].adjustments.push({slot,source,slabs});
    let coords = positions ?? sequential(lots);
    if (typeof coords==='string') {
      if (coords.length%4 || /[^0-9a-z]/.test(coords)) throw Error('Invalid placement');
      coords = (coords.match(/.{4}/g)||[]).map(row=>Array.from(row,d=>parseInt(d,36)));
    }
    return restore(equipment??[['20',null,null]],lots,coords,null,groups);
  }

  function read(raw,products) {
    try {
      if (/^[bq]2\./.test(raw)) return readCompact(raw,products);
      if (!raw.startsWith('b1.')) return core.restoreDraft(decodeURIComponent(raw));
      const [equipment,selection,coords,enquiries,groups] = decode(raw.slice(3));
      const lots = selection.map(([id,qty,flag,adjustments,needs,otherUse,packingSize])=>({id,qty,includeReserved:flag===1,adjustments,needs,otherUse,packingSize}));
      return restore(equipment,lots,coords,enquiries,groups);
    } catch { return core.restoreDraft(); }
  }

  window.LucraContainerLinks = {link,read,stockReview};
})();
