/* NGD Academy — reveal-on-scroll + impact counters.
   Motion fully respects prefers-reduced-motion. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  function init() { reveal(); counters(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
