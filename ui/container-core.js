(function (root) {
  const sizing = typeof module !== 'undefined' && module.exports ? require('./sizing.js') : root.LucraSizing;
  const packing = {
    kgPerSqm: 56, frameKg: 80, slabThicknessMm: 20, addedDepthMm: 220, frameLengthMm: 1080, maxBundleKg: 3800,
    minBundleSlabs: 3, maxBundleSlabs: 12,
    clearanceMm: 50, zipperMaxLengthMm: 3500, zipperReferenceLanes: 8,
  };
  const equipment = {
    '20': { length: 5900, width: 2352, doorWidth: 2340, tare: 2350, payload: 28130, zipper: true,
      bundleSpaces: packing.zipperReferenceLanes },
    '40': { length: 12032, width: 2352, doorWidth: 2340, tare: 3750, payload: 28750 },
  };

  function packedLengthMm(lot) {
    const sides = (lot.lines || []).flatMap(row => [row?.widthCm, row?.heightCm]);
    return sides.reduce((longest, side) =>
      Number.isFinite(side) && side > longest ? side : longest, 0) * 10;
  }

  const enquiryOnly = lot => Boolean(lot?.sold || lot?.inProduction || lot?.upcoming);

  // Generate the ordinary estimate unchanged for legacy plans. With dimensions
  // use the explicit packing identifiers. Blank lines continue the prior group.
  function bundlePlan(lot, request) {
    if (!request?.[0] && !request?.[1]) return estimate(lot);
    if (enquiryOnly(lot)) return [];
    const groups = new Map();
    let key, count = 0;
    for (const line of lot.lines || []) {
      const ref = String(line?.bundleId || line?.bundle || line?.block || '').trim();
      if (ref) {
        if (groups.has(ref) && (key !== ref || !(line.bundleId || line.bundle))) return estimate(lot);
        key = ref;
      }
      if (!key || !Number.isInteger(line?.pcs) || line.pcs < 1) return estimate(lot);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(line);
      count += line.pcs;
    }
    if (!count || count !== lot.pcs || count > 10000) return estimate(lot);
    const units=[];
    let excluded=0;
    for (const [ref,lines] of groups) {
      const pcs=lines.reduce((n,r)=>n+r.pcs,0);
      const identified = lines[0].bundleId || lines[0].bundle ||
        (lot.code && ref.startsWith(lot.code) && /^\d{4}$/.test(ref.slice(lot.code.length)));
      if (!identified) return estimate(lot);
      const parts = estimate({lines,pcs});
      // Keep valid bundles plannable. Do not merge an undersize remnant
      // into a different identified bundle or count it as loaded stock.
      if (!parts.length) { excluded+=pcs; continue; }
      const fit=sizing.sizeMatch({lines,pcs},...request);
      for (const part of parts) {
        // Oversize groups require repacking. A mixed split has no known membership.
        const exact=fit.complete && (parts.length===1 || fit.count===pcs || fit.count===0);
        units.push({...part,ref,repack:parts.length>1,
          matching:exact ? (fit.count===pcs ? part.slabs : fit.count) : null});
      }
    }
    if (excluded) for (const unit of units) unit.excluded=excluded;
    return units;
  }

  function assess(unit,request) {
    const minimum=Number(request[0])*Number(request[1])*unit.slabs/10000;
    const tooSmall=minimum>0 && unit.sqm!=null && unit.sqm+1e-7<minimum;
    const matching=tooSmall && unit.matching===unit.slabs ? null : unit.matching;
    return {...unit,matching,tooSmall,minimumPerSlab:minimum/unit.slabs,confirm:!!unit.excluded || unit.repack || tooSmall || matching!==unit.slabs};
  }

  function sources(lot,request,packingSize) {
    // A size edit may reorder the preferred bundles. Keep the original source
    // numbers for mixed-use plans and reassess the same physical groups.
    if(packingSize){
      const sized=request?.[0] || request?.[1];
      if(!packingSize[0] && !packingSize[1]){
        const units=lot.units || estimate(lot);
        return sized?units.map(unit=>assess(unit,request)):units;
      }
      const measured=sized && bundlePlan(lot,request);
      return orderedSources(lot,packingSize).map(({index,unit})=>sized
        ? assess(measured[index],request)
        : {...unit,confirm:undefined,matching:undefined,tooSmall:false});
    }
    if (!request?.[0] && !request?.[1]) return lot.units || estimate(lot);
    return orderedSources(lot,request).map(row=>row.unit);
  }

  function orderedSources(lot,request) {
    return bundlePlan(lot,request).map((unit,index)=>({index,unit:assess(unit,request)}))
      .sort(({unit:a},{unit:b})=>
        Number(b.matching===b.slabs)-Number(a.matching===a.slabs) ||
        Number(!!a.confirm)-Number(!!b.confirm) ||
        Number(a.tooSmall)-Number(b.tooSmall) ||
        (b.matching??-1)-(a.matching??-1));
  }

  // Stock, the location of a physical load and buyer requirements are independent.
  // A missing count is never a measured zero. A numerical estimate can still
  // require packing confirmation (for instance when a group was split).
  function decision(lot, request, unit, placement = 'active', target = 0) {
    const needs = sizing.requirements(request);
    const [l,w,min,max,low,high,mm,minFit] = needs || [];
    const size = Boolean(l || w);
    const stock = !lot || lot.sold ? 'unavailable' : enquiryOnly(lot) ? 'enquiry' : lot.reserved ? 'reserved' : 'available';
    const fit = sizing.sizeMatch(lot || {},l,w,min,max);
    const total = sizing.knownNumber(lot?.pcs);
    const area = sizing.knownNumber(lot?.sqm);
    const thickness = Number.isFinite(lot?.thicknessMm) && lot.thicknessMm>0 ? lot.thicknessMm : null;
    const modelMismatch = thickness!=null && thickness!==packing.slabThicknessMm;
    const quantity = unit?.slabs ?? null;
    const complete = size ? fit.complete : total!=null;
    const areaTooSmall = size && l && w && unit?.sqm!=null && unit.sqm+1e-7 < l*w*quantity/10000;
    const conflict = size && complete && fit.count===0 ? 'zero'
      : min && (complete && fit.count<min || total!=null && total<min) || max!=null && fit.count!=null && fit.count>max ? 'count'
      : minFit && fit.areaComplete && fit.area<minFit ? 'fitArea'
      : area!=null && (low && area<low || high!=null && area>high) ? 'area'
      : mm && thickness && mm!==thickness ? 'thickness'
      : size && unit?.matching===0 ? 'unit' : '';
    const missing = minFit && (fit.area==null || fit.area<minFit) ? 'unknownFitArea'
      : (low || high!=null) && area==null ? 'unknownArea'
      : mm && !thickness ? 'unknownThickness'
      : (min || max!=null || size) && !complete ? 'measurements' : '';
    const known = size ? unit?.matching ?? null : quantity;
    const matching = conflict ? 0 : missing || known===quantity && areaTooSmall ? null : known;
    const reason = conflict || (areaTooSmall && matching==null ? 'smallArea'
      : missing ? missing : matching==null ? 'membership' : matching<quantity ? 'partial'
      : modelMismatch ? 'model' : unit?.excluded ? 'excluded' : unit?.repack || unit?.confirm ? 'repack' : '');
    const suitability = conflict ? 'incompatible' : !needs && !modelMismatch ? 'unrestricted'
      : reason==='smallArea' ? 'full_match_impossible' : reason==='partial' ? 'partial'
      : reason ? 'uncertain' : 'eligible';
    const state = stock!=='available' ? 'availability_unconfirmed'
      : !unit || placement==='none' ? 'unplaced'
      : conflict ? suitability : placement!=='active' ? 'different_target' : suitability;
    const action = ({availability_unconfirmed:'check_availability',unplaced:'review_placement',
      incompatible:'alternatives',different_target:'review_target',eligible:'add',unrestricted:'existing_flow'})[state] || 'review';
    return {stock,placement,target,needs,quantity,matching,unresolved:matching==null?quantity:0,
      lotCount:fit.count,complete,reason,modelMismatch,suitability,state,action,
      rank:conflict?3:suitability==='partial'?2:reason?1:0};
  }

  function candidate(lot, needs, pool, checks, active, fitsNew) {
    const options = pool.map(unit=>({unit,rank:decision(lot,needs,unit).rank})).sort((a,b)=>a.rank-b.rank);
    const targets = [active,...checks.map((_,i)=>i).filter(i=>i!==active)];
    if (fitsNew) targets.push(-1);
    for (const rank of new Set(options.map(o=>o.rank))) {
      for (const target of targets) {
        const fitsHere = target===-1 ? fitsNew : checks[target];
        const selected = options.find(o=>o.rank===rank && fitsHere(o.unit));
        if (!selected) continue;
        const placement = target===active ? 'active' : target<0 ? 'new' : 'other';
        return {unit:selected.unit,target,facts:decision(lot,needs,selected.unit,placement,target)};
      }
    }
    return {unit:null,target:active,facts:decision(lot,needs,options[0]?.unit,'none',null)};
  }

  // Pair each selected slot with the physical source it represents. A change
  // in payload can temporarily remove a placement, even for a saved bundle.
  function setOtherUse(item, pairs) {
    const slots=new Map(),sources=new Set();
    for(const pair of Array.isArray(pairs)?pairs:[]){
      if(!Array.isArray(pair))continue;
      const [slot,source]=pair;
      if(!Number.isInteger(slot) || slot<1 || slot>(item.qty??10000) || slots.has(slot) ||
        !Number.isInteger(source) || source<1 || source>10000 || sources.has(source))continue;
      slots.set(slot,source);
      sources.add(source);
    }
    if(slots.size)item.otherUse=[...slots];
    else delete item.otherUse;
  }

  const isOtherUse=(item,number)=>item?.otherUse?.some(([slot])=>slot===number);

  function bundleDecision(item,lot,unit) {
    // Ignore the match-derived confirmation flag but retain actual repacking,
    // weight, availability and packing-limit checks.
    return isOtherUse(item,unit.number)
      ? {...decision(lot,null,{...unit,confirm:false}),otherUse:true}
      : decision(lot,item.needs,unit);
  }

  function bundleFacts(item,lot,units) {
    const facts=units.map(unit=>bundleDecision(item,lot,unit));
    const counts={slabs:0,matched:0,unknown:0,alternatives:0,otherUse:0,unrestricted:0};
    for(const f of facts){
      counts.slabs+=f.quantity;
      if(f.otherUse)counts.otherUse+=f.quantity;
      else if(!item.needs)counts.unrestricted+=f.quantity;
      else if(f.matching==null)counts.unknown+=f.quantity;
      else {
        counts.matched+=f.matching;
        counts.alternatives+=f.quantity-f.matching;
      }
    }
    return {item,lot,units,facts,...counts,review:facts.some(f=>f.rank || f.stock!=='available')};
  }

  // Aggregate only physically placed units. Pending bundles and substitution
  // requests are separate from this partition, even in old/shared plans.
  function loadFacts(state, shipment, products) {
    const rows = [];
    let placed=0, matched=0, unknown=0, alternatives=0, unrestricted=0, otherUse=0;
    for (const item of state.lots) {
      const lot=products.get(item.id);
      const units=shipment.used.flatMap(p=>p.units.filter(u=>u.lotId===item.id));
      if (!units.length) continue;
      const row=bundleFacts(item,lot,units);
      placed+=row.slabs;
      matched+=row.matched;
      unknown+=row.unknown;
      alternatives+=row.alternatives;
      unrestricted+=row.unrestricted;
      otherUse+=row.otherUse;
      rows.push(row);
    }
    return {rows,placed,matched,unknown,alternatives,unrestricted,otherUse,
      review:rows.some(r=>r.review)||!!shipment.unplaced.length||!!state.enquiries?.length};
  }

  // A lot can qualify for a project while the selected bundles cover only a
  // fraction of it. Count each placed, known match once per set of criteria.
  function areaProgress(state,rows) {
    const goals=new Map();
    for(const item of state.lots){
      if(!item.needs?.[7])continue;
      const key=JSON.stringify(item.needs);
      if(!goals.has(key))goals.set(key,{target:item.needs[7],planned:0,ids:[]});
      goals.get(key).ids.push(item.id);
    }
    for(const {item,units,facts} of rows){
      const goal=goals.get(JSON.stringify(item.needs));
      if(!goal)continue;
      for(const [i,f] of facts.entries()){
        const area=units[i].sqm;
        if(!f.otherUse && f.stock==='available' && f.matching===f.quantity && Number.isFinite(area))
          goal.planned+=area;
      }
    }
    return [...goals.values()].map(goal=>({...goal,shortfall:Math.max(0,goal.target-goal.planned)}));
  }

  function addEnquiry(state,id,slabs,needs) {
    if (!Number.isInteger(slabs) || slabs<=0 || !needs) return;
    state.enquiries ??= [];
    const same=state.enquiries.find(e=>e.id===id && JSON.stringify(e.needs)===JSON.stringify(needs));
    if (same) same.slabs=slabs;
    else state.enquiries.push({id,slabs,needs});
  }


  function estimate(lot) {
    if (enquiryOnly(lot)) return [];
    const count = Number(lot.pcs);
    if (!Number.isInteger(count) || count < 1 || count > 10000) return [];
    const rows = lot.lines || [];
    const measured = packedLengthMm(lot);
    const length = measured ? Math.max(measured, packing.frameLengthMm) : 0;
    const known = rows.length && rows.every(row => Number.isInteger(row?.pcs) && row.pcs > 0 &&
      Number.isFinite(row.sqm) && row.sqm > 0) && rows.reduce((sum, row) => sum + row.pcs, 0) === count;
    const prefix = [0];
    const slabAreas = [];
    if (known) {
      for (const row of rows) {
        const slabKg = row.sqm * packing.kgPerSqm / row.pcs;
        for (let i = 0; i < row.pcs; i++) {
          prefix.push(prefix.at(-1) + slabKg);
          slabAreas.push(row.sqm / row.pcs);
        }
      }
    }
    function solve(minimum) {
      const best = Array(count + 1);
      best[count] = { groups: 0, squaredSizes: 0, peak: 0 };
      for (let at = count - 1; at >= 0; at--) {
        for (let size = Math.min(packing.maxBundleSlabs, count - at); size >= minimum; size--) {
          const next = best[at + size];
          const mass = known ? (prefix[at + size] - prefix[at]) + packing.frameKg : null;
          if (!next || mass > packing.maxBundleKg + 1e-8) continue;
          const candidate = {
            size, mass, groups: next.groups + 1,
            squaredSizes: next.squaredSizes + size ** 2, peak: Math.max(next.peak, mass ?? size),
          };
          const previous = best[at];
          // For the same bundle count, a lower sum of squares gives a more even split.
          const comparison = previous && (candidate.groups - previous.groups ||
            candidate.squaredSizes - previous.squaredSizes || candidate.peak - previous.peak);
          if (!previous || comparison < 0) best[at] = candidate;
        }
      }
      if (!best[0]) return null;
      const result = [];
      for (let at = 0; at < count; at += best[at].size) {
        const slabs = best[at].size;
        const kg = best[at].mass;
        const sqm = known ? (kg - packing.frameKg) / packing.kgPerSqm : null;
        const slabDepth = slabs * packing.slabThicknessMm;
        result.push({
          slabs, kg, sqm, length, slabDepth, width: slabDepth + packing.addedDepthMm,
          slabAreas: known ? slabAreas.slice(at, at + slabs) : null,
        });
      }
      return result.sort((a, b) => b.slabs - a.slabs);
    }
    return solve(10) || solve(packing.minBundleSlabs) || [];
  }

  function arrangeStraight(units, container) {
    const gap = packing.clearanceMm;
    // Reserve the leading wall gaps. Each unit carries a trailing gap on both axes.
    const free = [{ x: gap, y: gap, length: container.length - gap, width: container.width - gap }];
    const placed = [], unplaced = [];
    for (const unit of [...units].sort((a, b) => b.length - a.length || b.width - a.width)) {
      if (!(unit.length > 0 && unit.width > 0)) {
        unplaced.push({ ...unit, reason: 'Slab length unavailable' });
        continue;
      }
      if (unit.width > container.doorWidth) {
        unplaced.push({ ...unit, reason: 'Exceeds door width' });
        continue;
      }
      const length = unit.length + gap;
      const width = unit.width + gap;
      const candidates = free.map((rect, index) => ({ rect, index })).filter(({ rect }) =>
        rect.length >= length && rect.width >= width);
      if (!candidates.length) {
        unplaced.push({ ...unit, reason: 'No floor position found' });
        continue;
      }
      const { rect, index } = candidates.sort((a, b) =>
        a.rect.length * a.rect.width - b.rect.length * b.rect.width)[0];
      free.splice(index, 1,
        { x: rect.x + length, y: rect.y, length: rect.length - length, width },
        { x: rect.x, y: rect.y + width, length: rect.length, width: rect.width - width });
      placed.push({ ...unit, x: rect.x, y: rect.y });
    }
    return straightResult(placed, unplaced, container);
  }

  function straightResult(placed, unplaced, container) {
    const coverage = placed.reduce((sum, unit) => sum + unit.length * unit.width, 0);
    return { placed, unplaced, fill: coverage / (container.length * container.width) };
  }

  // A shorter but wider bundle can get stranded behind a narrow one in the
  // length-first pass. Try grouping by width so each lane has room for its widest frame.
  function arrangeLanes(units, container) {
    const gap = packing.clearanceMm;
    if (units.some(u => !(u.length > 0 && u.width > 0 && u.width <= container.doorWidth &&
        u.length + 2 * gap <= container.length))) return null;
    const ordered = [...units].sort((a, b) => b.width - a.width || b.length - a.length);
    const lanes = [];
    const placed = [];
    // Limit retries for large 40 ft plans. The original layout is still available.
    let budget = 2000;
    function fill(index, nextY) {
      if (index === ordered.length) return true;
      if (--budget < 0) return false;
      const unit = ordered[index];
      const tried = new Set();
      const count = lanes.length;
      for (let i = 0; i <= count; i++) {
        const fresh = i === count;
        const lane = fresh ? { x: gap, y: nextY } : lanes[i];
        if (lane.y + unit.width + gap > container.width || lane.x + unit.length + gap > container.length ||
            tried.has(lane.x)) continue;
        tried.add(lane.x);
        if (fresh) lanes.push(lane);
        placed.push({ ...unit, x: lane.x, y: lane.y });
        lane.x += unit.length + gap;
        if (fill(index + 1, fresh ? nextY + unit.width + gap : nextY)) return true;
        lane.x -= unit.length + gap;
        placed.pop();
        if (fresh) lanes.pop();
      }
      return false;
    }
    if (!fill(0, gap)) return null;
    return straightResult(placed, [], container);
  }

  function zipperGeometry(length, container) {
    const gap = packing.clearanceMm;
    const overlap = Math.max(0, 2 * length - (container.length - 2 * gap));
    // The timber adds depth only over the measured central span. Never
    // shrink that span to manufacture extra clearance at the bare ends.
    return { overlap, frameSpan: packing.frameLengthMm };
  }

  function zipperResult(placed, container, zipper) {
    const coverage = placed.reduce((sum, unit) =>
      sum + unit.length * unit.slabDepth + (unit.frameSpan ?? zipper.frameSpan) * (unit.width - unit.slabDepth), 0);
    return { placed, unplaced: [], fill: coverage / (container.length * container.width), zipper };
  }

  function arrangeUniformZipper(units, container) {
    const { length } = units[0];
    const gap = packing.clearanceMm;

    // The ends overlap. Any added packaging must lie inside the centered zone
    // outside that overlap, including the projection of the bottom supports.
    const geometry = zipperGeometry(length, container);
    const { frameSpan } = geometry;
    const widest = Math.max(...units.map(unit => unit.width));
    const thickest = Math.max(...units.map(unit => unit.slabDepth));
    // Same-bank frames are two pitches apart. The bare ends from opposite banks are one pitch apart.
    const pitch = Math.max((widest + gap) / 2, thickest + gap);
    const lanes = Math.min(Math.max(packing.zipperReferenceLanes, units.length),
      1 + Math.floor((container.width - 2 * gap - widest) / pitch));
    // The uniform pitch only checks bare ends against other bare ends.
    // If a frame reaches the opposite slab, use the full profile search.
    if ((length - frameSpan) / 2 < geometry.overlap + gap) return null;
    const across = widest + pitch * (lanes - 1);
    const bankStart = (container.width - across + widest) / 2;
    const rear = Math.ceil(Math.max(lanes, units.length) / 2);
    const parts = units.map((unit, index) => {
      const lane = index < rear ? 2 * index : 2 * (index - rear) + 1;
      return { unit, lane, center: bankStart + lane * pitch };
    });
    if (lanes < units.length) {
      const ordered = [...parts].sort((a, b) => a.lane - b.lane);
      ordered.forEach((part, index) => {
        part.center = gap + part.unit.width / 2;
        for (const prior of ordered.slice(0, index)) {
          const key = part.lane % 2 === prior.lane % 2 ? 'width' : 'slabDepth';
          part.center = Math.max(part.center, prior.center + (part.unit[key] + prior.unit[key]) / 2 + gap);
        }
      });
      const end = Math.max(...parts.map(({ unit, center }) => center + unit.width / 2));
      const extra = container.width - gap - end;
      if (extra < 0) return null;
      for (const part of parts) part.center += extra / 2;
    }
    const placed = parts.map(({ unit, lane, center }) => ({
      ...unit,
      x: lane % 2 ? container.length - gap - length : gap,
      y: center - unit.width / 2,
    }));
    return zipperResult(placed, container, geometry);
  }

  function arrangeStaggeredZipper(units, container, lanesOnly = false) {
    const gap = packing.clearanceMm;
    const profiles = units.map(unit => {
      const { frameSpan } = zipperGeometry(unit.length, container);
      const ends = [gap, container.length - gap - unit.length].map(x => ({
        x,
        parts: [
          { start: x, end: x + unit.length, width: unit.slabDepth },
          { start: x + (unit.length - frameSpan) / 2, end: x + (unit.length + frameSpan) / 2, width: unit.width },
        ],
      }));
      return { ends, frameSpan };
    });
    const area = profiles.reduce((sum, profile, i) => {
      const unit = units[i];
      return sum + unit.slabDepth * unit.length + (unit.width - unit.slabDepth) * profile.frameSpan;
    }, 0);
    if (area > (container.width - 2 * gap) * (container.length - 2 * gap)) return null;
    const positions = profiles.flatMap(({ ends }, i) =>
      ends.map((end, bank) => ({ ...end, i, bank, bit: 1 << i })));
    // Crosswise separation depends on which slab bodies and frame zones overlap lengthwise.
    const separations = positions.map(a => positions.map(b => {
      let minimum = 0;
      for (const left of a.parts) for (const right of b.parts) {
        if (left.end + gap > right.start && right.end + gap > left.start) {
          minimum = Math.max(minimum, (left.width + right.width) / 2 + gap);
        }
      }
      return minimum;
    }));

    // Reserve the same four lanes at each end from the first bundle onward.
    // Check every occupied lane against the actual slab and frame clearances.
    const laneCount = packing.zipperReferenceLanes;
    const rearCount = laneCount / 2;
    const laneWidth = packing.addedDepthMm + packing.maxBundleSlabs * packing.slabThicknessMm;
    const pitch = (container.width - 2 * gap - laneWidth) / (laneCount - 1);
    const laneParts = units.map((unit, i) => {
      const atDoor = i >= rearCount;
      const lane = atDoor ? (i - rearCount) * 2 + 1 : i * 2;
      return { p: 2 * i + Number(atDoor), lane, center: gap + laneWidth / 2 + lane * pitch };
    });
    const laneFit = parts => parts.every(({ p, center }, i) => center - units[i].width / 2 >= gap &&
        center + units[i].width / 2 + gap <= container.width &&
        parts.slice(0, i).every(prior => Math.abs(center - prior.center) + 1e-8 >= separations[p][prior.p]));
    const fromLanes = parts => {
      const length = units[0].length;
      const geometry = units.every(unit => unit.length === length) ? zipperGeometry(length, container) : { mixedDimensions: true };
      const placed = parts.map(({ p, center }, i) => ({ ...units[i], x: positions[p].x,
        y: center - units[i].width / 2, frameSpan: profiles[i].frameSpan }));
      return zipperResult(placed, container, geometry);
    };
    if (laneFit(laneParts)) return fromLanes(laneParts);
    // For a mixed load, adjust the gaps before changing the order or the end
    // of any bundle. A wider gap here can use spare room between other bundles.
    const across = [...laneParts].sort((a, b) => a.lane - b.lane);
    for (const [i, part] of across.entries()) {
      part.center = gap + units[positions[part.p].i].width / 2;
      for (const prior of across.slice(0, i)) {
        part.center = Math.max(part.center, prior.center + separations[prior.p][part.p]);
      }
    }
    if (laneFit(laneParts)) return fromLanes(laneParts);
    if (lanesOnly) return null;

    // For up to eight bundles, search both ends in crosswise order. The
    // minimum span through adjacent pairs is a lower bound. It can rule out
    // a branch, but only checks against ALL previous frames can accept one.
    const n = units.length;
    const half = units.map(unit => unit.width / 2);
    const tail = new Float64Array(n * (1 << n)).fill(-1);
    function minTail(i, mask) {
      if (!mask) return half[i];
      const key = mask * n + i;
      if (tail[key] >= 0) return tail[key];
      let best = Infinity;
      for (let j = 0; j < n; j++) {
        if (!(mask & (1 << j))) continue;
        // Either bank can be mirrored without changing the separation.
        const distance = Math.min(separations[2*i][2*j], separations[2*i][2*j+1]);
        best = Math.min(best, distance + minTail(j, mask ^ (1 << j)));
      }
      return tail[key] = best;
    }

    // Equal widths with identical separation requirements are interchangeable.
    const equivalent = units.map((unit, i) => {
      let previous = 0;
      for (let j = 0; j < i; j++) {
        if ((i < rearCount) === (j < rearCount) &&
            half[i] === half[j] && separations[2*i].every((d, k) => d === separations[2*j][k])) {
          previous |= 1 << j;
        }
      }
      return previous;
    });
    const parts = [];
    const seen = [];
    function search(mask, edge, starts, keepEnds) {
      if (!mask) {
        const placed = [];
        for (const part of parts) {
          const { i, x } = positions[part.p];
          placed[i] = { ...units[i], x, y: part.center - half[i], frameSpan: profiles[i].frameSpan };
        }
        return zipperResult(placed, container, { mixedDimensions: true });
      }
      // If the same remaining bundles had at least this much room at both
      // ends in a failed branch, changing the earlier order cannot help.
      const previous = seen[mask] ??= [];
      if (previous.some(row => starts.every((v, p) => row[p] <= v))) return null;
      const choices = [];
      for (let i = 0; i < n; i++) {
        if (!(mask & (1 << i)) || (mask & equivalent[i])) continue;
        const remaining = mask ^ (1 << i);
        const tailWidth = minTail(i, remaining);
        const earliest = Math.min(starts[2*i], starts[2*i+1]);
        if (earliest + half[i] + gap > container.width) return null;
        for (let p = 2*i; p <= 2*i+1; p++) {
          if (keepEnds ? p % 2 !== Number(i >= rearCount) : !parts.length && p % 2) continue;
          const center = starts[p];
          const nextEdge = Math.max(edge, center + half[i]);
          const bound = Math.max(nextEdge, center + tailWidth);
          if (bound + gap <= container.width) choices.push({ p, center, remaining, nextEdge, bound });
        }
      }
      choices.sort((a, b) => a.bound - b.bound || a.nextEdge - b.nextEdge);
      for (const choice of choices) {
        const { p, center, remaining, nextEdge } = choice;
        const nextStarts = starts.map((v, k) => remaining & positions[k].bit ?
          Math.max(v, center + separations[p][k]) : 0);
        parts.push(choice);
        const result = search(remaining, nextEdge, nextStarts, keepEnds);
        if (result) return result;
        parts.pop();
      }
      previous.push(starts);
      return null;
    }
    const mask = (1 << n) - 1;
    const starts = positions.map(pos => gap + half[pos.i]);
    const sameEnds = search(mask, 0, starts, true);
    if (sameEnds) return sameEnds;
    seen.length = 0;
    return search(mask, 0, starts, false);
  }

  function arrangeZipper(units, container, lanesOnly = false) {
    if (!container.zipper || !units.length || units.length > packing.zipperReferenceLanes ||
        units.some(unit => !(unit.length > 0 && unit.length <= packing.zipperMaxLengthMm) ||
          !(unit.slabDepth > 0 && unit.slabDepth < unit.width) || unit.width > container.doorWidth ||
          unit.length < packing.frameLengthMm)) return null;
    if (lanesOnly) return arrangeStaggeredZipper(units, container, true);
    const { length } = units[0];
    if (2 * length > container.length - 2 * packing.clearanceMm && units.every(unit => unit.length === length)) {
      return arrangeUniformZipper(units, container) ?? arrangeStaggeredZipper(units, container);
    }
    return arrangeStaggeredZipper(units, container);
  }

  function arrange(units, container) {
    const straightRowLength = (container.length - 2 * packing.clearanceMm) / 2;
    if (container.zipper && units.length && units.every(unit => unit.length > straightRowLength)) {
      const staggered = arrangeZipper(units, container, true);
      if (staggered) return staggered;
    }
    const straight = arrangeStraight(units, container);
    if (!straight.unplaced.length) return straight;
    return arrangeLanes(units, container) ?? arrangeZipper(units, container) ?? straight;
  }

  const draftKey = root?.LucraProjects?.keys.plan || 'lucra-container-plan-v1';
  const standard = () => ({ type: '20', limit: null, securing: null });
  const positive = (value, max) => Number.isFinite(Number(value)) && Number(value) > 0 && Number(value) <= max ? Number(value) : null;
  const securingKg = value => value === 0 || value === '0' ? 0 : positive(value, 10000);

  function validAdjustments(value, qty) {
    const slots = new Set();
    const sources = new Set();
    return (Array.isArray(value) ? value : []).filter(item => {
      if (!item || !Number.isInteger(item.slot) || item.slot < 1 || item.slot > (qty ?? 10000) || slots.has(item.slot) ||
          !Number.isInteger(item.source) || item.source < 1 || item.source > 10000 || sources.has(item.source) ||
          !Number.isInteger(item.slabs) || item.slabs < packing.minBundleSlabs || item.slabs >= packing.maxBundleSlabs) return false;
      slots.add(item.slot);
      sources.add(item.source);
      return true;
    }).map(({ slot, source, slabs }) => ({ slot, source, slabs }));
  }

  // Split records annotate existing bundle slots. They never create stock or placements.
  function splitRecords(records,lots) {
    const seen=new Set(),result=[];
    const valid=n=>Number.isInteger(n) && n>0 && n<=10000;
    const ids=new Map(lots.map(item=>[item.id,item.qty??10000]));
    for(const row of Array.isArray(records)?records.slice(0,100):[]) {
      if(!valid(row?.target) || !Array.isArray(row.parts))continue;
      const parts=[];
      let remaining=row.target;
      for(const part of row.parts.slice(0,100)) {
        if(!part)continue;
        const {id,number,source,slabs}=part,slot=id+':'+number;
        if(!ids.has(id) || !valid(number) || number>ids.get(id) || !valid(source) ||
          !valid(slabs) || slabs>packing.maxBundleSlabs || slabs>remaining || seen.has(slot))continue;
        seen.add(slot);
        remaining-=slabs;
        parts.push({id,number,source,slabs});
      }
      if(parts.length)result.push({target:row.target,parts});
    }
    return result;
  }

  function splitFacts(state,shipment,products) {
    const placed=new Map(shipment.used.flatMap(plan=>plan.units.map(u=>[u.lotId+':'+u.number,u])));
    return splitRecords(state.splits,state.lots).map(({target,parts})=>{
      const byLot=new Map();
      let estimated=0,unverified=0;
      for(const {id,number,source,slabs} of parts) {
        const unit=placed.get(id+':'+number),lot=products.get(id);
        const item=state.lots.find(item=>item.id===id);
        const needs=item.needs;
        const facts=decision(lot,needs,unit);
        const valid=unit && !isOtherUse(item,number) && unit.source===source && unit.slabs===slabs &&
          facts.stock==='available' && facts.matching===slabs && !facts.modelMismatch;
        const row=byLot.get(id)||{id,estimated:0,unverified:0};
        if(valid){row.estimated+=slabs;estimated+=slabs;}
        else {row.unverified+=slabs;unverified+=slabs;}
        byLot.set(id,row);
      }
      return {target,rows:[...byLot.values()],estimated,unverified,unfilled:target-estimated-unverified};
    });
  }

  function restoreDraft(raw) {
    const empty = { containers: [standard()], lots: [] };
    try {
      const saved = JSON.parse(raw ?? 'null');
      if (!Array.isArray(saved?.containers) || !Array.isArray(saved?.lots)) return empty;
      const containers = saved.containers.slice(0, 100).map(item => ({
        type: item?.type === '40' ? '40' : '20', limit: positive(item?.limit, 100000), securing: securingKg(item?.securing),
      }));
      const ids = new Set();
      const lots = [];
      for (const item of saved.lots.slice(0, 100)) {
        if (!item || typeof item.id !== 'string' || !/^drive-[A-Za-z0-9_-]{1,120}$/.test(item.id) || ids.has(item.id)) continue;
        if (item.qty != null && (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 10000)) continue;
        ids.add(item.id);
        const needs=sizing.requirements(item.needs);
        lots.push({ ...(needs ? {needs}:{}), id: item.id, qty: item.qty ?? null, adjustments: validAdjustments(item.adjustments, item.qty),
          ...(item.includeReserved === true ? { includeReserved: true } : {}) });
        setOtherUse(lots.at(-1),item.otherUse);
        if(Array.isArray(item.packingSize))lots.at(-1).packingSize=sizing.requirements(item.packingSize.slice(0,2))?.slice(0,2) || [];
      }
      const placements = Array.isArray(saved.placements) ? saved.placements.filter(entry =>
        entry && ids.has(entry.lotId) && Number.isInteger(entry.number) && entry.number > 0 && entry.number <= 10000 &&
        Number.isInteger(entry.source) && entry.source > 0 && entry.source <= 10000 &&
        Number.isInteger(entry.container) && entry.container >= 0 && entry.container < containers.length) : undefined;
      const destination = typeof saved.destination === 'string' ? saved.destination.trim().slice(0, 100) : '';
      const enquiries = (Array.isArray(saved.enquiries)?saved.enquiries:[]).slice(0,100)
        .filter(e=>typeof e?.id==='string' && /^drive-[A-Za-z0-9_-]{1,120}$/.test(e.id) &&
          Number.isInteger(e.slabs) && e.slabs>0 && e.slabs<=10000 && sizing.requirements(e.needs))
        .map(e=>({id:e.id,slabs:e.slabs,needs:sizing.requirements(e.needs)}));
      const splits=splitRecords(saved.splits,lots);
      return { ...(splits.length?{splits}:{}), ...(enquiries.length?{enquiries}:{}), containers: containers.length ? containers : empty.containers, lots, placements, ...(destination ? { destination } : {}) };
    } catch {
      return empty;
    }
  }

  function indexLots(records) {
    const products = new Map();
    for (const product of records) {
      const folder = product.stableFolderId || product.folderId;
      if (!folder) continue;
      const base = 'drive-' + folder;
      let id = product.bundleKey || base;
      for (let suffix = 2; products.has(id); suffix++) id = base + '-' + suffix;
      products.set(id, { ...product, units: bundlePlan(product) });
    }
    return products;
  }

  function quantity(state, id, lot) {
    const item = state.lots.find(entry => entry.id === id);
    if (!item) return 0;
    const total=sources(lot,item.needs,item.packingSize).length;
    return Math.min(item.qty ?? total,total);
  }

  function needsReservedConfirmation(state, id, lot) {
    return Boolean(lot?.reserved && !state.lots.some(item => item.id === id && item.includeReserved));
  }

  function setQuantity(state, id, lot, requested, includeReserved = false, request = null) {
    if (!lot || !Number.isInteger(requested)) return false;

    const index = state.lots.findIndex(entry => entry.id === id);
    const previous = state.lots[index];
    const needs = previous ? previous.needs : sizing.requirements(request);
    const total = sources(lot,needs,previous?.packingSize).length;
    const qty = Math.max(0,Math.min(requested,total));
    const before = previous ? Math.min(previous.qty ?? total,total) : 0;
    const grant = lot.reserved && includeReserved === true && !previous?.includeReserved;
    if (lot.reserved && qty > before && !previous?.includeReserved && !grant) return false;
    if ((!previous && !qty) || (previous?.qty === qty && !grant)) return false;
    if (!qty) state.lots.splice(index, 1);
    else if (previous) {
      previous.qty = qty;
      if(previous.otherUse)setOtherUse(previous,previous.otherUse);
      previous.adjustments = validAdjustments(previous.adjustments, qty);
      if (grant) previous.includeReserved = true;
    }
    else state.lots.push({ ...(needs ? {needs}:{}), id, qty, ...(grant ? { includeReserved: true } : {}) });
    if(state.splits && qty<before) {
      state.splits=splitRecords(state.splits,state.lots);
      if(!state.splits.length)delete state.splits;
    }
    return true;
  }

  function containerPlan(config) {
    const spec = equipment[config.type];
    const limit = Math.min(config.limit ?? spec.payload, spec.payload);
    return { config, spec, limit, units: [], kg: config.securing ?? 0, area: 0, layout: arrange([], spec) };
  }

  function spaceUsage(plans) {
    const withBundleSpaces = plans.filter(plan => plan.spec.bundleSpaces);
    if (withBundleSpaces.length && withBundleSpaces.length === plans.length) {
      const bundleSpaces = withBundleSpaces.reduce((sum, plan) => sum + plan.spec.bundleSpaces, 0);
      const filled = withBundleSpaces.reduce((sum, plan) => sum + Math.min(plan.units.length, plan.spec.bundleSpaces), 0);
      return { fill: filled / bundleSpaces, bundleSpaces };
    }
    const floorArea = plans.reduce((sum, plan) => sum + plan.spec.length * plan.spec.width, 0);
    const occupiedArea = plans.reduce((sum, plan) => sum + plan.layout.fill * plan.spec.length * plan.spec.width, 0);
    return { fill: floorArea ? occupiedArea / floorArea : 0, bundleSpaces: 0 };
  }

  function applyFitAlternative(state, waiting) {
    const item = state.lots.find(lot => lot.id === waiting?.unit.lotId);
    if (!item || !waiting.alternative) return false;
    const { slot, source, slabs } = waiting.alternative;
    item.adjustments = [...(item.adjustments ?? []).filter(change => change.slot !== slot), { slot, source, slabs }];
    return true;
  }

  function withinLimits(plan, units) {
    return (!plan.spec.bundleSpaces || plan.units.length + units.length <= plan.spec.bundleSpaces)
      && units.every(unit => Number.isFinite(unit.kg) && unit.kg > 0 && unit.length > 0)
      && plan.kg + units.reduce((sum, unit) => sum + unit.kg, 0) <= plan.limit + 1e-8;
  }

  function fits(plan, units) {
    return withinLimits(plan, units) && !arrange([...plan.units, ...units], plan.spec).unplaced.length;
  }

  // One immutable plan per suggestion pass. Equal-sized bundles can reuse the
  // geometry check, but each bundle still has to pass its own payload check.
  function suggestionCheck(plan) {
    const geometry = new Map();
    return unit => {
      if (!withinLimits(plan, [unit])) return false;
      const key = [unit.length, unit.width, unit.slabDepth].join('/');
      if (!geometry.has(key)) geometry.set(key, !arrange([...plan.units, unit], plan.spec).unplaced.length);
      return geometry.get(key);
    };
  }

  function explainFit(plan, unit) {
    if (plan.spec.bundleSpaces && plan.units.length >= plan.spec.bundleSpaces) {
      return [{ kind: 'bundle-count', limit: plan.spec.bundleSpaces }];
    }
    const issues = [];
    const excessKg = plan.kg + unit.kg - plan.limit;
    if (excessKg > 1e-8) issues.push({ kind: 'payload', excessKg });
    const { spec } = plan;
    const units = [...plan.units, unit];
    if (!arrange(units, spec).unplaced.length) return issues;
    const shortest = Math.min(...units.map(bundle => bundle.length));
    const gap = packing.clearanceMm;
    const requiredWidth = units.reduce((sum, bundle) => sum + bundle.width, (units.length + 1) * gap);
    if (units.length > 1 && 2 * shortest + 3 * gap > spec.length && requiredWidth > spec.width) {
      // Straight bundles cannot share a lane with the required gap.
      issues.push({ kind: 'width', requiredMm: requiredWidth, capacityMm: spec.width });
    } else {
      issues.push({ kind: 'floor', lengthMm: unit.length, widthMm: unit.width });
    }
    if (spec.zipper) {
      if (units.some(bundle => bundle.length > packing.zipperMaxLengthMm)) {
        issues.push({ kind: 'long', maxMm: packing.zipperMaxLengthMm });
      } else {
        issues.push({ kind: 'zipper-space', gapMm: packing.clearanceMm });
      }
    }
    return issues;
  }

  function resizeBundle(unit, slabs) {
    if (!unit?.slabAreas || slabs >= unit.slabs || slabs < packing.minBundleSlabs) return null;
    // Use the largest slabs in the estimated bundle so the smaller load is not understated.
    const slabAreas = [...unit.slabAreas].sort((a, b) => b - a).slice(0, slabs);
    const sqm = slabAreas.reduce((sum, area) => sum + area, 0);
    const slabDepth = slabs * packing.slabThicknessMm;
    return {
      ...unit, ...(unit.confirm!=null?{repack:true,confirm:true,tooSmall:unit.minimumPerSlab*slabs>sqm+1e-7,
        matching:unit.matching===unit.slabs?slabs:unit.matching===0?0:null}:{}),
      slabs, slabAreas, sqm, kg: sqm * packing.kgPerSqm + packing.frameKg,
      slabDepth, width: slabDepth + packing.addedDepthMm,
    };
  }

  function nextContainerConfig(state, index = state.containers.length - 1) {
    const { type, limit, securing } = state.containers[index] ?? standard();
    return { type, limit, securing };
  }

  function fitAlternative(unit, plans) {
    for (let slabs = unit.slabs - 1; slabs >= packing.minBundleSlabs; slabs--) {
      const resized = resizeBundle(unit, slabs);
      if (!resized) return null;
      const container = plans.findIndex(plan => fits(plan, [resized]));
      if (container >= 0) {
        return { container, slabs, slot: unit.number, source: unit.source, leftOut: unit.originalSlabs - slabs };
      }
    }
    return null;
  }

  function loadUnit(plan, unit) {
    plan.units.push(unit);
    plan.kg += unit.kg;
    plan.area += unit.sqm ?? 0;
    plan.layout = arrange(plan.units, plan.spec);
  }

  function planShipment(state, products, preferred = null) {
    const plans = state.containers.map(containerPlan);
    const unplaced = [];
    const pending = [];
    const selected = new Map();
    const available = new Map();
    const lots = new Map();
    const nextConfig = nextContainerConfig(state);
    const next = containerPlan(nextConfig);
    for (const item of state.lots) {
      const lot = products.get(item.id);
      const units=lot && sources(lot,item.needs,item.packingSize);
      if (!lot || (lot.reserved && !item.includeReserved) || !units.length) {
        const reason = !lot ? 'Lot unavailable' : lot.sold ? 'Sold · awaiting loading' : lot.inProduction ? 'In production' : lot.upcoming ? 'Upcoming' : lot.reserved && !item.includeReserved ? 'Reserved lot needs confirmation' : 'Bundle split needs review';
        unplaced.push({ lotId: item.id, count: item.qty, reason });
        continue;
      }
      const qty = quantity(state, item.id, lot);
      if (item.qty > qty) unplaced.push({ lotId: item.id, count: item.qty - qty, reason: 'Quantity no longer available' });
      const adjustments = validAdjustments(item.adjustments, qty).filter(change => resizeBundle(units[change.source - 1], change.slabs));
      const reserved = new Set(adjustments.map(change => change.source));
      const pool = units.map((unit, index) => ({
        ...unit, source: index + 1, originalSlabs: unit.slabs, lotId: item.id, example: Boolean(lot.example),
      }));
      const slots = new Map(adjustments.map(change => [change.slot, change]));
      const pinned=new Map();
      for(const [slot,source] of item.otherUse||[]){
        if(slot>qty || source>units.length || slots.has(slot) || reserved.has(source))continue;
        pinned.set(slot,source);
        reserved.add(source);
      }
      const choices = number => {
        if(pinned.has(number))return pool.filter(unit=>unit.source===pinned.get(number));
        const adjustment = slots.get(number);
        return adjustment ? [resizeBundle(pool.find(unit => unit.source === adjustment.source), adjustment.slabs)] :
          pool.filter(unit => !reserved.has(unit.source));
      };
      lots.set(item.id, { product:lot, needs:item.needs, qty, pool, choices, selection: Array(qty) });
    }
    function assign(lot, unit, number, plan) {
      const entry = { ...unit, number };
      lot.pool.splice(lot.pool.findIndex(item => item.source === unit.source), 1);
      lot.selection[number - 1] = entry;
      if (plan) loadUnit(plan, entry);
      else if (!entry.length || entry.kg == null) {
        unplaced.push({ lotId: entry.lotId, count: 1, reason: !entry.length ? 'Slab length unavailable' : 'Bundle weight unavailable' });
      } else {
        pending.push(entry);
        unplaced.push({ lotId: entry.lotId, count: 1, reason: 'Awaiting a fit decision' });
      }
    }
    // Restore previously placed bundles before filling gaps with pending or new bundles.
    for (const { lotId, number, source, container } of state.placements ?? []) {
      const lot = lots.get(lotId);
      const plan = plans[container];
      if (!lot || !plan || number > lot.qty || lot.selection[number - 1]) continue;
      const unit = lot.choices(number).find(choice => choice?.source === source);
      if (unit && fits(plan, [unit])) assign(lot, unit, number, plan);
    }
    for (const [id, lot] of lots) {
      for (let number = 1; number <= lot.qty; number++) {
        if (lot.selection[number - 1]) continue;
        const choices = lot.choices(number);
        let unit;
        // Only the new bundle gets a preferred destination. Keep the placements
        // of the rest of the shipment intact across tabs and page reloads.
        const target = preferred?.lotId === id && number >= preferred.first ? plans[preferred.container] : null;
        const candidates = target ? [target, ...plans.filter(plan => plan !== target)] : plans;
        // Keep source numbers stable for links. Prefer a suitable remaining unit
        // over a conflicting one, even if the latter would fit closer to the door.
        const ranks = choices.map(u=>lot.needs ? decision(lot.product,lot.needs,u).rank : 0);
        let plan;
        for (const rank of [...new Set(ranks)].sort()) {
          plan = candidates.find(candidate => {
            unit = choices.find((choice,i) => ranks[i]===rank && fits(candidate,[choice]));
            return Boolean(unit);
          });
          if (plan) break;
        }
        unit ??= choices[0]?.confirm!=null ? choices[0] : choices.at(-1);
        assign(lot, unit, number, plan);
      }
      selected.set(id, lot.selection);
      available.set(id, lot.pool);
    }
    const used = plans.filter(plan => plan.units.length);
    const waiting = pending.map(unit => {
      const alternative = fitAlternative(unit, plans);
      const comparedContainer = alternative?.container ?? plans.length - 1;
      const canAddContainer = fits(next, [unit]);
      return { unit, comparedContainer, issues: explainFit(plans[comparedContainer], unit), alternative, canAddContainer, nextType: nextConfig.type,
        nextIssues: canAddContainer ? [] : explainFit(next, unit) };
    });
    return { plans, unplaced, waiting, selected, available, used };
  }

  function planAfterBundleChange(state, products, { entering = [], removing = false, preferred = null } = {}) {
    let shipment = planShipment(state, products, preferred);
    const added = new Set(entering);
    while (added.size && state.containers.length < 100) {
      const overflow = shipment.waiting.find(({ unit, canAddContainer, alternative }) =>
        canAddContainer && !alternative && added.has(unit.lotId + ':' + unit.number));
      if (!overflow) break;
      const config = nextContainerConfig(state);
      const container = state.containers.push(config) - 1;
      rememberPlacements(state, shipment.plans);
      const { lotId, number, source } = overflow.unit;
      state.placements.push({ lotId, number, source, container });
      shipment = planShipment(state, products, preferred);
    }
    return removing ? removeEmptyContainers(state, products, shipment) : shipment;
  }

  function rememberPlacements(state, plans) {
    state.placements = plans.flatMap((plan, container) =>
      plan.units.map(({ lotId, number, source }) => ({ lotId, number, source, container })));
  }

  function removeEmptyContainers(state, products, shipment) {
    const surviving = shipment.used.length ? shipment.used : shipment.plans.slice(0, 1);
    if (surviving.length === shipment.plans.length) return shipment;
    state.containers = surviving.map(plan => plan.config);
    rememberPlacements(state, surviving);
    return planShipment(state, products);
  }

  function planSavedShipment(state, products) {
    const shipment = planShipment(state, products);
    return state.placements ? shipment : removeEmptyContainers(state, products, shipment);
  }

  function findBundleMove(plans) {
    for (let to = 0; to < plans.length - 1; to++) {
      for (let from = plans.length - 1; from > to; from--) {
        const destination = { ...plans[to], units: [...plans[to].units] };
        const source = plans[from];
        const units = [];
        for (const unit of [...source.units].sort((a, b) => a.kg - b.kg)) {
          if (!fits(destination, [unit])) continue;
          units.push(unit);
          destination.units.push(unit);
          destination.kg += unit.kg;
        }
        const remaining = source.units.filter(unit => !units.includes(unit));
        if (units.length && (!remaining.length || fits(containerPlan(source.config), remaining))) return { from, to, units };
      }
    }
    return null;
  }

  function moveBundles(state, products, shipment, move) {
    const plans = shipment.plans.map((plan, i) => ({ ...plan, units:
      i === move.to ? [...plan.units, ...move.units] :
        i === move.from ? plan.units.filter(unit => !move.units.includes(unit)) : plan.units }));
    rememberPlacements(state, plans);
    return removeEmptyContainers(state, products, planShipment(state, products));
  }

  function optimizeShipment(state, products, shipment) {
    const units = [...shipment.selected.values()].flat().filter(unit => unit.kg != null && unit.length > 0);
    const orders = [
      (a, b) => b.length * b.width - a.length * a.width || b.kg - a.kg,
      (a, b) => b.kg - a.kg || b.length - a.length,
      (a, b) => a.kg - b.kg || a.width - b.width,
      (a, b) => b.length - a.length || b.width - a.width,
    ];
    const score = plans => {
      const counts = plans.map(plan => plan.units.length);
      return [counts.reduce((sum, qty) => sum + qty, 0), -counts.filter(Boolean).length, ...counts];
    };
    let best = shipment.plans;
    let bestScore = score(best);
    for (const order of orders) {
      const candidate = state.containers.map(containerPlan);
      for (const unit of [...units].sort(order)) {
        const plan = candidate.find(container => fits(container, [unit]));
        if (plan) loadUnit(plan, unit);
      }
      const candidateScore = score(candidate);
      const difference = candidateScore.findIndex((value, i) => value !== bestScore[i]);
      if (difference < 0 || candidateScore[difference] < bestScore[difference]) continue;
      best = candidate;
      bestScore = candidateScore;
    }
    const changed = best !== shipment.plans || shipment.plans.length > Math.max(1, shipment.used.length);
    if (!changed) return { shipment, changed };
    rememberPlacements(state, best);
    return { shipment: removeEmptyContainers(state, products, planShipment(state, products)), changed };
  }

  const api = { decision, bundleDecision, bundleFacts, setOtherUse, isOtherUse, candidate, splitFacts, resizeBundle, loadFacts, areaProgress, addEnquiry, describeNeeds:sizing.describe, sources, packing, equipment, enquiryOnly, bundlePlan, arrange, zipperGeometry, draftKey, standard, positive, securingKg, restoreDraft, indexLots, quantity, setQuantity, needsReservedConfirmation, fits, suggestionCheck, planShipment, planSavedShipment, planAfterBundleChange, rememberPlacements, findBundleMove, moveBundles, optimizeShipment, nextContainerConfig, applyFitAlternative, spaceUsage };
  if (typeof module === 'object') module.exports = api;
  else root.LucraContainerCore = api;
})(globalThis);
