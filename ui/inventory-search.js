(function (root) {
  function normalize(value) {
    return String(value ?? '').normalize('NFKD').toLowerCase()
      .replace(/\p{M}/gu, '').replace(/ı/g, 'i')
      .replace(/[^a-z0-9]+/g, ' ').trim()
      .replace(/\bgray\b/g, 'grey')
      .replace(/\bvein cut\b/g, 'veincut');
  }

  const turkish={
    Marble:'Mermer',Travertine:'Traverten',Onyx:'Oniks',Traonyx:'Traoniks',Dolomite:'Dolomit',
    Granite:'Granit',Quartzite:'Kuvarsit',Limestone:'Kireçtaşı',Sandstone:'Kumtaşı',Basalt:'Bazalt',
    Slate:'Arduvaz',Quartz:'Kuvars',Other:'Diğer',Honed:'Honlu',Polished:'Cilalı',Brushed:'Fırçalı',
    Filled:'Dolgulu',Unfilled:'Dolgusuz',Raw:'Ham',Leather:'Deri',Matte:'Mat',Sandblasted:'Kumlanmış',
    Natural:'Doğal',Patinato:'Patinalı'
  };
  const label=(name,tr)=>tr && turkish[name] || name;
  const aliases={Onyx:['oniks taşı'],Honed:['honlanmış'],Polished:['parlatılmış'],Raw:['işlenmemiş']};
  const words=name=>[name,turkish[name],...(aliases[name]||[])].filter(Boolean);

  function closeWord(query, name) {
    if (query.length < 4 || Math.abs(query.length - name.length) > 1) return false;
    let index = 0;
    while (index < query.length && query[index] === name[index]) index++;
    if (query.length !== name.length) {
      const [shorter, longer] = query.length < name.length ? [query, name] : [name, query];
      return shorter.slice(index) === longer.slice(index + 1);
    }
    return query.slice(index + 1) === name.slice(index + 1) ||
      (query[index] === name[index + 1] && query[index + 1] === name[index] &&
        query.slice(index + 2) === name.slice(index + 2));
  }

  function closeName(query, name) {
    if (query === name) return false;
    const words = query.split(' '), target = name.split(' ');
    if (words.length > target.length) return false;
    return target.some((_, start) => {
      const different = words.map((word, index) => [word, target[start + index]])
        .filter(([word, expected]) => word !== expected);
      return different.length === 1 && different[0][1] && closeWord(...different[0]);
    });
  }

  function matchesColours(product, choices, includeVeins=false) {
    return !choices.length || choices.includes(product.baseColour) ||
      (includeVeins && product.veinColours?.some(v=>choices.includes(v))) || false;
  }

  function compareColours(accents,a,b) {
    return accents?.size ? Number(accents.has(a))-Number(accents.has(b)) : 0;
  }

  function createIndex(products, aliases = [], options = {}) {
    const aliasGroups = aliases.map(group => group.map(normalize).filter(Boolean));
    const entries = products.map(product => {
      const name = normalize(product.name);
      const code = normalize(product.blockNumber || product.code).replace(/ /g, '');
      const group = normalize(product.groupName);
      const terms = new Set([name]);
      if (product.blockNumber && product.code !== product.blockNumber) terms.add(normalize(name+' '+product.code));
      // A canonical family like Silver Travertine can itself contain an
      // accent name, even when the display name also includes a cut or finish.
      const family=normalize(options.family?.(product));
      if (family.includes(' ')) terms.add(family);
      for (const aliasGroup of aliasGroups) {
        for (const alias of aliasGroup) {
          const wrapped = ` ${name} `;
          if (!wrapped.includes(` ${alias} `)) continue;
          for (const alternative of aliasGroup) terms.add(wrapped.replace(` ${alias} `, ` ${alternative} `).trim());
        }
      }
      return { product, name, group, code, terms };
    });

    function literal(value) {
      const query = normalize(value);
      if (!String(value ?? '').trim()) return { products, ambiguousCode: false };
      if (!query) return { products: [], ambiguousCode: false };
      const block = query.match(/^([a-z]*) *(\d+)$/);
      if (block) {
        const [, prefix, digits] = block;
        if (!prefix) {
          // A real numeric block takes precedence over a prefix-free shorthand.
          const numeric = entries.filter(entry => entry.code === digits);
          if (numeric.length) return { products: numeric.map(entry => entry.product), ambiguousCode: false };
          const exact = entries.filter(entry => /^[a-z]+\d+$/.test(entry.code) &&
            entry.code.replace(/^[a-z]+/, '') === digits);
          if (exact.length && exact.every(entry => entry.product.blockNumber && entry.code === exact[0].code)) {
            return { products: exact.map(entry => entry.product), ambiguousCode: false };
          }
          return { products: exact.length === 1 ? [exact[0].product] : [], ambiguousCode: exact.length > 1 };
        }
        const code = prefix + digits;
        const exact = entries.filter(entry => entry.code === code);
        const matching = exact.length ? exact : entries.filter(entry => entry.code.startsWith(code));
        if (matching.length) return { products: matching.map(entry => entry.product), ambiguousCode: false };
      }
      // Join only a spaced block suffix. Keep numbers in names like Onyx 5508 intact.
      const suffix = query.match(/\b([a-z]+) (\d+)$/);
      const matches = (term, code) => {
        const label = `${term} ${code}`.trim();
        if (label.includes(query)) return true;
        if (!suffix || !code.startsWith(suffix[1] + suffix[2])) return false;
        return label.includes(query.slice(0, suffix.index) + suffix[1] + suffix[2]);
      };
      const named = entries.filter(entry => [...entry.terms].some(term => matches(term, entry.code)));
      if (named.length) return { products: named.map(entry => entry.product), ambiguousCode: false };
      const grouped = entries.filter(entry => entry.group && matches(entry.group, entry.code));
      return { products: grouped.map(entry => entry.product), ambiguousCode: false, groupOnly: grouped.length>0 };
    }

    // Protect the longest complete trade name before interpreting individual
    // words. A one-word category or colour always has facet meaning on its own.
    const phrases = new Set(entries.flatMap(e => [...e.terms,e.group]).filter(s => s.includes(' ')));
    const vocabulary = new Map();
    const register = (kind, value, ...words) => words.forEach(w => vocabulary.set(normalize(w),{kind,value}));
    for (const {id,label} of options.categories || []) register('category',id,...words(label));
    for (const name of options.colours || []) register('colour',name,name);
    for (const {product} of entries) {
      for (const shade of product.veinColours || []) register('colour',shade,shade);
    }
    for (const [alias,name] of Object.entries(options.colourAliases || {})) register('colour',name,alias);
    for (const name of options.finishes || []) register('finish',name,...words(name));
    // Parse verified traits separately from names. Register even unassigned
    // traits so a request for an unverified pattern cannot silently disappear.
    for (const [name,translation] of Object.entries(options.visualLabels||{}))
      if (options.accents.includes(name)) register('colour',name,name,translation);
    for(const [name,...terms] of [
      ['Fine veins','fine veining','fine vein','thin veins','ince damarlı','ince damar'],
      ['Bold veins','bold veining','bold vein','thick veins','kalın damarlı','kalın damar'],
      ['Brecciated','breccia pattern','breşik'],['Cloudy','clouded','bulutlu'],
      ['Linear','striped','çizgisel'],['Uniform','homogeneous','homojen']
    ]) register('pattern',name,name,...terms);
    for(const [name,...terms] of [['Subtle','soft','delicate','hafif','silik'],['Moderate','medium','orta'],['Dramatic','striking','çarpıcı','yoğun']])
      register('intensity',name,name,...terms);
    for(const [key,...terms] of [
      ['available','available','in stock','available now','stokta','mevcut'],
      ['reserved','reserved','on hold','rezerve','ayrılmış'],['sold','sold','satıldı'],
      ['upcoming','upcoming','yakında'],['production','in production','üretimde']
    ])register('status',key,...terms);
    register('same','same','same block','one block','single block','same lot','one lot','single lot','aynı blok','aynı bloktan','tek blok','tek bloktan');
    register('role','accent','vein','veins','veined','veining','accent','accents','damar','damarlı','damarlar','damarları','damarli');
    register('role','base','base','background','zemin','zeminli');
    register('break','','with','featuring','ile','on','üzeri','üzerine');
    register('bookmatch','bookmatched','bookmatched','bookmatch','bookmatching','book matched');
    const maxWords = Math.max(2,...[...phrases].map(s => s.split(' ').length));
    const prefixes = new Set(entries.map(entry=>entry.code.match(/^[a-z]+/)?.[0]));
    function parse(value) {
      const raw = String(value ?? '');
      const tokens = [...raw.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map(m=>({raw:m[0],word:normalize(m[0])}));
      const parts = [];
      for (let i=0; i<tokens.length;) {
        const word = tokens[i].word, next = tokens[i+1]?.word;
        let length=1, field;
        for (let n=Math.min(maxWords,tokens.length-i); n>1; n--) {
          const phrase = normalize(tokens.slice(i,i+n).map(t=>t.word).join(' '));
          if (phrases.has(phrase) || vocabulary.has(phrase)) {
            field = phrases.has(phrase) ? {kind:'name',value:phrase} : vocabulary.get(phrase);
            length=n;
            break;
          }
        }
        // A partial numeric trade name (Onyx 55) still belongs to the name.
        if (!field && /^\d+$/.test(next) && entries.some(e=>e.name.startsWith(word+' '+next))) {
          field={kind:'name',value:word+' '+next}; length=2;
        }
        if (!field && prefixes.has(word) && /^\d+$/.test(next)) {
          field={kind:'code',value:word+next}; length=2;
        }
        if (!field && /^(?:[a-z]+)?\d+$/.test(word)) {
          const numericName = i>0 && entries.some(e=>e.name.includes(tokens[i-1].word+' '+word));
          if (!numericName) field={kind:'code',value:word};
        }
        const filler=/^(?:i|we|need|want|would|like|looking|show|me|please|find|search|of|for|a|an|the|my|from|each|at|least|minimum|min|and|or|in|only|slabs?|bathrooms?|kitchens?|countertops?|project|light|colored|coloured|colour|color|by|bana|goster|gosterin|istiyorum|ariyorum|lazim|icin|en|az|her|biri|ve|veya|renkli|acik|banyo|mutfak|plakalar?|adet|bloktan|olan)$/;
        if(!field && !vocabulary.has(word) && filler.test(word) && !phrases.has(word)) {i++;continue}
        // A modifier can be separated from "veins" by the accent shade.
        // Resolve trade names first so Golden Roots remains a name.
        if(!field && word==='golden' && vocabulary.get(next)?.value==='accent')
          field={kind:'colour',value:'Gold'};
        if(!field && ['fine','thin','bold','thick','ince','kalin'].includes(word) &&
            (vocabulary.get(next)?.kind==='colour'||next==='golden') && vocabulary.get(tokens[i+2]?.word)?.value==='accent')
          field={kind:'pattern',value:['fine','thin','ince'].includes(word)?'Fine veins':'Bold veins'};
        const singular=word.endsWith('s')?word.slice(0,-1):word;
        field ||= vocabulary.get(word) || vocabulary.get(singular) || {kind:'name',value:word};
        let text = tokens.slice(i,i+length).map(t=>t.raw).join(' ');
        if(field.kind==='pattern' && length===1 && field.value.endsWith(' veins'))
          text=['ince','kalin'].includes(word)?options.visualLabels?.[field.value]||field.value:field.value;
        const previous=parts.at(-1);
        if (field.kind==='name' && previous?.kind==='name') {
          previous.text += ' '+text;
          previous.value=normalize(previous.text);
        } else parts.push({...field,text});
        i+=length;
      }
      let previous=[],nextRole='';
      for(const p of parts){
        if(p.kind==='role'){
          if(previous.length)for(const colour of previous)colour.role=p.value;
          else nextRole=p.value;
          previous=[];
        }else if(p.kind==='colour'){
          if(nextRole)p.role=nextRole;
          previous.push(p);
        }else if(p.kind!=='intensity'){ previous=[];nextRole=''; }
      }
      const descriptive=parts.some(p=>['role','pattern','intensity','status','same'].includes(p.kind)) ||
        /\b(?:show|need|want|least|minimum|en az|for|icin|light|acik|ariyorum)\b/.test(normalize(raw));
      const meaningful=parts.filter(p=>!['role','break'].includes(p.kind));
      // A bare shade also searches accents. A shade modifying a stone
      // category or finish refers to its base, except accent-only shades.
      const qualified=meaningful.some(p=>p.kind==='category'||p.kind==='finish');
      for(const p of meaningful){
        if(p.kind!=='colour'||p.role)continue;
        if(descriptive || qualified){
          p.role=options.colours?.includes(p.value)?'base':'accent';
          p.implicit=true;
        }
      }
      // Keep a partially typed name searchable. A filler-only query must not
      // return every lot when the user has typed an incomplete name.
      return meaningful.length||!normalize(raw)?meaningful:[{kind:'name',value:normalize(raw),text:raw}];
    }

    function phrase(parts,tr=false){
      return parts.map(p=>p.text+(p.role==='accent'?(tr?' damarlı':' veins'):p.role==='base'?(tr?' zemin':' base'):'')).join(' ');
    }
    function match(value) {
      if (!options.facets || !normalize(value)) return literal(value);
      const parts = parse(value);
      const shades=parts.filter(p=>p.kind==='colour');
      const colours=shades.filter(p=>!p.role).map(p=>p.value);
      let result=products, groupOnly=false;
      let unverified=[];
      for(const role of ['accent','base']){
        const values=shades.filter(p=>p.role===role).map(p=>p.value);
        if(role==='base' && values.length && shades.every(p=>p.implicit)){
          const cues=new Set(values.map(normalize));
          unverified=result.filter(p=>!p.baseColour && normalize(p.name).split(' ').some(word=>cues.has(word)));
        }
        if(values.length)result=result.filter(p=>role==='base'?values.includes(p.baseColour):p.veinColours?.some(c=>values.includes(c)));
      }
      const unknown=new Set(unverified);
      result=result.concat(unverified);
      for (const part of parts) {
        const {kind,value:term}=part;
        if (kind==='colour') continue;
        if(kind==='same'){
          result=result.filter(p=>/[\d]/.test(p.blockNumber||p.code||''));
          continue;
        }
        if(kind==='status'){
          result=result.filter(p=>(p.sold?'sold':p.reserved?'reserved':p.inProduction?'production':p.upcoming?'upcoming':'available')===term);
          continue;
        }
        if(kind==='pattern'){result=result.filter(p=>p.patternTags?.includes(term));continue}
        if(kind==='intensity'){result=result.filter(p=>p.visualIntensity===term);continue}
        if (kind==='name' || kind==='code') {
          const found = literal(term);
          if (found.ambiguousCode) return {products:[],ambiguousCode:true,parts};
          groupOnly ||= !!found.groupOnly;
          const allowed=new Set(found.products);
          result=result.filter(p=>allowed.has(p));
        } else if (kind==='category') result=result.filter(p=>p.materialCategory===term);
        else result=result.filter(p=>options.facets(p)[kind==='finish'?'surfaceFilter':'bookmatchFilter'].includes(term));
      }
      if(unknown.size){
        const verified=result.filter(p=>!unknown.has(p));
        if(!verified.length && result.length)return {products:[],nameMatches:result,ambiguousCode:false,groupOnly,parts};
        result=verified;
      }
      if (colours.length) {
        // A typed color searches both roles. Keep the two tiers available to
        // callers that apply their own stock, shared-list or shipment order.
        const baseMatches=[], accentMatches=new Set();
        for (const product of result) {
          if (colours.includes(product.baseColour)) baseMatches.push(product);
          else if (product.veinColours?.some(v=>colours.includes(v))) accentMatches.add(product);
        }
        if (baseMatches.length || accentMatches.size) {
          return {products:[...baseMatches,...accentMatches],accentMatches,ambiguousCode:false,groupOnly,parts};
        }
        // A trade name is searchable even when the stone's actual colour is unknown.
        // Keep suggestions separate from verified matches, and never widen a swatch filter.
        const words=new Set(colours.map(normalize));
        const nameMatches=result.filter(p=>!p.baseColour &&
          normalize(p.name).split(' ').some(word=>words.has(word)));
        if (nameMatches.length) return {products:[],nameMatches,ambiguousCode:false,groupOnly,parts};
        result=[];
      }
      return {products:result,ambiguousCode:false,groupOnly,parts};
    }

    function related(value, eligible) {
      const query = normalize(value);
      if (query.length < 4 || /\d/.test(query)) return [];
      const allowed = new Set(eligible);
      const names = new Map();
      for (const entry of entries) {
        if (!allowed.has(entry.product) || !closeName(query, entry.name)) continue;
        names.set(entry.product.name, entry.name.split(' ').length);
      }
      return [...names.keys()].sort((a, b) => names.get(a) - names.get(b) || a.localeCompare(b)).slice(0, 4);
    }

    // Keep numeric trade names, aliases and spaced block codes together even
    // when their last number is followed by a unit in a longer query.
    const numericNames=new Set([...phrases,...entries.map(e=>e.name)].filter(s=>/\d/.test(s)));
    const codes=new Set(entries.map(e=>e.code));
    function protectedTerm(query,start,end,previousEnd=0){
      const before=normalize(query.slice(previousEnd,start));
      const raw=query.slice(start,end);
      const prefix=before.split(' ').at(-1);
      const digits=raw.match(/^\d+/)?.[0];
      if(prefix && digits && (prefixes.has(prefix)||codes.has(prefix+digits)))return true;
      const tokens=[...query.matchAll(/[\p{L}\p{M}\p{N}]+/gu)];
      const at=tokens.findIndex(m=>m.index===start);
      if(at<0)return false;
      for(let first=Math.max(0,at-maxWords+1);first<=at;first++){
        for(let last=at;last<tokens.length && last<first+maxWords;last++){
          if(numericNames.has(normalize(query.slice(tokens[first].index,tokens[last].index+tokens[last][0].length))))return true;
        }
      }
      return false;
    }
    return { match, related, parse, protectedTerm, phrase };
  }

  function visualMatch(lot,filters){
    return (!filters.accents?.length||filters.accents.some(v=>lot.veinColours?.includes(v))) &&
      (!filters.patterns?.length||filters.patterns.some(v=>lot.patternTags?.includes(v))) &&
      (!filters.intensities?.length||filters.intensities.includes(lot.visualIntensity));
  }
  const api = { visualMatch, label, createIndex, matchesColours, compareColours };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LucraInventorySearch = api;
})(typeof window !== 'undefined' ? window : this);
