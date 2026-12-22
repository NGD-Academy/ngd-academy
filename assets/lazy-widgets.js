/* Loads non-critical widgets (AI assistant, course search) after the page
   is idle, so first paint on mobile data does not wait for them.
   Usage: <script src="assets/lazy-widgets.js" data-srcs="a.js,b.js" defer></script> */
(function () {
  'use strict';
  var script = document.currentScript;
  var srcs = ((script && script.getAttribute('data-srcs')) || '')
    .split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  if (!srcs.length) return;
  var done = false;
  function load() {
    if (done) return;
    done = true;
    srcs.forEach(function (src) {
      var s = document.createElement('script');
      s.src = src;
      s.defer = true;
      document.body.appendChild(s);
    });
  }
  /* Load early if the visitor starts interacting, otherwise when idle. */
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, load, { once: true, passive: true });
  });
  if ('requestIdleCallback' in window) {
    requestIdleCallback(load, { timeout: 3000 });
  } else {
    window.addEventListener('load', function () { setTimeout(load, 800); });
  }
})();
