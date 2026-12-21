(function (root) {
  function normalize(value) {
    return String(value ?? '').normalize('NFKD').toLowerCase()
      .replace(/\p{M}/gu, '').replace(/ı/g, 'i')
      .replace(/[^a-z0-9]+/g, ' ').trim()
      .replace(/\bgray\b/g, 'grey')
      .replace(/\bvein cut\b/g, 'veincut');
  }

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

  function createIndex(products, aliases = []) {
    const aliasGroups = aliases.map(group => group.map(normalize).filter(Boolean));
    const entries = products.map(product => {
      const name = normalize(product.name);
      const code = normalize(product.blockNumber || product.code).replace(/ /g, '');
      const group = normalize(product.groupName);
      const terms = new Set([name]);
      if (product.blockNumber && product.code !== product.blockNumber) terms.add(normalize(name+' '+product.code));
      for (const aliasGroup of aliasGroups) {
        for (const alias of aliasGroup) {
          const wrapped = ` ${name} `;
          if (!wrapped.includes(` ${alias} `)) continue;
          for (const alternative of aliasGroup) terms.add(wrapped.replace(` ${alias} `, ` ${alternative} `).trim());
        }
      }
      return { product, name, group, code, terms };
    });

    function match(value) {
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

    return { match, related };
  }

  const api = { createIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LucraInventorySearch = api;
})(typeof window !== 'undefined' ? window : this);
