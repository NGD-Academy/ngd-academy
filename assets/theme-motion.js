/* NGD Academy — dark mode toggle + reveal-on-scroll + impact counters.
   Theme choice is saved in localStorage ('ngd-theme'); the early inline
   script in each page head applies it before first paint. Motion fully
   respects prefers-reduced-motion. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- dark mode toggle ---------- */
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function label(btn) {
    var en = document.documentElement.lang === 'en';
    var dark = currentTheme() === 'dark';
    var text = en ? (dark ? 'Switch to light mode' : 'Switch to dark mode')
                  : (dark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الليلي');
    btn.setAttribute('aria-label', text);
    btn.setAttribute('title', text);
    btn.setAttribute('aria-pressed', String(dark));
  }
  function addToggle() {
    if (document.getElementById('ngd-theme-toggle')) return;
    var btn = document.createElement('button');
    btn.id = 'ngd-theme-toggle';
    btn.type = 'button';
    btn.setAttribute('data-no-i18n', '');
    btn.innerHTML =
      '<svg class="ngd-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
      '<svg class="ngd-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    label(btn);
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      if (!reduced) {
        document.documentElement.classList.add('ngd-theme-anim');
        setTimeout(function () { document.documentElement.classList.remove('ngd-theme-anim'); }, 400);
      }
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('ngd-theme', next); } catch (e) {}
      label(btn);
    });
    var langBtn = document.getElementById('ngd-lang-toggle');
    var actions = document.querySelector('header .ngd-actions, header .header-actions, .portal-header .portal-nav');
    var menuBtn = document.querySelector('header #mobile-toggle, header .menu-toggle');
    if (langBtn && langBtn.parentNode) {
      langBtn.parentNode.insertBefore(btn, langBtn);
    } else if (actions) {
      actions.appendChild(btn);
    } else if (menuBtn && menuBtn.parentNode) {
      btn.classList.add('ngd-theme-end');
      menuBtn.parentNode.insertBefore(btn, menuBtn);
    } else {
      btn.style.cssText = 'position:fixed;top:14px;inset-inline-end:14px;z-index:10000;background:#092342';
      document.body.appendChild(btn);
    }
    if (window.MutationObserver) {
      new MutationObserver(function () { label(btn); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }

  /* ---------- reveal on scroll ---------- */
  function reveal() {
    if (reduced || !('IntersectionObserver' in window)) return;
    var targets = document.querySelectorAll(
      'main section, .container > *, .card, .course-card, .faq-item, .stat, main article, main details');
    if (!targets.length) return;
    document.documentElement.classList.add('ngd-motion');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('ngd-in');
          io.unobserve(entry.target);
          setTimeout(function () { entry.target.style.transitionDelay = ''; }, 1000);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el, i) {
      if (el.closest('header, footer, .site-footer')) return;
      el.classList.add('ngd-reveal');
      /* gentle stagger for siblings, capped so nothing feels slow */
      var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(sibs, 5) * 60 + 'ms';
      io.observe(el);
    });
    /* safety: never leave content hidden */
    setTimeout(function () {
      document.querySelectorAll('.ngd-reveal:not(.ngd-in)').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight) el.classList.add('ngd-in');
      });
    }, 2500);
  }

  /* ---------- impact counters ---------- */
  function counters() {
    var els = document.querySelectorAll('#impact strong, .stat strong');
    if (!els.length) return;
    function parse(el) {
      var m = el.textContent.replace(/,/g, '').match(/^(\+?)(\d+)$/);
      return m ? { prefix: m[1], value: parseInt(m[2], 10) } : null;
    }
    function format(prefix, value) {
      return prefix + value.toLocaleString('en-US');
    }
    if (reduced || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { var p = parse(el); if (p) el.textContent = format(p.prefix, p.value); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var p = parse(entry.target);
        if (!p || p.value < 10) return;
        var start = null, dur = 1400;
        function step(ts) {
          if (!start) start = ts;
          var t = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - t, 3);
          entry.target.textContent = format(p.prefix, Math.round(p.value * eased));
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  function init() { addToggle(); reveal(); counters(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
