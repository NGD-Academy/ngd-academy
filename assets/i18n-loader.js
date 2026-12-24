/* NGD Academy language toggle — lightweight loader.
   The full dictionary (assets/i18n.js, ~129KB) is downloaded only when the
   visitor actually switches to English (or already saved English), so the
   Arabic default costs almost nothing on mobile data. */
(function () {
  'use strict';
  var I18N_SRC = 'assets/i18n.js?v=20261224-finalfix';
  var loading = false;

  function savedLang() {
    try { return localStorage.getItem('ngd-lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
  }

  function loadI18n() {
    if (window.NGD_I18N || loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = I18N_SRC;
    s.defer = true;
    s.onload = function () { loading = false; };
    s.onerror = function () { loading = false; };
    document.body.appendChild(s);
  }

  function addToggle() {
    if (document.getElementById('ngd-lang-toggle')) return;
    if (!document.getElementById('ngd-lang-style')) {
      var style = document.createElement('style');
      style.id = 'ngd-lang-style';
      style.textContent =
        '#ngd-lang-toggle{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 11px;flex:0 0 auto;' +
        'border:1px solid rgba(180,143,76,.65);border-radius:999px;background:rgba(255,255,255,.04);color:#fff;' +
        'font:inherit;font-size:13px;font-weight:700;line-height:1;white-space:nowrap;cursor:pointer;' +
        'transition:border-color .2s,background .2s,color .2s}' +
        '#ngd-lang-toggle:hover{border-color:#B48F4C;background:rgba(180,143,76,.16);color:#F3E3B3}' +
        '#ngd-lang-toggle:focus-visible{outline:2px solid #B48F4C;outline-offset:2px}' +
        '#ngd-lang-toggle svg{width:14px;height:14px;flex:0 0 auto}' +
        '@media(max-width:1100px){#ngd-lang-toggle.ngd-lang-end{margin-inline-start:auto}}' +
        '#ngd-lang-toggle + #mobile-toggle,#ngd-lang-toggle + .menu-toggle{margin-inline-start:10px}' +
        '@media(max-width:640px){#ngd-lang-toggle{height:34px;padding:0 9px;font-size:12.5px}}';
      document.head.appendChild(style);
    }
    var btn = document.createElement('button');
    btn.id = 'ngd-lang-toggle';
    btn.type = 'button';
    btn.setAttribute('data-no-i18n', '');
    btn.setAttribute('aria-label', 'Switch to English');
    btn.setAttribute('title', 'Switch to English');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg>' +
      '<span class="ngd-lang-label">English</span>';
    btn.addEventListener('click', function () {
      if (window.NGD_I18N) {
        window.NGD_I18N.setLang(window.NGD_I18N.getLang() === 'en' ? 'ar' : 'en', true);
        return;
      }
      /* First switch: remember English, then load the dictionary;
         i18n.js applies the saved language as soon as it arrives. */
      try { localStorage.setItem('ngd-lang', 'en'); } catch (e) {}
      loadI18n();
    });
    var portalNav = document.querySelector('.portal-header .portal-nav');
    var menuBtn = document.querySelector('header #mobile-toggle, header .menu-toggle');
    var actions = document.querySelector('header .ngd-actions, header .header-actions');
    if (portalNav) {
      portalNav.appendChild(btn);
    } else if (actions) {
      actions.appendChild(btn);
    } else if (menuBtn && menuBtn.parentNode) {
      btn.classList.add('ngd-lang-end');
      menuBtn.parentNode.insertBefore(btn, menuBtn);
    } else {
      btn.style.position = 'fixed';
      btn.style.top = '14px';
      btn.style.insetInlineEnd = '14px';
      btn.style.zIndex = '10000';
      btn.style.background = '#092342';
      document.body.appendChild(btn);
    }
  }

  function init() {
    addToggle();
    if (savedLang() === 'en') loadI18n();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
