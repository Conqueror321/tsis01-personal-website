/* Root page: saved language → first supported browser language → Kazakh, then redirect.
   Without JavaScript the page shows three plain language links. */
(function () {
  'use strict';
  var SUPPORTED = ['kk', 'ru', 'en'];
  var FALLBACK = 'kk';

  function chooseLanguage() {
    try {
      var saved = window.localStorage.getItem('lang');
      if (SUPPORTED.indexOf(saved) !== -1) return saved;
    } catch (e) {
      /* Storage blocked: fall through to the browser language. */
    }
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i += 1) {
      var code = String(list[i]).toLowerCase().split('-')[0];
      if (SUPPORTED.indexOf(code) !== -1) return code;
    }
    return FALLBACK;
  }

  /* Relative URL, so the site works from any folder and from file://. */
  window.location.replace(chooseLanguage() + '/index.html');
})();
