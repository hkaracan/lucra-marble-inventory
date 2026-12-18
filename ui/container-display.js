(() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const lotLabel = lot => lot ? lot.name + (lot.code && lot.code !== '—' ? ' · Block ' + lot.code : '') : 'Unavailable lot';
  const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;
  const bundleEstimate = unit => `${plural(unit.slabs, 'slab')} · ${Number.isFinite(unit.kg)
    ? `≈${Math.round(unit.kg).toLocaleString('en-GB')} kg` : 'Weight unavailable'}`;
  const colors = ['#79ddd2', '#f2bc86', '#a9cafa', '#d7bdf3', '#b7d98e', '#efa9ad', '#f3da91', '#f3b4dc'];
  const planColors = new Map();
  function assignLotColors(shipment) {
    planColors.clear();
    const groups = shipment.plans.map(plan => new Set(plan.units.map(unit => unit.lotId)));
    for (const id of shipment.selected.keys()) {
      const neighbours = groups.filter(group => group.has(id)).flatMap(group => [...group]);
      const taken = new Set(neighbours.map(key => planColors.get(key)));
      const preferred = lotColor(id);
      const unused = colors.filter(color => !taken.has(color));
      const fresh = unused.filter(color => ![...planColors.values()].includes(color));
      const options = fresh.length ? fresh : unused;
      planColors.set(id, options.includes(preferred) ? preferred : options[0] ?? preferred);
    }
  }
  function lotColor(id) {
    if (planColors.has(id)) return planColors.get(id);
    let index = 0;
    for (const char of id) index = (31 * index + char.charCodeAt(0)) % colors.length;
    return colors[index];
  }
  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M7 9v6m5-6v6m5-6v6"/></svg>';
  const reservedLabel = '<span class="cb-reserved-label">Reserved · availability unconfirmed</span>';

  function capacityIcon(fill, count, needsReview, canMoveBundles) {
    const fullRibs = Math.round(fill * 8);
    const ribs = Array.from({ length: 8 }, (_, i) =>
      `<rect x="${6.9 + i * 3}" y="9.4" width="1.65" height="9.2" rx=".4" fill="currentColor" opacity="${i < fullRibs ? '1' : '.24'}"/>`).join('');
    return `<svg viewBox="0 0 36 27" fill="none" aria-hidden="true">
      <rect x="3.5" y="6" width="29" height="16" rx="1" stroke="currentColor" stroke-width="1.75"/>
      ${ribs}
      <path d="M3.5 22v2h3.5m22 0h3.5v-2" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      ${needsReview ? '<circle cx="4" cy="23" r="3" fill="#a34b33" stroke="#fff" stroke-width="1.1"/>' : ''}
    </svg>${count > 1 ? `<span class="cb-cart-count" aria-hidden="true">${count}</span>` : ''}
    ${canMoveBundles ? '<span class="cb-cart-move" aria-hidden="true">←</span>' : ''}`;
  }

  function automaticContainerTitle(first, count) {
    return count === 1 ? `Container ${first} added automatically` : `${count} containers added automatically`;
  }

  function bundleMoveDecision(move) {
    if (!move) return '';
    const count = move.units.length;
    return `<div class="cb-move-decision">
      <p>${plural(count, 'bundle')} can move from Container ${move.from + 1} to Container ${move.to + 1}.</p>
      <button type="button" class="cb-secondary" data-cb-fit="move">Move ${plural(count, 'bundle')}</button>
    </div>`;
  }

  function confirmReservedLot(lot) {
    const dialog = document.createElement('dialog');
    dialog.className = 'cb-reserved-dialog';
    dialog.setAttribute('aria-labelledby', 'cbReservedTitle');
    dialog.setAttribute('aria-describedby', 'cbReservedText');
    dialog.innerHTML = `<form method="dialog">
      <h2 id="cbReservedTitle">Reserved lot</h2>
      <p id="cbReservedText"><strong>${escape(lotLabel(lot))}</strong> is reserved. You can include it in the estimate while Lucra Marble confirms availability.</p>
      <div class="cb-reserved-actions"><button value="cancel" autofocus>Cancel</button><button class="cb-reserved-add" value="add">Add anyway</button></div>
    </form>`;
    return new Promise(resolve => {
      dialog.addEventListener('close', () => {
        dialog.remove();
        resolve(dialog.returnValue === 'add');
      }, { once: true });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  function bundleEstimates(units) {
    if (!units.length) return '';
    return `<ul class="cb-bundle-estimates" role="list" aria-label="Estimated packed weight by bundle">${units.map(unit =>
      `<li title="Bundle ${unit.number}">${bundleEstimate(unit)}</li>`).join('')}</ul>`;
  }

  function fitReason(issue) {
    if (issue.kind === 'bundle-count') return `This container has reached its ${issue.limit}-bundle limit.`;
    if (issue.kind === 'payload') return `The bundle would exceed the payload by ${Math.ceil(issue.excessKg - 1e-8).toLocaleString('en-GB')} kg.`;
    if (issue.kind === 'width') return `Straight placement needs ${issue.requiredMm / 10} cm across the floor including gaps. The interior is ${issue.capacityMm / 10} cm wide.`;
    if (issue.kind === 'long') return `Zipper placement above ${issue.maxMm / 10} cm needs warehouse review.`;
    if (issue.kind === 'zipper-space') return `No staggered layout was found with ${issue.gapMm / 10} cm clearances around the slab bodies and frames.`;
    return `There’s no floor position for a ${issue.lengthMm / 10} × ${issue.widthMm / 10} cm bundle.`;
  }

  function longSlabNote(plan) {
    const max = window.LucraContainerCore.packing.zipperMaxLengthMm;
    return plan.spec.zipper && plan.units.some(unit => unit.length > max)
      ? `Slabs over ${max / 10} cm need warehouse review for zipper loading.` : '';
  }

  function fitDecision(shipment, products) {
    const first = shipment.waiting[0];
    if (!first) return '';
    const { unit, comparedContainer, issues, alternative, canAddContainer, nextIssues } = first;
    return `<section class="cb-fit-decision" aria-labelledby="cbFitTitle">
      <h3 id="cbFitTitle">${plural(shipment.waiting.length, 'bundle')} waiting for space</h3>
      <p>${escape(lotLabel(products.get(unit.lotId)))} · Bundle ${unit.number} · ${bundleEstimate(unit)}</p>
      <p><strong>Container ${comparedContainer + 1}</strong> · ${escape(issues.map(fitReason).join(' '))}</p>
      ${issues[0]?.kind === 'bundle-count' && nextIssues.length ?
        `<p><strong>New ${first.nextType} ft container</strong> · ${escape(nextIssues.map(fitReason).join(' '))}</p>` : ''}
      ${alternative ? `<p><strong>${plural(alternative.slabs, 'slab')} can fit in Container ${alternative.container + 1}.</strong>
        ${plural(alternative.leftOut, 'slab')} would stay out of this load.</p>` : ''}
      <div class="cb-fit-actions">
        ${alternative ? `<button type="button" class="cb-primary" data-cb-fit="resize">Use ${alternative.slabs} slabs</button>` : ''}
        ${canAddContainer && shipment.plans.length < 100 ? `<button type="button" class="cb-secondary" data-cb-fit="add-container">Add another ${first.nextType} ft</button>` : ''}
      </div>
      </section>`;
  }

  function quantityMarkup(qty, max, label, reserved = false, missingSize = false, detail = false) {
    if (!max) return '';
    const safe = escape(label);
    const warningClass = reserved || missingSize ? ' cb-lot-reserved' : '';
    const sizeWarning = missingSize ? '. Slab dimensions needed for packing' : '';
    if (!qty) {
      const action = detail ? `Add to container: one estimated bundle of ${safe}` : `Add one estimated bundle of ${safe} to container`;
      return `<button type="button" class="cb-quick-add${warningClass}" data-cb-quantity="1" aria-label="${action}${sizeWarning}" title="${missingSize ? 'Add for review · Slab dimensions needed' : 'Add to container'}">${icon}${detail ? '<span>Add to container</span>' : ''}${!detail || missingSize ? `<span aria-hidden="true">${missingSize ? '!' : '+'}</span>` : ''}</button>`;
    }
    return `<div class="cb-stepper${warningClass}" role="group" aria-label="Bundle quantity for ${safe}${reserved ? '. Availability unconfirmed' : ''}${sizeWarning}">
      <span class="cb-stepper-label">${missingSize ? 'Size needed' : reserved && !detail ? 'Reserved · Bundles' : 'Bundles'}</span>
      <div class="cb-stepper-controls">
        <button type="button" data-cb-quantity="-1" aria-label="Remove one bundle of ${safe}">−</button>
        <output aria-label="Selected bundles">${qty}</output>
        <button type="button" data-cb-quantity="1" aria-label="Add one more bundle of ${safe}" aria-disabled="${qty >= max}" title="${qty >= max ? 'All estimated bundles selected' : 'Add a bundle'}">+</button>
      </div>
    </div>`;
  }

  // Keep bundle details readable on narrow screens and available by keyboard.
  function bindDiagram(parent) {
    function inspect(diagram, index) {
      const picker = diagram.querySelector('.cb-inspect');
      if (!picker) return;
      picker.value = index;
      const selected = picker.selectedOptions[0];
      diagram.querySelector('.cb-inspection').textContent = selected?.dataset.detail || '';
      for (const shape of diagram.querySelectorAll('[data-shape]')) {
        shape.classList.toggle('cb-inspect-muted', !!index && shape.dataset.shape !== index);
        shape.classList.toggle('cb-inspect-active', shape.dataset.shape === index);
      }
    }
    parent.addEventListener('change', event => {
      if (event.target.matches('.cb-inspect')) inspect(event.target.closest('.cb-diagram'), event.target.value);
    });
    parent.addEventListener('click', event => {
      const svg = event.target.closest('.cb-diagram svg');
      if (!svg) return;
      const diagram = svg.closest('.cb-diagram');
      const index = event.target.closest('[data-shape]')?.dataset.shape || '';
      inspect(diagram, diagram.querySelector('.cb-inspect')?.value === index ? '' : index);
    });
  }

  function floorDiagram(spec, layout, products, entering = [], suffix = 'main', leaving = []) {
    let sequence = 0;
    const { zipper } = layout;
    const heading = zipper?.mixedDimensions ? 'Estimated mixed zipper layout' : zipper ? 'Estimated zipper layout' : layout.placed.length ? 'Straight rows' : 'Top view';
    const placed = `${layout.placed.length} ${layout.placed.length === 1 ? 'bundle' : 'bundles'} placed`;
    const inspectable = layout.placed.length && (suffix === 'main' || suffix === 'Cart');
    const options = [];
    const bundleShapes = layout.placed.map((unit, index) => {
      const lot = products.get(unit.lotId);
      const label = lot.example ? 'Test' : lot.code && lot.code !== '—' ? lot.code : lot.name;
      const color = lot.example ? colors[(unit.number - 1) % colors.length] : lotColor(unit.lotId);
      const key = unit.lotId + ':' + unit.number;
      const direction = leaving.includes(key) ? 'out' :
        entering.includes(unit.lotId) || entering.includes(key) ? 'in' : '';
      const animation = direction ? `class="cb-bundle-${direction}" style="--entry-x:${spec.length - unit.x + 35}px;--entry-delay:${Math.min(sequence++ * 55, 220)}ms"` : '';
      const middle = unit.x + unit.length / 2;
      const bodyY = unit.y + (unit.width - unit.slabDepth) / 2;
      const frameSpan = unit.frameSpan ?? zipper?.frameSpan ?? unit.length;
      const frameX = middle - frameSpan / 2;
      const name = escape(`${lotLabel(lot)} · Bundle ${unit.number}`);
      const detail = `${bundleEstimate(unit)} · ${unit.length / 10} × ${unit.width / 10} cm${zipper ? ` · ${frameSpan / 10} cm frame zone` : ''}`;
      if (inspectable) {
        const ref = lot.code && lot.code !== '—' ? escape(lot.code) + ' · ' : '';
        const material = escape(lot.name);
        options.push(`<option value="${index + 1}" data-detail="${material} · ${detail}">${ref}Bundle ${unit.number} · ${material}</option>`);
      }
      return `<g data-bundle-lot="${escape(unit.lotId)}" data-shape="${index + 1}" ${animation}><title>${name} · ${detail}</title>
        <rect x="${unit.x + 8}" y="${bodyY + 8}" width="${Math.max(1, unit.length - 16)}" height="${unit.slabDepth - 16}" fill="${color}" rx="24"/>
        <rect x="${frameX}" y="${unit.y + 10}" width="${frameSpan}" height="${unit.width - 20}" fill="${color}" fill-opacity=".31" stroke="${color}" stroke-width="18" stroke-dasharray="58 40" rx="30"/>
        <text x="${middle}" y="${unit.y + unit.width / 2 + 12}" fill="#152b2b" text-anchor="middle" dominant-baseline="middle" font-size="${Math.min(180, unit.slabDepth * .87, (unit.length - 100) / ((label.length + 5) * .61))}" font-weight="700">${escape(label)} · ${unit.number}</text></g>`;
    }).join('');
    return `<div class="cb-diagram">
      <p class="cb-diagram-title">${heading}${layout.placed.length ? `<span>${window.LucraContainerCore.packing.clearanceMm / 10} cm min. clearance</span>` : ''}</p>
      <div class="cb-diagram-ends"><span>Closed end</span><span>Door end →</span></div>
      <div class="cb-floor-viewport"><svg viewBox="-35 -35 ${spec.length + 230} ${spec.width + 70}" role="img" aria-label="${zipper ? heading : 'Scaled container floor'} with ${placed}">
        <defs>
          <pattern id="cbFloorGrid${suffix}" width="250" height="250" patternUnits="userSpaceOnUse">
            <path d="M250 0H0V250" fill="none" stroke="#6a8b8a" stroke-opacity=".35" stroke-width="12"/>
          </pattern>
          <clipPath id="cbFloorClip${suffix}"><rect width="${spec.length}" height="${spec.width}" rx="36"/></clipPath>
        </defs>
        <rect width="${spec.length}" height="${spec.width}" rx="36" fill="#223f40"/>
        <rect width="${spec.length}" height="${spec.width}" rx="36" fill="url(#cbFloorGrid${suffix})"/>
        <g clip-path="url(#cbFloorClip${suffix})">${bundleShapes}</g>
        <path d="M${spec.length} 0H0V${spec.width}H${spec.length}" fill="none" stroke="#94b3b1" stroke-width="25" stroke-linejoin="round"/>
        <path d="M${spec.length} 0l150 150m-150 ${spec.width - 150}l150 -150" fill="none" stroke="#b7d5d1" stroke-width="32" stroke-linecap="round"/>
        <path d="M${spec.length} 70V${spec.width - 70}" stroke="#95b9b3" stroke-width="20" stroke-dasharray="96 75"/>
      </svg></div>
      <div class="cb-diagram-legend" aria-label="Diagram legend"><span><i></i> Slab body</span><span><i></i> ${zipper ? 'Frame allowance' : 'Reserved footprint'}</span></div>
      <p class="cb-diagram-caption">${spec.length / 1000} × ${spec.width / 1000} m interior${zipper?.mixedDimensions ?
        ' · Frame allowance shown for each bundle' : zipper ? ` · ${zipper.frameSpan / 10} cm centered frame allowance` : ''}</p>
      ${inspectable ? `<select class="cb-inspect" aria-label="Inspect a bundle">
        <option value="">Inspect a bundle…</option>${options.join('')}</select>
        <p class="cb-inspection" role="status"></p>` : ''}
    </div>`;
  }

  window.LucraContainerDisplay = { bindDiagram, assignLotColors, escape, icon, capacityIcon, automaticContainerTitle, bundleMoveDecision, confirmReservedLot, reservedLabel, bundleEstimates, fitReason, fitDecision, longSlabNote, lotColor, lotLabel, plural, quantityMarkup, floorDiagram };
})();
