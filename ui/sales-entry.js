// Public catalogue. Never include the current URL, filters or list in the sign-in link.
const salesUnlocked = false;
document.querySelector('#modeSwitch').addEventListener('click', () => {
  location.assign('https://lucra-sales.hkaracan72.workers.dev/');
});
