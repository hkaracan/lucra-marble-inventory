// Synced lots carry the category. Older snapshots use the generator's rules locally.
(function (root) {
  const normalize = value => String(value || '').normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, ' ').trim();
  function resolver(config) {
    const {rules, categories, defaultCategory} = config;
    const types = new Map(categories.map(c => [normalize(c.label), c.id]));
    const table = obj => new Map(Object.entries(obj).map(([key,value]) => [normalize(key),value]));
    const materials = table(config.materials), aliases = table(config.aliases);
    const variants = table(config.variants), parents = table(config.parents);
    const status = new RegExp(rules.status), block = new RegExp(rules.block,'g');
    const metadata = new RegExp(rules.metadata);
    const clean = value => normalize(value).replace(status,'').replace(block,'').replace(/ +/g,' ').trim();
    const childName = lot => clean(lot.folderName) || clean(lot.name);
    function canonical(key) {
      while (!materials.has(key) && !aliases.has(key) && metadata.test(key)) key = key.replace(metadata,'');
      return normalize(aliases.get(key) || key);
    }
    function family(lot) {
      const key = canonical(childName(lot));
      if (materials.has(key)) return key;
      // Numbered block folders can inherit a mapped parent's palette.
      const parent = parents.get(normalize(lot.groupName));
      return parent ? normalize(parent) : key;
    }
    function category(lot) {
      // Imported decisions include private corrections. Re-evaluate legacy Other.
      if (categories.some(c => c.id === lot.materialCategory)) return lot.materialCategory;
      const child = childName(lot);
      const matches = new Set(child.split(' ').map(word => types.get(word)).filter(Boolean));
      if (matches.size > 1) matches.delete(defaultCategory);
      if (matches.size === 1) return matches.values().next().value;
      const key = canonical(child);
      if (materials.has(key)) return materials.get(key);
      if (matches.size > 1) return 'other';
      const fallback = variants.get(key) || parents.get(normalize(lot.groupName));
      return materials.get(normalize(fallback)) || defaultCategory;
    }
    return {category,family};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {resolver,normalize};
  else root.LucraMaterials = resolver(lucraMaterialCategories);
})(typeof window !== 'undefined' ? window : this);
