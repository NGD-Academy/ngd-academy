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
      hist: "المحادثات السابقة", back: "رجوع", del: "حذف هذه المحادثة", noHist: "لا توجد محادثات سابقة بعد", untitled: "محادثة بدون عنوان",
      hello: "أهلًا بيك في NGD Academy 👋 اسألني عن المسارات والكورسات وبوابة الطالب والتطوع، أو ساعدني أختار لك مسارًا مناسبًا.",
      off: "المساعد لم يُفعَّل بعد، هيشتغل قريبًا إن شاء الله. لحد وقتها تقدر تتواصل معانا من صفحة «تواصل معنا».",
      err: "حصلت مشكلة في الاتصال بالمساعد، جرّب تاني.", typing: "بيكتب…", copy: "نسخ", copied: "اتنسخت ✓", good: "إجابة مفيدة", bad: "إجابة غير مفيدة", thanks: "شكرًا لتقييمك" },
    en: { title: "Abqarino", btn: "Ask Abqarino", sub: "Ask about the academy, courses and learning", ph: "Type your question…", send: "Send", open: "Ask Abqarino", close: "Close", clear: "New chat",
      hist: "Previous chats", back: "Back", del: "Delete this chat", noHist: "No previous chats yet", untitled: "Untitled chat",
      hello: "Welcome to NGD Academy 👋 Ask me about tracks, courses, the student portal and volunteering, or let me help you pick a track.",
      off: "The assistant is not activated yet; it will be live soon. Meanwhile, reach us via the Contact page.",
      err: "Could not reach the assistant. Please try again.", typing: "Typing…", copy: "Copy", copied: "Copied ✓", good: "Helpful answer", bad: "Not helpful", thanks: "Thanks for rating" }
  };
  /* حفظ محادثات متعددة في متصفح الزائر فقط، حتى لا تضيع عند إغلاق اللوحة أو التنقل بين الصفحات،
     وبدء محادثة جديدة لا يمسح القديمة — يمكن الرجوع لها من «المحادثات السابقة» */
  var STORE_KEY = "ngd-ai-chats", OLD_KEY = "ngd-ai-history";
  var MSG_MAX = 50, CHAT_MAX = 20;
  var store = { v: 2, activeId: null, chats: [] };
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function cleanMsgs(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (m) {
      return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string";
    }).slice(-MSG_MAX);
  }
  function titleFrom(msgs) {
    for (var i = 0; i < msgs.length; i++) {
      if (msgs[i].role === "user") {
        var t = msgs[i].content.replace(/\s+/g, " ").trim();
        return t.length > 42 ? t.slice(0, 42) + "…" : t;
      }
    }
    return "";
  }
  function makeChat(msgs) {
    var now = Date.now();
    return { id: uid(), title: titleFrom(msgs), created: now, updated: now, messages: msgs };
  }
  function current() {
    for (var i = 0; i < store.chats.length; i++) if (store.chats[i].id === store.activeId) return store.chats[i];
    return null;
  }
  function saveStore() {
    /* سقف عدد المحادثات: نحذف الفارغة الأقدم أولًا، ثم الأقدم غير الحالية */
    while (store.chats.length > CHAT_MAX) {
      var sorted = store.chats.slice().sort(function (a, b) { return a.updated - b.updated; });
      var victim = null, i;
      for (i = 0; i < sorted.length; i++) if (!sorted[i].messages.length && sorted[i].id !== store.activeId) { victim = sorted[i]; break; }
      if (!victim) for (i = 0; i < sorted.length; i++) if (sorted[i].id !== store.activeId) { victim = sorted[i]; break; }
      if (!victim) break;
      store.chats = store.chats.filter(function (c) { return c.id !== victim.id; });
    }
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {}
  }
  function loadStore() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (raw && Array.isArray(raw.chats)) {
        store.chats = raw.chats.filter(function (c) { return c && c.id; }).map(function (c) {
          var msgs = cleanMsgs(c.messages);
          return { id: String(c.id), title: typeof c.title === "string" && c.title ? c.title : titleFrom(msgs),
                   created: +c.created || Date.now(), updated: +c.updated || +c.created || Date.now(), messages: msgs };
        });
        store.activeId = raw.activeId;
      }
    } catch (_) { store = { v: 2, activeId: null, chats: [] }; }
    if (!store.chats.length) {
      /* ترحيل المحادثة الواحدة القديمة حتى لا تضيع محادثة الزائر الحالية */
      try {
        var old = cleanMsgs(JSON.parse(localStorage.getItem(OLD_KEY) || "[]"));
        if (old.length) store.chats.push(makeChat(old));
        localStorage.removeItem(OLD_KEY);
      } catch (_) {}
    }
    if (!current()) {
      var sorted = store.chats.slice().sort(function (a, b) { return b.updated - a.updated; });
      store.activeId = sorted.length ? sorted[0].id : null;
    }
    if (!store.chats.length) {
      var c = makeChat([]);
      store.chats.push(c); store.activeId = c.id;
    }
    saveStore();
  }

  var css = document.createElement("style");
  css.textContent = [
    "#ngd-ai-btn{position:fixed;bottom:20px;inset-inline-start:20px;z-index:70;display:flex;align-items:center;gap:10px;",
    "background:linear-gradient(135deg,#0d2f57 0%,#092342 55%,#061a33 100%);color:#fff;border:1px solid rgba(243,227,179,.35);border-radius:18px;padding:8px 16px 8px 10px;font:600 14.5px/1 inherit;",
    "cursor:pointer;box-shadow:0 14px 34px rgba(9,35,66,.35),inset 0 1px 0 rgba(255,255,255,.14);transition:transform .25s ease,box-shadow .25s ease}",
    "[dir=rtl] #ngd-ai-btn{padding:8px 10px 8px 16px}",
    "#ngd-ai-btn:hover{transform:translateY(-3px);box-shadow:0 20px 42px rgba(9,35,66,.42),inset 0 1px 0 rgba(255,255,255,.18)}",
    "#ngd-ai-btn:active{transform:translateY(-1px) scale(.98)}",
    "#ngd-ai-btn:focus-visible{outline:3px solid #F3E3B3;outline-offset:3px}",
    ".ngd-ai-btn-icon{position:relative;display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:linear-gradient(145deg,#e6c87a,#B48F4C);color:#092342;box-shadow:0 6px 14px rgba(180,143,76,.45)}",
    ".ngd-ai-btn-icon svg{width:20px;height:20px}",
    ".ngd-ai-btn-dot{position:absolute;top:-3px;inset-inline-end:-3px;width:10px;height:10px;border-radius:50%;background:#2ecc71;border:2px solid #092342}",
    "@media(prefers-reduced-motion:reduce){#ngd-ai-btn{transition:none}#ngd-ai-btn:hover{transform:none}}",
    "#ngd-ai-panel{position:fixed;bottom:84px;inset-inline-start:20px;z-index:71;width:min(380px,calc(100vw - 32px));",
    "height:min(540px,calc(100dvh - 120px));display:none;flex-direction:column;background:#fff;color:#092342;",
    "border:1px solid rgba(9,35,66,.14);border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(9,35,66,.30)}",
    "#ngd-ai-panel.open{display:flex}",
    "#ngd-ai-head{background:#092342;color:#fff;padding:12px 14px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
    "#ngd-ai-head b{font-size:16px}#ngd-ai-head small{display:block;color:#e8dcc0;font-size:13px;margin-top:2px}",
    "#ngd-ai-actions{margin-inline-start:auto;display:flex;align-items:center;gap:6px}",
    "#ngd-ai-close{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1;padding:2px 4px}",
    ".ngd-ai-pill{background:none;border:1px solid rgba(255,255,255,.45);color:#fff;border-radius:999px;padding:4px 10px;font:600 12.5px inherit;cursor:pointer;white-space:nowrap}",
    ".ngd-ai-pill:hover{background:rgba(255,255,255,.12)}",
    "#ngd-ai-history{flex:1;overflow-y:auto;padding:12px;display:none;flex-direction:column;gap:8px;background:#F9F7F1}",
    "#ngd-ai-history.open{display:flex}",
    "#ngd-ai-history h4{margin:2px 2px 4px;font-size:14px}",
    ".ngd-ai-hist-item{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid rgba(9,35,66,.10);border-radius:14px;padding:10px 12px;cursor:pointer;text-align:start;width:100%;font:inherit;color:#092342}",
    ".ngd-ai-hist-item:hover{border-color:#B48F4C}",
    ".ngd-ai-hist-item.active{border-color:#B48F4C;background:#FBF6E9}",
    ".ngd-ai-hist-main{flex:1;min-width:0}",
    ".ngd-ai-hist-title{display:block;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".ngd-ai-hist-date{display:block;font-size:12.5px;color:#6E5C33;margin-top:2px}",
    ".ngd-ai-hist-del{background:none;border:0;color:#a33;font-size:16px;cursor:pointer;line-height:1;padding:4px 6px;border-radius:8px}",
    ".ngd-ai-hist-del:hover{background:rgba(170,51,51,.08)}",
    "#ngd-ai-history .ngd-ai-hist-empty{color:#4F5B66;font-size:14.5px;text-align:center;padding:24px 8px}",
    "#ngd-ai-back{align-self:flex-start;background:#092342;color:#fff;border:0;border-radius:999px;padding:6px 14px;font:600 13px inherit;cursor:pointer}",
    "#ngd-ai-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#F9F7F1}",
    ".ngd-ai-msg{max-width:86%;padding:10px 13px;border-radius:16px;font-size:15px;line-height:1.75;white-space:pre-wrap;word-break:break-word}",
    ".ngd-ai-bot{background:#fff;border:1px solid rgba(9,35,66,.10);align-self:flex-start;border-start-start-radius:4px;white-space:normal}",
    ".ngd-ai-bot p{margin:0 0 8px}.ngd-ai-bot p:last-child{margin-bottom:0}",
    ".ngd-ai-bot ul,.ngd-ai-bot ol{margin:4px 0 8px;padding-inline-start:20px}.ngd-ai-bot ul:last-child,.ngd-ai-bot ol:last-child{margin-bottom:0}",
    ".ngd-ai-bot li{margin:2px 0}.ngd-ai-bot strong{font-weight:700}",
    ".ngd-ai-bot h4{margin:10px 0 4px;font-size:14px}.ngd-ai-bot h4:first-child{margin-top:0}",
    ".ngd-ai-bot code{background:rgba(9,35,66,.07);border-radius:4px;padding:0 4px;font-size:14px}",
    ".ngd-ai-bot a{color:#755A24;text-decoration:underline}",
    ".ngd-ai-user{background:#092342;color:#fff;align-self:flex-end;border-start-end-radius:4px}",
    "#ngd-ai-form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(9,35,66,.10);background:#fff}",
    "#ngd-ai-input{flex:1;border:1px solid rgba(9,35,66,.2);border-radius:12px;padding:10px 12px;font:inherit;font-size:15px;min-width:0}",
    "#ngd-ai-input:focus{outline:2px solid #B48F4C;outline-offset:1px}",
    "#ngd-ai-send{background:#B48F4C;color:#092342;border:0;border-radius:12px;padding:10px 16px;font:700 14px inherit;cursor:pointer}",
    "#ngd-ai-send:disabled{opacity:.55;cursor:wait}",
    ".ngd-ai-actions-row{display:flex;align-items:center;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(9,35,66,.08)}",
    ".ngd-ai-act{background:none;border:1px solid rgba(9,35,66,.18);border-radius:999px;padding:3px 10px;font:600 12.5px inherit;color:#092342;cursor:pointer;line-height:1.6}",
    ".ngd-ai-act:hover{border-color:#B48F4C}",
    ".ngd-ai-act.on{background:#092342;color:#fff;border-color:#092342}",
    ".ngd-ai-rate-thanks{font-size:12.5px;color:#6E5C33}",
    "@media(max-width:640px){#ngd-ai-panel{inset-inline:16px;width:auto;bottom:80px}#ngd-ai-btn{bottom:16px;inset-inline-start:16px}}"
  ].join("");
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.id = "ngd-ai-btn"; btn.type = "button";
  btn.innerHTML = '<span class="ngd-ai-btn-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><path d="M12 7l.9 2.1L15 10l-2.1.9L12 13l-.9-2.1L9 10l2.1-.9z" fill="currentColor" stroke="none"/></svg><span class="ngd-ai-btn-dot"></span></span><span id="ngd-ai-btn-label"></span>';
  var panel = document.createElement("section");
  panel.id = "ngd-ai-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "false");
  panel.innerHTML =
    '<div id="ngd-ai-head"><div><b id="ngd-ai-title"></b><small id="ngd-ai-sub"></small></div>' +
    '<div id="ngd-ai-actions">' +
    '<button id="ngd-ai-hist-btn" class="ngd-ai-pill" type="button"></button>' +
    '<button id="ngd-ai-clear" class="ngd-ai-pill" type="button"></button>' +
    '<button id="ngd-ai-close" type="button">×</button></div></div>' +
    '<div id="ngd-ai-history"></div>' +
    '<div id="ngd-ai-msgs" aria-live="polite"></div>' +
    '<form id="ngd-ai-form"><input id="ngd-ai-input" type="text" maxlength="1000" autocomplete="off">' +
    '<button id="ngd-ai-send" type="submit"></button></form>';
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var msgs = panel.querySelector("#ngd-ai-msgs");
  var histBox = panel.querySelector("#ngd-ai-history");
  var form = panel.querySelector("#ngd-ai-form");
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
    panel.querySelector("#ngd-ai-hist-btn").textContent = t.hist;
    input.placeholder = t.ph;
    sendBtn.textContent = t.send;
    if (histBox.classList.contains("open")) renderHistory();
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
  function addMsg(text, who, withActions) {
    var d = document.createElement("div");
    d.className = "ngd-ai-msg " + (who === "user" ? "ngd-ai-user" : "ngd-ai-bot");
    if (who === "user") d.textContent = text; else d.innerHTML = renderMd(text);
    if (withActions) addActions(d, text);
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  /* تقييم الإجابات: يُحفظ على الجهاز، ويُرسل عدّاد مجهول لقاعدة البيانات إن توفرت الإعدادات */
  var RATE_KEY = "ngd-ai-ratings";
  function ratings() { try { return JSON.parse(localStorage.getItem(RATE_KEY) || "{}"); } catch (_) { return {}; } }
  function answerId(text) {
    var h = 0; for (var i = 0; i < text.length; i++) h = ((h << 5) - h + text.charCodeAt(i)) | 0;
    return "a" + (h >>> 0).toString(36) + "-" + text.length;
  }
  var lastRatingAt = 0;
  function sendRating(rating) {
    if (Date.now() - lastRatingAt < 10000) return;
    lastRatingAt = Date.now();
    var cfg = window.NGD_SUPABASE_CONFIG;
    if (!cfg || !cfg.supabaseUrl || !cfg.supabaseKey) return;
    try {
      fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/ai_answer_ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: cfg.supabaseKey,
                   Authorization: "Bearer " + cfg.supabaseKey, Prefer: "return=minimal" },
        body: JSON.stringify({ rating: rating, lang: lang() })
      }).catch(function () {});
    } catch (_) {}
  }
  function addActions(div, text) {
    var t = T[lang()], id = answerId(text), saved = ratings()[id];
    var row = document.createElement("div"); row.className = "ngd-ai-actions-row";
    var copy = document.createElement("button");
    copy.type = "button"; copy.className = "ngd-ai-act"; copy.textContent = "⧉ " + t.copy;
    copy.addEventListener("click", function () {
      var done = function () { copy.textContent = t.copied; setTimeout(function () { copy.textContent = "⧉ " + t.copy; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
      else {
        var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
        ta.select(); try { document.execCommand("copy"); } catch (_) {} ta.remove(); done();
      }
    });
    row.appendChild(copy);
    [["up", "👍", t.good], ["down", "👎", t.bad]].forEach(function (spec) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "ngd-ai-act" + (saved === spec[0] ? " on" : "");
      b.textContent = spec[1]; b.title = spec[2]; b.setAttribute("aria-label", spec[2]);
      b.addEventListener("click", function () {
        var all = ratings(); all[id] = spec[0];
        try { localStorage.setItem(RATE_KEY, JSON.stringify(all)); } catch (_) {}
        row.querySelectorAll(".ngd-ai-act").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        if (!row.querySelector(".ngd-ai-rate-thanks")) {
          var th = document.createElement("span"); th.className = "ngd-ai-rate-thanks";
          th.textContent = T[lang()].thanks; row.appendChild(th);
        }
        sendRating(spec[0]);
      });
      row.appendChild(b);
    });
    div.appendChild(row);
  }
  function renderChat() {
    msgs.innerHTML = "";
    var c = current();
    greeted = !!(c && c.messages.length);
    if (greeted) c.messages.forEach(function (m) { addMsg(m.content, m.role === "user" ? "user" : "bot", m.role !== "user"); });
    else addMsg(endpoint ? T[lang()].hello : T[lang()].off, "bot");
    msgs.scrollTop = msgs.scrollHeight;
  }
  function showChat() {
    histBox.classList.remove("open");
    msgs.style.display = ""; form.style.display = "";
  }
  function fmtDate(ts) {
    try {
      return new Date(ts).toLocaleString(lang() === "en" ? "en-GB" : "ar-EG",
        { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    } catch (_) { return ""; }
  }
  function renderHistory() {
    var t = T[lang()];
    histBox.innerHTML = "";
    var back = document.createElement("button");
    back.id = "ngd-ai-back"; back.type = "button"; back.textContent = "‹ " + t.back;
    back.addEventListener("click", function () { showChat(); input.focus(); });
    histBox.appendChild(back);
    var h = document.createElement("h4"); h.textContent = t.hist; histBox.appendChild(h);
    var list = store.chats.filter(function (c) { return c.messages.length; })
      .sort(function (a, b) { return b.updated - a.updated; });
    if (!list.length) {
      var empty = document.createElement("div");
      empty.className = "ngd-ai-hist-empty"; empty.textContent = t.noHist;
      histBox.appendChild(empty); return;
    }
    list.forEach(function (c) {
      var item = document.createElement("div");
      item.className = "ngd-ai-hist-item" + (c.id === store.activeId ? " active" : "");
      item.setAttribute("role", "button"); item.tabIndex = 0;
      var main = document.createElement("span"); main.className = "ngd-ai-hist-main";
      var title = document.createElement("span"); title.className = "ngd-ai-hist-title";
      title.textContent = c.title || t.untitled;
      var date = document.createElement("span"); date.className = "ngd-ai-hist-date";
      date.textContent = fmtDate(c.updated);
      main.appendChild(title); main.appendChild(date);
      var del = document.createElement("button");
      del.type = "button"; del.className = "ngd-ai-hist-del"; del.textContent = "🗑";
      del.setAttribute("aria-label", t.del); del.title = t.del;
      del.addEventListener("click", function (e) {
        e.stopPropagation();
        store.chats = store.chats.filter(function (x) { return x.id !== c.id; });
        if (!current()) {
          var sorted = store.chats.slice().sort(function (a, b) { return b.updated - a.updated; });
          if (sorted.length) store.activeId = sorted[0].id;
          else { var nc = makeChat([]); store.chats.push(nc); store.activeId = nc.id; }
          renderChat();
        }
        saveStore(); renderHistory();
      });
      function open() {
        store.activeId = c.id; saveStore();
        showChat(); renderChat(); input.focus();
      }
      item.addEventListener("click", open);
      item.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      item.appendChild(main); item.appendChild(del);
      histBox.appendChild(item);
    });
  }
  loadStore();
  renderChat();
  btn.addEventListener("click", function () {
    applyLang();
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) {
      msgs.scrollTop = msgs.scrollHeight;
      input.focus();
    }
  });
  panel.querySelector("#ngd-ai-hist-btn").addEventListener("click", function () {
    if (histBox.classList.contains("open")) { showChat(); input.focus(); return; }
    renderHistory();
    histBox.classList.add("open");
    msgs.style.display = "none"; form.style.display = "none";
  });
  panel.querySelector("#ngd-ai-clear").addEventListener("click", function () {
    /* محادثة جديدة من غير مسح القديمة: تفضل محفوظة في «المحادثات السابقة» */
    var c = current();
    if (!c || c.messages.length) {
      var nc = makeChat([]);
      store.chats.push(nc); store.activeId = nc.id;
      saveStore();
    }
    showChat(); renderChat(); input.focus();
  });
  panel.querySelector("#ngd-ai-close").addEventListener("click", function () { panel.classList.remove("open"); btn.focus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") panel.classList.remove("open"); });
  new MutationObserver(applyLang).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  applyLang();
  /* بوابة الطالب تقدر تفتح المساعد بسؤال جاهز عن خطوة الطالب الجاية
     (تعبئة فقط، الطالب يراجع ويرسل بنفسه حتى لا يُستهلك حد أسئلته) */
  function askAbqarino(text) {
    applyLang();
    panel.classList.add("open");
    showChat();
    if (text) input.value = text;
    msgs.scrollTop = msgs.scrollHeight;
    input.focus();
  }
  window.NGD_ASK_ABQARINO = askAbqarino;
  document.addEventListener("ngd:ask-abqarino", function (e) {
    askAbqarino(e.detail && e.detail.text);
    window.NGD_PENDING_ASK = null;
  });
  if (window.NGD_PENDING_ASK && Date.now() - window.NGD_PENDING_ASK.at < 20000) {
    askAbqarino(window.NGD_PENDING_ASK.text);
    window.NGD_PENDING_ASK = null;
  }

  panel.querySelector("#ngd-ai-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    addMsg(text, "user");
    if (!endpoint) { addMsg(T[lang()].off, "bot"); return; }
    var chat = current();
    if (!chat) { chat = makeChat([]); store.chats.push(chat); store.activeId = chat.id; }
    chat.messages.push({ role: "user", content: text });
    chat.messages = chat.messages.slice(-MSG_MAX);
    if (!chat.title) chat.title = titleFrom(chat.messages);
    chat.updated = Date.now();
    saveStore();
    var typing = addMsg(T[lang()].typing, "bot");
    sendBtn.disabled = true;
    var headers = { "Content-Type": "application/json" };
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && /^sb-.*-auth-token$/.test(k)) {
          var sess = JSON.parse(localStorage.getItem(k) || "{}");
          var tok = sess.access_token || (sess.currentSession && sess.currentSession.access_token);
          if (tok) headers.Authorization = "Bearer " + tok;
          break;
        }
      }
    } catch (err) {}
    fetch(endpoint.replace(/\/$/, "") + "/chat", {
      method: "POST",
      headers: headers,
      body: JSON.stringify({ lang: lang(), messages: chat.messages.slice(-8), studentContext: window.NGD_STUDENT_CONTEXT_TEXT || undefined })
    }).then(function (r) { return r.json(); }).then(function (data) {
      var answer = (data && data.answer) || T[lang()].err;
      typing.innerHTML = renderMd(answer);
      if (data && data.answer && !data.error) addActions(typing, answer);
      if (data && data.answer && !data.error) {
        chat.messages.push({ role: "assistant", content: answer });
        chat.messages = chat.messages.slice(-MSG_MAX);
        chat.updated = Date.now();
        saveStore();
      }
      msgs.scrollTop = msgs.scrollHeight;
    }).catch(function () {
      typing.textContent = T[lang()].err;
    }).finally(function () { sendBtn.disabled = false; input.focus(); });
  });
})();
