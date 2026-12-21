/* Lot-level curation. No network, storage, or changes to the source snapshot. */
(function(root) {
  const colours = ['White','Black','Grey','Beige','Brown','Green','Red','Blue','Yellow','Multicolour'];
  const patterns = ['Fine veins','Bold veins','Brecciated','Cloudy','Linear','Uniform'];
  const intensities = ['Subtle','Moderate','Dramatic'];
  const allowed = new Set(['id','verified','inProduction','colours','patterns','intensity']);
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
      const id = entry?.id;
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(id) || id.startsWith('drive-') || ids.has(id)) {
        throw Error('Invalid or duplicate stable folder ID: ' + id);
      }
      ids.add(id);
      for (const key of Object.keys(entry)) if (!allowed.has(key)) throw Error(id + ': unknown field ' + key);
      if (entry.verified !== true) throw Error(id + ': verify the assignment before adding it.');
      if ('inProduction' in entry && entry.inProduction !== true) throw Error(id + ': remove inProduction when released.');
      for (const [key, choices] of [['colours',colours],['patterns',patterns]]) {
        if (!(key in entry)) continue;
        const values = entry[key];
        if (!Array.isArray(values) || !values.length || values.some(v => !choices.includes(v)) || new Set(values).size !== values.length)
          throw Error(id + ': invalid or duplicate ' + key);
      }
      if ('intensity' in entry && !intensities.includes(entry.intensity)) throw Error(id + ': invalid intensity');
      if (!(entry.inProduction || entry.colours || entry.patterns || entry.intensity)) throw Error(id + ': empty assignment');
    }
  }

  function apply(records, entries) {
    validate(entries);
    const byId = new Map(entries.map(entry => [entry.id,entry]));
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
      return {
        ...lot,
        sold,
        inProduction: !sold && !lot.reserved && entry?.inProduction === true,
        upcoming: !sold && !lot.reserved && !entry?.inProduction && hasUpcomingMarker(lot),
        colourTags: colours.filter(v => (entry?.colours || existing).includes(v)),
        patternTags: patterns.filter(v => entry?.patterns?.includes(v)),
        visualIntensity: entry?.intensity || null,
      };
    });
  }
  const api = { colours, patterns, intensities, identity, status, validate, apply, onCustomerHold, customerSnapshot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LucraLotMetadata = api;
})(typeof window !== 'undefined' ? window : this);
