/* Lot-level curation. No network, storage, or changes to the source snapshot. */
(function(root) {
  const colours = ['White','Black','Grey','Beige','Brown','Green','Red','Blue','Yellow','Gold','Multicolour'];
  // Specific accent shades are searchable without expanding the base swatch palette.
  const accentColours = [...colours,'Almond','Amber','Bronze','Burgundy','Caramel','Charcoal',
    'Copper','Cream','Honey','Ivory','Peach','Pink','Purple','Rust','Silver','Tan','Taupe','Terracotta','Violet'];
  const patterns = ['Fine veins','Bold veins','Brecciated','Cloudy','Linear','Uniform'];
  const intensities = ['Subtle','Moderate','Dramatic'];
  const allowed = new Set(['id','family','baseColour','veinColours','verified','inProduction','colours','patterns','intensity']);
  const identity = lot => lot.stableFolderId || lot.folderId;
  // Read the original lot name too, including text after its block code.
  // Match a separate word (including beside a dash), never "unsold".
  const soldWord = /(?:^|[^\p{L}\p{N}])sold(?=$|[^\p{L}\p{N}])/iu;
  const hasSoldMarker = lot => soldWord.test(lot.folderName || '') || soldWord.test(lot.name || '');
  function withoutSold(name) {
    return String(name || '').replace(/(^|[^\p{L}\p{N}])sold(?=$|[^\p{L}\p{N}])/giu, '$1')
      .replace(/\(\s*\)|\[\s*\]/g,' ').replace(/^[\s_.,:;|/–—-]+|[\s_.,:;|/–—-]+$/g,'')
      .replace(/^(?:reserved|reseved)\b[\s_–—-]*/i,'').replace(/\s+/g,' ').trim();
  }
  const status = lot => lot.sold ? 'sold' : lot.reserved ? 'reserved' : lot.inProduction ? 'production' : lot.upcoming ? 'upcoming' : 'available';
  // The leading Z marks a non-stock lot. Test the source before formatting its public block.
  const hasUpcomingMarker = lot => /^\s*z\d+(?=$|[\s_–—-])/i.test(lot.folderName || lot.name || '');

  const familyKey = name => String(name || '').normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();

  // Temporary customer hold. Remove the material here to restore it on the next publish.
  // Numbered folders (Z01 etc.) get their material from the parent group.
  const customerHolds = ['bluetta iceberg'];
  function onCustomerHold(value) {
    const words = ' ' + String(value || '').toLowerCase().replace(/[^a-z0-9]+/g,' ') + ' ';
    return customerHolds.some(name => words.includes(' '+name+' ') || words.includes(' '+name+'s '));
  }
  function customerSnapshot({syncedAt, products}) {
    // Only publish the catalogue fields. Staff reports and history can contain lot names.
    return {syncedAt, products:products.filter(lot =>
      ![lot.groupName,lot.name,lot.folderName].some(onCustomerHold))};
  }

  function validate(entries) {
    if (!Array.isArray(entries)) throw Error('Expected a list of lot assignments.');
    const ids = new Set();
    for (const entry of entries) {
      if (entry && Object.hasOwn(entry,'folderColour')) {
        const key = 'rule:' + entry.folderColour;
        const exclusions = entry.excludeFamilies;
        if (entry.verified !== true || !colours.includes(entry.folderColour) || ids.has(key) ||
            !Array.isArray(exclusions) || exclusions.some(v => typeof v !== 'string' || !familyKey(v)) ||
            Object.keys(entry).some(k => !['verified','folderColour','excludeFamilies'].includes(k))) {
          throw Error('Invalid or unverified folder colour rule');
        }
        ids.add(key);
        continue;
      }
      const family = familyKey(entry?.family);
      if (entry && Object.hasOwn(entry,'family') && !family) throw Error('Missing family name');
      if (family && (typeof entry.family !== 'string' || entry.id || !entry.baseColour ||
          Object.keys(entry).some(k => !['family','verified','baseColour','veinColours'].includes(k)))) {
        throw Error('Family defaults require a verified base colour only, with optional veins.');
      }
      const id = family ? 'family:' + family : entry?.id;
      if (typeof id !== 'string' || (!family && !/^[a-zA-Z0-9_-]+$/.test(id)) || id.startsWith('drive-') || ids.has(id)) {
        throw Error('Invalid or duplicate stable folder ID: ' + id);
      }
      ids.add(id);
      for (const key of Object.keys(entry)) if (!allowed.has(key)) throw Error(id + ': unknown field ' + key);
      if (entry.verified !== true) throw Error(id + ': verify the assignment before adding it.');
      if ('inProduction' in entry && entry.inProduction !== true) throw Error(id + ': remove inProduction when released.');
      if ('baseColour' in entry && !colours.includes(entry.baseColour)) throw Error(id + ': invalid base colour');
      if ('veinColours' in entry && !entry.baseColour) throw Error(id + ': confirm a base first');
      for (const [key, choices] of [['veinColours',accentColours],['colours',colours],['patterns',patterns]]) {
        if (!(key in entry)) continue;
        const values = entry[key];
        if (!Array.isArray(values) || !values.length || values.some(v => !choices.includes(v)) || new Set(values).size !== values.length)
          throw Error(id + ': invalid or duplicate ' + key);
      }
      if ('intensity' in entry && !intensities.includes(entry.intensity)) throw Error(id + ': invalid intensity');
      if (!(entry.inProduction || entry.baseColour || entry.colours || entry.patterns || entry.intensity)) throw Error(id + ': empty assignment');
    }
  }

  function apply(records, entries, familyOf = lot => familyKey(lot.name)) {
    validate(entries);
    const families = new Map(entries.filter(e => e.family).map(e => [familyKey(e.family),e]));
    const rules = new Map(entries.filter(e => e.folderColour).map(e =>
      [e.folderColour,new Set(e.excludeFamilies.map(familyKey))]));
    function approvedFolderBase(lot,key) {
      if (!rules.size || !lot.folderName) return null;
      const words = familyKey(lot.folderName).split(' ');
      const cues = colours.filter(value => words.includes(value.toLowerCase()));
      if (cues.length !== 1) return null;
      const exceptions = rules.get(cues[0]);
      return exceptions && !exceptions.has(key) ? {baseColour:cues[0]} : null;
    }
    const byId = new Map(entries.filter(e => e.id).map(entry => [entry.id,entry]));
    const matches = new Map();
    for (const lot of records) {
      const id = identity(lot);
      if (id) matches.set(id, (matches.get(id) || 0) + 1);
    }
    return records.map(lot => {
      const sold = hasSoldMarker(lot);
      if (sold) lot = {...lot, name:withoutSold(lot.name) || lot.code || lot.name, reserved:false};
      const id = identity(lot);
      // A current folder ID cannot override a migrated stable ID. Never
      // resolve a duplicate by list order, material name, or block code.
      const entry = matches.get(id) === 1 ? byId.get(id) : null;
      const existing = Array.isArray(lot.colourTags) ? lot.colourTags.map(v => typeof v === 'string' ? v.trim() : '') : [];
      // Legacy tags have no roles. Keep them for display and review, never
      // silently treat the first element of an unordered list as the base.
      const legacy = colours.filter(v => (entry?.colours || existing).includes(v));
      const explicit = entry?.baseColour ? entry : colours.includes(lot.baseColour) ? lot : null;
      const family = familyOf(lot);
      const source = explicit || (!legacy.length && (families.get(family) || approvedFolderBase(lot,family)));
      const baseColour = source?.baseColour || null;
      const veinColours = accentColours.filter(v => baseColour && Array.isArray(source?.veinColours) && source.veinColours.includes(v));
      return {
        ...lot, baseColour, veinColours,
        sold,
        inProduction: !sold && !lot.reserved && entry?.inProduction === true,
        upcoming: !sold && !lot.reserved && !entry?.inProduction && hasUpcomingMarker(lot),
        colourTags: [...new Set([...legacy,...(baseColour ? [baseColour] : []),...veinColours])],
        patternTags: patterns.filter(v => (entry?.patterns || lot.patternTags || []).includes(v)),
        visualIntensity: entry?.intensity || (intensities.includes(lot.visualIntensity) ? lot.visualIntensity : null),
      };
    });
  }
  const api = { familyKey, colours, accentColours, patterns, intensities, identity, status, validate, apply, onCustomerHold, customerSnapshot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LucraLotMetadata = api;
})(typeof window !== 'undefined' ? window : this);
