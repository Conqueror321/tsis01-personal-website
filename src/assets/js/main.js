/* Menu toggle, theme toggle, remembered language, e-mail link. Classic script (works from file://). */
(function () {
  'use strict';

  function store(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      /* Storage blocked: the choice simply is not remembered. */
    }
  }

  /* Mobile menu: the rail panel opens below the top bar; Escape closes it and returns focus. */
  function initMenu() {
    var button = document.querySelector('.menu-button');
    if (!button) return;
    var panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) return;
    var desktop = window.matchMedia('(min-width: 64em)');

    function setOpen(open, returnFocus) {
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      button.textContent = open ? button.getAttribute('data-label-close') : button.getAttribute('data-label-open');
      panel.classList.toggle('is-open', open);
      if (!open && returnFocus) button.focus();
    }

    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true', false);
    });
    document.addEventListener('keydown', function (event) {
      if ((event.key === 'Escape' || event.key === 'Esc') && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });
    var onChange = function (event) {
      if (event.matches) setOpen(false, false);
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    else if (desktop.addListener) desktop.addListener(onChange);
  }

  /* Theme toggle: the label names the theme the button switches to. */
  function initTheme() {
    var button = document.querySelector('.theme-toggle');
    if (!button) return;
    var root = document.documentElement;
    var media = window.matchMedia('(prefers-color-scheme: dark)');

    function current() {
      var saved = root.getAttribute('data-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return media.matches ? 'dark' : 'light';
    }
    function updateLabel() {
      button.textContent = current() === 'dark' ? button.getAttribute('data-label-light') : button.getAttribute('data-label-dark');
    }

    button.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store('theme', next);
      updateLabel();
    });
    var onChange = function () {
      if (!root.hasAttribute('data-theme')) updateLabel();
    };
    if (media.addEventListener) media.addEventListener('change', onChange);
    else if (media.addListener) media.addListener(onChange);
    updateLabel();
  }

  /* Language links (switcher, 404 page) save the choice for the root redirect. */
  function rememberLanguage() {
    document.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a[data-save-lang]') : null;
      if (!link) return;
      var lang = link.getAttribute('data-save-lang');
      if (lang === 'kk' || lang === 'ru' || lang === 'en') store('lang', lang);
    });
  }

  /* The address is assembled here so it is not in the HTML as one string. */
  function revealEmail() {
    var nodes = document.querySelectorAll('.email[data-user][data-domain]');
    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      var address = node.getAttribute('data-user') + '@' + node.getAttribute('data-domain');
      var link = document.createElement('a');
      link.href = 'mailto:' + address;
      link.textContent = address;
      node.textContent = '';
      node.appendChild(link);
    }
  }

  initMenu();
  initTheme();
  rememberLanguage();
  revealEmail();
})();
