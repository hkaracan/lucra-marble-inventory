// Included only in the Worker response after Cloudflare verifies the request.
// salesUnlocked controls the view. It is never used for server authorization.
let salesUnlocked = true;
document.querySelector('#modeSwitch').addEventListener('click', () => {
  if (salesUnlocked) setSalesMode(!document.body.classList.contains('sales-mode'));
});
document.querySelector('#signOutSales').addEventListener('click', () => {
  salesUnlocked = false;
  document.documentElement.hidden = true;
  try { localStorage.setItem('lucraSalesSignedOut', String(Date.now())); } catch {}
  location.replace('/cdn-cgi/access/logout');
});
window.addEventListener('storage', event => {
  if (event.key === 'lucraSalesSignedOut' && event.newValue) {
    salesUnlocked = false;
    document.documentElement.hidden = true;
    location.replace(publicSiteBase);
  }
});
// A history restoration must pass through Access again.
window.addEventListener('pagehide', event => {
  if (event.persisted) document.documentElement.hidden = true;
});
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});
