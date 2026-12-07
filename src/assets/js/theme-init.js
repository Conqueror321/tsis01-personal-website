/* Runs in <head> before first paint: marks JS as available and applies a saved theme (no flash). */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  try {
    var theme = window.localStorage.getItem('theme');
    if (theme === 'dark' || theme === 'light') root.setAttribute('data-theme', theme);
  } catch (e) {
    /* Storage blocked: the operating system setting decides (prefers-color-scheme). */
  }
})();
