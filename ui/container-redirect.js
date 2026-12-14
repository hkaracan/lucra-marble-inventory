(() => {
  const link = new URL('index.html', location.href);
  link.search = location.search;
  link.hash = location.hash === '#cbDestination' ? '#container-quote' : location.hash || '#container';
  location.replace(link);
})();
