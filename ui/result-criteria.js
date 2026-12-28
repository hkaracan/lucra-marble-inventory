/* A suggestion is a patch, never an implicit change to the catalogue. */
(function(root){
  const parseArea=typeof module!=='undefined'&&module.exports?require('./measurements.js').parseArea:value=>root.LucraUnits.areaInput(value);
  const groupedArea='[1-9]\\d{0,2}(?:[., \\u00a0\\u202f]\\d{3}){1,2}(?:[.,]\\d{1,4})?(?=\\s*(?:m[²2]|sq\\.?\\s*(?:m|ft)|metrekare|ft[²2]))';
  const number=String.raw`\d{1,6}(?:[.,]\d{1,4})?`;
  const unit='(?:mm|cm|m|inches|inch|inç|in|″|")';
  const left=String.raw`(?<![\p{L}\p{N}.,+\-/])`;
  const right=String.raw`(?![\p{L}\p{N}]|[.,]\d)`;
  const expression=new RegExp(left+'('+groupedArea+'|'+number+')'+
    '(?:\\s*('+unit+')?\\s*[x×]\\s*('+number+')(?:\\s*('+unit+'))?'+
    '|\\s*('+unit+')|\\s*(slabs?|(?:adet\\s+)?plaka(?:lar)?|adet(?=\\s+[^,;]*\\bplaka(?:lar)?\\b))|\\s*(m[²2]|sq\\.?\\s*m|metrekare|ft[²2]|sq\\.?\\s*ft))'+right,'giu');
  const cm=(raw,u)=>Number((Number(raw.replace(',','.'))*({mm:0.1,m:100,cm:1}[u.toLowerCase()]||2.54)).toFixed(6));
  function interpret(query,protectedTerm=()=>false,defaultUnit='cm'){
    if(!query || query.length>300 || !/\d/.test(query))return null;
    let size,count,area,tail=0;
    const kept=[];
    for(const match of query.matchAll(expression)){
      const [text,a,ua,b,ub,single,quantity,areaUnit]=match;
      const start=match.index,end=start+text.length;
      if(protectedTerm(query,start,end,tail))continue;
      // Ranges, upper bounds and three-dimensional strings are ambiguous.
      if(/(?:\d\s*(?:[-–×x/]|to)|[<>≤≥]|\b(?:max(?:imum)?|under|at most|en fazla|up to))\s*$/iu.test(query.slice(0,start)) ||
          /^\s*(?:[x×][\s\d]|[-–/]\s*\d)/iu.test(query.slice(end)))return null;
      if(areaUnit){
        const n=Number(parseArea(a));
        if(area || !(n>0))return null;
        area=/ft/i.test(areaUnit)?Number((n*0.09290304).toFixed(10)):n;
      }else if(quantity){
        if(count || !/^[1-9]\d*$/.test(a))return null;
        count=Number(a);
      }else{
        if(size)return null;
        const x=cm(a,single||ua||ub||defaultUnit),y=b?cm(b,ub||ua||defaultUnit):0;
        if(!(x>0) || (b && !(y>0)) || (!single && !ua && !ub && Math.min(x,y)<10))return null;
        size=[Math.max(x,y),Math.min(x,y)];
      }
      // Strip only modifiers attached to a parsed measure. Keep "same
      // block" and protected trade names as part of the editable query.
      kept.push(query.slice(tail,start)
        .replace(/\b(?:(?:each\s+)?(?:at least|minimum|min\.?|en az)|each)\s*$/iu,'')
        .replace(/^\s*(?:i need|we need|show me|bana)\s*$/iu,''));
      tail=end;
    }
    if(!tail)return null;
    let rest=[...kept,query.slice(tail)].join(' ')
      .replace(/^\s*of\s+/iu,'').replace(/\s*[,;]+(?:\s*[,;]+)*\s*/g,' ').replace(/\s+/g,' ').trim().replace(/^[,;\s]+|[,;\s]+$/g,'');
    if(count && /\badet\b/iu.test(query))rest=rest.replace(/\s*\bplaka(?:lar)?$/iu,'');
    if(/^(?:(?:at least|minimum|min\.?|en az|each|and|ve|of|i need|show me|please|from)\s*)+$/iu.test(rest))rest='';
    const fields={};
    if(size){
      fields.minSlabLength=String(size[0]);
      fields.minSlabWidth=size[1]?String(size[1]):'';
    }
    if(count)fields.minSlabs=String(count);
    if(area)fields.minFitArea=String(area);
    return {query:rest,fields};
  }

  // Only public buyer fields have a URL representation. No stored objects,
  // selection IDs or other parameters are copied from the current address.
  const numbers={length:'minSlabLength',width:'minSlabWidth',min:'minSlabs',max:'maxSlabs',area:'minArea',limit:'maxArea',matching:'minFitArea'};
  const facets={sort:'sortSelect',finish:'surfaceFilter',thickness:'thicknessFilter',
    pattern:'patternFilter',intensity:'intensityFilter',packing:'packingFilter',media:'mediaFilter'};
  const visual=['accents','patterns','intensities'];
  const keys=['waste',...visual,'results','q','material','stock','colors','veins','size',...Object.keys(numbers),...Object.keys(facets)];
  const sensitive=q=>q.length>180 || /[@\p{Cc}]|(?:https?:|www\.)|(?:\d[\s()+.-]*){8,}/iu.test(q);
  const listed=s=>s.length<=60 && !sensitive(s) && /^[\d\s.,×xXcCmM]+(?:in)?$/i.test(s) && /\d/.test(s);
  function link(base,{fields:f,category,status,colours},query){
    if(sensitive(query)||f.dimensionFilter&&!listed(f.dimensionFilter))return null;
    const u=new URL(base);
    u.hash='';u.search='';
    const set=(name,value)=>{if(value)u.searchParams.set(name,value)};
    set('results','1');set('q',query.trim());set('size',f.dimensionFilter.trim());
    if(category!=='all')set('material',category);
    if(status!=='all')set('stock',status);
    set('colors',colours.choices.join(','));
    if(colours.veins)set('veins','1');
    for(const k of visual)if(colours[k]?.length)set(k,colours[k].join(','));
    if(+f.minFitArea && +f.waste)set('waste',f.waste);
    for(const [k,id] of Object.entries(numbers)){
      if(f[id]!=null&&f[id]!=='')set(k,String(Number(f[id])));
    }
    for(const [k,id] of Object.entries(facets))if(f[id]!== (id==='sortSelect'?'recommended':'all'))set(k,f[id]);
    return u;
  }
  function clean(url){
    if(url.searchParams.has('results'))for(const k of keys)url.searchParams.delete(k);
    return url;
  }
  function read(params,allowed){
    if(params.get('results')!=='1' || keys.some(k=>params.getAll(k).length>1))return null;
    const query=params.get('q')||'',category=params.get('material')||'all',status=params.get('stock')||'all';
    const choices=params.get('colors')?.split(',')||[];
    const fields={dimensionFilter:params.get('size')||'',colourFilter:'all'};
    if(sensitive(query)||fields.dimensionFilter && !listed(fields.dimensionFilter) ||
       !allowed.category.includes(category) || !allowed.status.includes(status) ||
       choices.length>allowed.colours.length || choices.some(c=>!allowed.colours.includes(c)) ||
       (params.has('veins')&&params.get('veins')!=='1'))return null;
    for(const [k,id] of Object.entries(numbers)){
      const value=params.get(k)??'';
      if(value && !(/Slabs$/.test(id)?/^\d{1,9}$/:/^\d{1,9}(?:\.\d{1,10})?$/).test(value))return null;
      fields[id]=value;
    }
    for(const [k,id] of Object.entries(facets)){
      const value=params.get(k)??(id==='sortSelect'?'recommended':'all');
      if(id==='thicknessFilter' && value!=='all'){
        if(!/^\d{1,4}(?:\.\d{1,4})?$/.test(value)||!(+value>0))return null;
      }else if(!allowed[id].includes(value))return null;
      fields[id]=value;
    }
    const colours={choices:[...new Set(choices)],veins:params.has('veins')};
    for(const k of visual){
      if(!params.has(k))continue;
      const values=params.get(k).split(',');
      if(!allowed[k] || values.length>allowed[k].length || values.some(v=>!allowed[k].includes(v)))return null;
      colours[k]=[...new Set(values)];
    }
    if(params.has('waste') && (!/^(5|10|15|20)$/.test(params.get('waste'))||!(+fields.minFitArea>0)))return null;
    if(params.has('waste')||allowed.waste)fields.waste=params.get('waste')||'';
    return {query,fields,category,status,colours};
  }
  const api={interpret,sensitive,link,read,clean};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.LucraCriteria=api;
})(typeof window!=='undefined'?window:this);
