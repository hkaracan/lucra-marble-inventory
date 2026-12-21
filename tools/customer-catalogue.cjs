// Build once after validation and before staging the public and beta sites.
const fs = require('node:fs');
const {customerSnapshot} = require('../ui/lot-metadata.js');
const full = JSON.parse(fs.readFileSync('data/inventory.json','utf8'));
const catalogue = customerSnapshot(full);
if (!catalogue.syncedAt || !catalogue.products.length) throw Error('No publishable customer inventory');
fs.writeFileSync('data/catalogue.json', JSON.stringify(catalogue)+'\n');
console.log('Customer catalogue:', catalogue.products.length, 'of', full.products.length, 'lots');
