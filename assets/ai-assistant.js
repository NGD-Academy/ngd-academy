/* مساعد NGD Academy — ويدجت محادثة (عربي/إنجليزي حسب لغة الصفحة)
   نقطة النهاية من window.NGD_CONFIG.aiAssistantEndpoint في config/site-config.js
   إن كانت فارغة يظهر الزر مع رسالة أن المساعد لم يُفعَّل بعد. */
(function () {
  "use strict";
  if (window.__ngdAiAssistant) return;
  window.__ngdAiAssistant = true;

  var endpoint = (window.NGD_CONFIG && window.NGD_CONFIG.aiAssistantEndpoint) || "";
  var lang = function () { return (document.documentElement.lang || "ar").indexOf("en") === 0 ? "en" : "ar"; };
  var T = {
    ar: { title: "عبقرينو", btn: "اسأل عبقرينو", sub: "اسأل عن الأكاديمية والكورسات والتعلم", ph: "اكتب سؤالك…", send: "إرسال", open: "اسأل عبقرينو", close: "إغلاق", clear: "محادثة جديدة",
      hello: "أهلًا بيك في NGD Academy 👋 اسألني عن المسارات والكورسات وبوابة الطالب والتطوع، أو ساعدني أختار لك مسارًا مناسبًا.",
      off: "المساعد لم يُفعَّل بعد، هيشتغل قريبًا إن شاء الله. لحد وقتها تقدر تتواصل معانا من صفحة «تواصل معنا».",
      err: "حصلت مشكلة في الاتصال بالمساعد، جرّب تاني.", typing: "بيكتب…" },
    en: { title: "Abqarino", btn: "Ask Abqarino", sub: "Ask about the academy, courses and learning", ph: "Type your question…", send: "Send", open: "Ask Abqarino", close: "Close", clear: "New chat",
      hello: "Welcome to NGD Academy 👋 Ask me about tracks, courses, the student portal and volunteering, or let me help you pick a track.",
      off: "The assistant is not activated yet; it will be live soon. Meanwhile, reach us via the Contact page.",
      err: "Could not reach the assistant. Please try again.", typing: "Typing…" }
  };
  var history = [];
  /* حفظ المحادثة في متصفح الزائر فقط، حتى لا تضيع عند إغلاق اللوحة أو التنقل بين الصفحات */
  var STORE_KEY = "ngd-ai-history", STORE_MAX = 50;
  function saveHistory() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(history.slice(-STORE_MAX))); } catch (_) {}
  }
  function loadHistory() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      if (Array.isArray(raw)) history = raw.filter(function (m) {
        return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string";
      }).slice(-STORE_MAX);
    } catch (_) { history = []; }
  }

  var css = document.createElement("style");
  css.textContent = [
    "#ngd-ai-btn{position:fixed;bottom:20px;inset-inline-start:20px;z-index:70;display:flex;align-items:center;gap:8px;",
    "background:#092342;color:#fff;border:1px solid #B48F4C;border-radius:999px;padding:11px 18px;font:600 14px/1 inherit;",
    "cursor:pointer;box-shadow:0 10px 24px rgba(9,35,66,.28)}",
    "#ngd-ai-btn:hover{background:#12325c}",
    "#ngd-ai-panel{position:fixed;bottom:84px;inset-inline-start:20px;z-index:71;width:min(380px,calc(100vw - 32px));",
    "height:min(540px,calc(100dvh - 120px));display:none;flex-direction:column;background:#fff;color:#092342;",
    "border:1px solid rgba(9,35,66,.14);border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(9,35,66,.30)}",
    "#ngd-ai-panel.open{display:flex}",
    "#ngd-ai-head{background:#092342;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}",
    "#ngd-ai-head b{font-size:16px}#ngd-ai-head small{display:block;color:#d8c9a3;font-size:12px;margin-top:2px}",
    "#ngd-ai-close{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1}",
    "#ngd-ai-clear{margin-inline-start:auto;background:none;border:1px solid rgba(255,255,255,.45);color:#fff;border-radius:999px;padding:4px 10px;font:600 11px inherit;cursor:pointer;white-space:nowrap}",
    "#ngd-ai-clear:hover{background:rgba(255,255,255,.12)}",
    "#ngd-ai-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#F9F7F1}",
    ".ngd-ai-msg{max-width:86%;padding:10px 13px;border-radius:16px;font-size:14px;line-height:1.75;white-space:pre-wrap;word-break:break-word}",
    ".ngd-ai-bot{background:#fff;border:1px solid rgba(9,35,66,.10);align-self:flex-start;border-start-start-radius:4px;white-space:normal}",
    ".ngd-ai-bot p{margin:0 0 8px}.ngd-ai-bot p:last-child{margin-bottom:0}",
    ".ngd-ai-bot ul,.ngd-ai-bot ol{margin:4px 0 8px;padding-inline-start:20px}.ngd-ai-bot ul:last-child,.ngd-ai-bot ol:last-child{margin-bottom:0}",
    ".ngd-ai-bot li{margin:2px 0}.ngd-ai-bot strong{font-weight:700}",
    ".ngd-ai-bot h4{margin:10px 0 4px;font-size:14px}.ngd-ai-bot h4:first-child{margin-top:0}",
    ".ngd-ai-bot code{background:rgba(9,35,66,.07);border-radius:4px;padding:0 4px;font-size:13px}",
    ".ngd-ai-bot a{color:#8a6d2f;text-decoration:underline}",
    ".ngd-ai-user{background:#092342;color:#fff;align-self:flex-end;border-start-end-radius:4px}",
    "#ngd-ai-form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(9,35,66,.10);background:#fff}",
    "#ngd-ai-input{flex:1;border:1px solid rgba(9,35,66,.2);border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;min-width:0}",
    "#ngd-ai-input:focus{outline:2px solid #B48F4C;outline-offset:1px}",
    "#ngd-ai-send{background:#B48F4C;color:#092342;border:0;border-radius:12px;padding:10px 16px;font:700 14px inherit;cursor:pointer}",
    "#ngd-ai-send:disabled{opacity:.55;cursor:wait}",
    "@media(max-width:640px){#ngd-ai-panel{inset-inline:16px;width:auto;bottom:80px}#ngd-ai-btn{bottom:16px;inset-inline-start:16px}}"
  ].join("");
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.id = "ngd-ai-btn"; btn.type = "button";
  btn.innerHTML = '<span aria-hidden="true">✦</span><span id="ngd-ai-btn-label"></span>';
  var panel = document.createElement("section");
  panel.id = "ngd-ai-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "false");
  panel.innerHTML =
    '<div id="ngd-ai-head"><div><b id="ngd-ai-title"></b><small id="ngd-ai-sub"></small></div>' +
    '<button id="ngd-ai-clear" type="button"></button>' +
    '<button id="ngd-ai-close" type="button">×</button></div>' +
    '<div id="ngd-ai-msgs" aria-live="polite"></div>' +
    '<form id="ngd-ai-form"><input id="ngd-ai-input" type="text" maxlength="1000" autocomplete="off">' +
    '<button id="ngd-ai-send" type="submit"></button></form>';
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var msgs = panel.querySelector("#ngd-ai-msgs");
  var input = panel.querySelector("#ngd-ai-input");
  var sendBtn = panel.querySelector("#ngd-ai-send");
  var greeted = false;

  function applyLang() {
    var t = T[lang()];
    panel.querySelector("#ngd-ai-title").textContent = t.title;
    panel.querySelector("#ngd-ai-sub").textContent = t.sub;
    btn.querySelector("#ngd-ai-btn-label").textContent = t.btn;
    btn.setAttribute("aria-label", t.open);
    panel.querySelector("#ngd-ai-close").setAttribute("aria-label", t.close);
    panel.querySelector("#ngd-ai-clear").textContent = t.clear;
    input.placeholder = t.ph;
    sendBtn.textContent = t.send;
  }
  /* عرض آمن لجزء من Markdown في ردود المساعد: نهرب HTML أولًا لأن مخرجات النموذج غير موثوقة،
     ثم نحوّل **عريض** و*مائل* و`كود` وروابط http(s) وقوائم - أو * أو 1. وعناوين # */
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    s = s.replace(/\*\*/g, ""); /* أي نجوم عريضة متبقية بلا إغلاق */
    return s;
  }
  function renderMd(text) {
    var lines = String(text).replace(/\r\n?/g, "\n").split("\n");
    var html = "", list = null, para = [];
    function flushPara() {
      if (para.length) { html += "<p>" + para.map(inline).join("<br>") + "</p>"; para = []; }
    }
    function closeList() { if (list) { html += "</" + list + ">"; list = null; } }
    lines.forEach(function (raw) {
      var line = raw.trim();
      var m;
      if (!line) { flushPara(); closeList(); return; }
      if ((m = line.match(/^#{1,6}\s+(.*)$/))) {
        flushPara(); closeList(); html += "<h4>" + inline(m[1]) + "</h4>"; return;
      }
      if ((m = line.match(/^[-*•]\s+(.*)$/))) {
        flushPara();
        if (list !== "ul") { closeList(); html += "<ul>"; list = "ul"; }
        html += "<li>" + inline(m[1]) + "</li>"; return;
      }
      if ((m = line.match(/^\d{1,2}[.)]\s+(.*)$/))) {
        flushPara();
        if (list !== "ol") { closeList(); html += "<ol>"; list = "ol"; }
        html += "<li>" + inline(m[1]) + "</li>"; return;
      }
      closeList(); para.push(line);
    });
    flushPara(); closeList();
    return html || "<p></p>";
  }
  function addMsg(text, who) {
    var d = document.createElement("div");
    d.className = "ngd-ai-msg " + (who === "user" ? "ngd-ai-user" : "ngd-ai-bot");
    if (who === "user") d.textContent = text; else d.innerHTML = renderMd(text);
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  loadHistory();
  if (history.length) {
    greeted = true;
    history.forEach(function (m) { addMsg(m.content, m.role === "user" ? "user" : "bot"); });
  }
  btn.addEventListener("click", function () {
    applyLang();
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) {
      if (!greeted) { greeted = true; addMsg(endpoint ? T[lang()].hello : T[lang()].off, "bot"); }
      msgs.scrollTop = msgs.scrollHeight;
      input.focus();
    }
  });
  panel.querySelector("#ngd-ai-clear").addEventListener("click", function () {
    history = [];
    try { localStorage.removeItem(STORE_KEY); } catch (_) {}
    msgs.innerHTML = "";
    greeted = true;
    addMsg(endpoint ? T[lang()].hello : T[lang()].off, "bot");
    input.focus();
  });
  panel.querySelector("#ngd-ai-close").addEventListener("click", function () { panel.classList.remove("open"); btn.focus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") panel.classList.remove("open"); });
  new MutationObserver(applyLang).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  applyLang();

  panel.querySelector("#ngd-ai-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    addMsg(text, "user");
    if (!endpoint) { addMsg(T[lang()].off, "bot"); return; }
    history.push({ role: "user", content: text });
    saveHistory();
    var typing = addMsg(T[lang()].typing, "bot");
    sendBtn.disabled = true;
    fetch(endpoint.replace(/\/$/, "") + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: lang(), messages: history.slice(-8) })
    }).then(function (r) { return r.json(); }).then(function (data) {
      var answer = (data && data.answer) || T[lang()].err;
      typing.innerHTML = renderMd(answer);
      if (data && data.answer && !data.error) { history.push({ role: "assistant", content: answer }); saveHistory(); }
      msgs.scrollTop = msgs.scrollHeight;
    }).catch(function () {
      typing.textContent = T[lang()].err;
    }).finally(function () { sendBtn.disabled = false; input.focus(); });
  });
})();
