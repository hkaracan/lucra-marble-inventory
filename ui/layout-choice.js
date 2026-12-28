(() => {
  const classic = document.body?.dataset.layout === 'classic' || location.pathname.endsWith('/classic.html');
  if (!classic && !new URLSearchParams(location.search).has('results')) {try {if(localStorage.getItem('lucraLayout') === 'classic') {location.replace('classic.html' + location.search + location.hash);return;}} catch {}}
  // Start the public snapshot while the UI downloads. Refreshes and
  // pre-quote stock checks always make their own independent requests.
  if (location.hostname === 'inventory.lucramarble.com' || /(^|\.)github\.io$/.test(location.hostname)) {
    window.LucraInitialCatalogue = fetch('data/catalogue.json?ts=' + Date.now()).catch(() => null);
  }
  if (!classic) {
    try {
      if(localStorage.getItem('lucraTheme')==='dark')document.documentElement.dataset.theme='dark';
    } catch {}
    // Keep the loading message in place while phone controls move to their slots.
    document.documentElement.classList.add('catalogue-starting');
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.classList.remove('catalogue-starting');
    }, {once:true});
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-layout-choice]');
    if (!link) return;
    event.preventDefault();
    try {if(link.dataset.layoutChoice === 'classic')localStorage.setItem('lucraLayout','classic');else localStorage.removeItem('lucraLayout');} catch {}
    location.assign((link.dataset.layoutChoice === 'classic' ? 'classic.html' : './') + location.search + location.hash);
  });
})();
