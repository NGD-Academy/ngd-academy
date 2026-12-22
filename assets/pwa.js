// NGD Academy PWA: register service worker + install prompt.
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  var isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  if (isStandalone) return;
  try { if (localStorage.getItem('ngd-install-dismissed') || sessionStorage.getItem('ngd-install-dismissed')) return; } catch (e) {}

  var deferredPrompt = null;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

  function showBanner(onInstall) {
    if (document.getElementById('ngd-install-banner')) return;
    var bar = document.createElement('div');
    bar.id = 'ngd-install-banner';
    var isEn = document.documentElement.lang === 'en';
    bar.setAttribute('dir', isEn ? 'ltr' : 'rtl');
    bar.style.cssText = 'position:fixed;bottom:88px;inset-inline-end:16px;z-index:9999;width:min(300px,calc(100vw - 32px));background:#092342;color:#fff;border:1px solid #B48F4C;border-radius:14px;padding:10px 12px;display:flex;align-items:center;gap:9px;box-shadow:0 10px 26px rgba(0,0,0,.32);font-family:inherit';
    var text = document.createElement('div');
    text.style.cssText = 'flex:1;font-size:13px;line-height:1.55';
    text.textContent = isEn
      ? (onInstall ? 'Install the NGD Academy app for quick access.' : 'Tap Share, then “Add to Home Screen”.')
      : (onInstall ? 'ثبّت تطبيق NGD Academy للوصول السريع.' : 'اضغط المشاركة ثم «إضافة إلى الشاشة الرئيسية».');
    bar.appendChild(text);
    if (onInstall) {
      var btn = document.createElement('button');
      btn.textContent = isEn ? 'Install' : 'ثبّت';
      btn.style.cssText = 'background:#B48F4C;color:#092342;border:0;border-radius:9px;padding:7px 12px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap';
      btn.addEventListener('click', function () {
        onInstall();
        bar.remove();
      });
      bar.appendChild(btn);
    }
    var close = document.createElement('button');
    close.textContent = '×';
    close.setAttribute('aria-label', isEn ? 'Close' : 'إغلاق');
    close.style.cssText = 'background:transparent;color:#fff;border:0;width:32px;height:32px;flex:0 0 auto;font-size:19px;cursor:pointer;line-height:1';
    close.addEventListener('click', function () {
      try { localStorage.setItem('ngd-install-dismissed', '1'); sessionStorage.setItem('ngd-install-dismissed', '1'); } catch (e) {}
      bar.remove();
    });
    bar.appendChild(close);
    document.body.appendChild(bar);
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    showBanner(function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () { deferredPrompt = null; });
    });
  });

  window.addEventListener('appinstalled', function () {
    var bar = document.getElementById('ngd-install-banner');
    if (bar) bar.remove();
  });

  if (isIOS && isSafari) {
    window.addEventListener('load', function () {
      setTimeout(function () { showBanner(null); }, 2500);
    });
  }
})();
