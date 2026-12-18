const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const read = path => readFileSync(join(__dirname, '..', path), 'utf8');

test('both public layouts use the public sales entry with no legacy login scripts', () => {
  for (const path of ['index.html', 'classic.html']) {
    const html = read(path);
    assert.match(html, /src="ui\/sales-entry\.js\?[^"]+"[\s\S]+src="app\.js\?/);
    assert.doesNotMatch(html + read('app.js') + read('ui/analytics.js'), /supabase|salesGate|hasan@|signInWithOtp/i);
  }
});

test('staff button navigates only to the selected origin without a local staff session', () => {
  let click, target;
  const context = vm.createContext({
    location: {href: 'https://inventory.lucramarble.com/?title=private#bundle-test', assign: url => {target = url}},
    document: {querySelector: selector => {
      assert.equal(selector, '#modeSwitch');
      return {addEventListener: (name, handler) => {assert.equal(name, 'click'); click = handler;}};
    }},
  });
  vm.runInContext(read('ui/sales-entry.js'), context);
  assert.equal(target, undefined);
  click();
  assert.equal(target, 'https://lucra-sales.hkaracan72.workers.dev/');
  assert.equal(vm.runInContext('salesUnlocked', context), false);
});
