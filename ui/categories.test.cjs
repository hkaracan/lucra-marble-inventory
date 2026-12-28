const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class Element {
  constructor() { this.children = []; this.attributes = {}; this.handlers = {}; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, handler) { this.handlers[name] = handler; }
  append(child) { this.children.push(child); }
  prepend(child) { this.children.unshift(child); }
  before(child) { this.previous = child; }
  querySelectorAll() { return this.children; }
  scrollIntoView() {}
  dataset = {};
}

function load(names, options = {}) {
  const nodes = new Map(['#inventoryFilters', '#catalogQuickFilters', '#healthSummary'].map(id => [id, new Element()]));
  const context = {
    lucraMaterialCategories: JSON.parse(fs.readFileSync(path.join(__dirname, '../material-categories.json'))),
    document: {createElement: () => new Element(), querySelector: id => nodes.get(id), body: {classList: {contains: () => false}}},
    window: {}, localStorage: {getItem: () => options.saved || null, setItem() {}},
    sharedCollectionActive: !!options.shared,
    sharedCollectionKeys:new Set(names), productKey:p=>p.name,
    products: names.map(name => ({name, reserved: false, pcs: 3})),
    activeFilterEntries: () => [], clearSingleFilter() {}, resetAllFilters() {}, render() {},
  };
  context.filteredProducts = () => context.products;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'material-categories.js'),'utf8'),context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'material-resolution.js'),'utf8'),context);
  const app = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  vm.runInContext(app.match(/function canonicalProductName\(value\)\{[\s\S]*?\n\}/)[0], context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'categories.js'), 'utf8'), context);
  return {context, bar: nodes.get('#inventoryFilters').previous, review: nodes.get('#healthSummary').previous};
}

function results(context, category) {
  context.window.LucraMaterialCategory.set(category);
  return Array.from(context.filteredProducts(), item => item.name);
}

test('confirmed new materials appear in their customer categories', () => {
  const {context} = load(['Lifora Onyx', 'Lifora Onyx Veincut', 'Tundra Grey Exclusive', 'Vanilla Beige']);
  assert.deepEqual(results(context, 'onyx'), ['Lifora Onyx', 'Lifora Onyx Veincut']);
  assert.deepEqual(results(context, 'marble'), ['Tundra Grey Exclusive', 'Vanilla Beige']);
});

test('Sold prefix preserves approved categories and canonical aliases', () => {
  const {context} = load(['Sold Amazonite', 'Sold Rosso Levanto', 'Sold Karmania Traonyx', '  SOLD - Sunset Dlomite  ']);
  const before = JSON.stringify(context.products);
  assert.deepEqual(results(context, 'marble'), ['Sold Amazonite', 'Sold Rosso Levanto']);
  assert.deepEqual(results(context, 'traonyx'), ['Sold Karmania Traonyx']);
  assert.deepEqual(results(context, 'dolomite'), ['  SOLD - Sunset Dlomite  ']);
  assert.equal(JSON.stringify(context.products), before);
});

test('new names default to Marble and only conflicting types need review', () => {
  const {context, review} = load(['Sold Amazonite', 'Sold Unconfirmed Stone', 'Unconfirmed Stone']);
  assert.equal(review.hidden, true);
  assert.deepEqual(results(context, 'marble'), ['Sold Amazonite','Sold Unconfirmed Stone','Unconfirmed Stone']);
  context.products.push({name:'New Onyx Travertine'});
  context.render();
  assert.equal(review.hidden, false);
  assert.match(review.textContent, /1 material name needs a category/);
  assert.deepEqual(results(context, 'other'), ['New Onyx Travertine']);
  assert.equal(results(context, 'all').length, 4);
});

test('shared collections start at All while personal category choice is retained', () => {
  const names = ['Lifora Onyx Veincut', 'Vanilla Beige'];
  assert.equal(load(names, {saved: 'onyx'}).context.window.LucraMaterialCategory.get(), 'onyx');
  const {context} = load(names, {saved: 'onyx', shared: true});
  assert.equal(context.window.LucraMaterialCategory.get(), 'all');
  assert.equal(context.filteredProducts().length, 2);
});

test('Other follows the full inventory and falls back to All once conflicts are gone', () => {
  const {context, bar} = load(['Amazonite', 'Onyx Travertine'], {saved:'other'});
  const button = bar.children.find(item => item.value === 'other');
  assert.equal(button.hidden, false);
  assert.equal(bar.value,'other');
  assert.equal(context.filteredProducts().length, 1);
  context.resetAllFilters();
  assert.equal(context.filteredProducts().length, 2);
  bar.value='other';
  bar.handlers.change();
  assert.equal(context.activeFilterEntries()[0].label, 'Material: Other');
  context.products.pop();
  context.render();
  assert.equal(button.hidden, true);
  assert.equal(context.window.LucraMaterialCategory.get(), 'all');
  assert.equal(context.filteredProducts().length, 1);
});
