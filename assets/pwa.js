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
  if (sessionStorage.getItem('ngd-install-dismissed')) return;

  var deferredPrompt = null;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

  function showBanner(onInstall) {
    if (document.getElementById('ngd-install-banner')) return;
    var bar = document.createElement('div');
    bar.id = 'ngd-install-banner';
    bar.setAttribute('dir', 'rtl');
    bar.style.cssText = 'position:fixed;bottom:16px;inset-inline:16px;z-index:9999;max-width:480px;margin:auto;background:#092342;color:#fff;border:1px solid #B48F4C;border-radius:16px;padding:14px 16px;display:flex;align-items:center;gap:12px;box-shadow:0 12px 32px rgba(0,0,0,.35);font-family:inherit';
    var text = document.createElement('div');
    text.style.cssText = 'flex:1;font-size:14px;line-height:1.7';
    text.textContent = onInstall
      ? 'ثبّت تطبيق NGD Academy على هاتفك للوصول السريع للكورسات وبوابة الطلاب.'
      : 'لإضافة NGD Academy لشاشتك الرئيسية: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».';
    bar.appendChild(text);
    if (onInstall) {
      var btn = document.createElement('button');
      btn.textContent = 'ثبّت التطبيق';
      btn.style.cssText = 'background:#B48F4C;color:#092342;border:0;border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer;white-space:nowrap';
      btn.addEventListener('click', function () {
        onInstall();
        bar.remove();
      });
      bar.appendChild(btn);
    }
    var close = document.createElement('button');
    close.textContent = '×';
    close.setAttribute('aria-label', 'إغلاق');
    close.style.cssText = 'background:transparent;color:#fff;border:0;font-size:20px;cursor:pointer;line-height:1';
    close.addEventListener('click', function () {
      sessionStorage.setItem('ngd-install-dismissed', '1');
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
