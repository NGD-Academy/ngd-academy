/* بحث في الموقع كله: صفحات وأقسام وكورسات ودروس */
(function () {
  "use strict";
  var PAGES = [
    { href: "index.html#about", ar: "عن الأكاديمية", en: "About the academy", kind: "section", kw: "تعريف هوية أكاديمية" },
    { href: "index.html#impact", ar: "أثرنا بالأرقام", en: "Our impact in numbers", kind: "section", kw: "أرقام إحصائيات برامج ساعات أعضاء" },
    { href: "index.html#founder", ar: "كلمة المؤسس", en: "Founder's word", kind: "section", kw: "مؤسس شهاب" },
    { href: "programs.html", ar: "البرامج والكورسات", en: "Programs and courses", kind: "page", kw: "كورسات مسارات تدريب شهادة" },
    { href: "events.html", ar: "الفعاليات والمعسكرات", en: "Events and camps", kind: "page", kw: "فعاليات معسكرات ورش" },
    { href: "volunteer.html", ar: "التطوع", en: "Volunteering", kind: "page", kw: "متطوع لجان انضم فريق" },
    { href: "trainer.html", ar: "انضم كمدرب", en: "Join as a trainer", kind: "page", kw: "مدرب تدريس محاضر تقديم كورس" },
    { href: "path-quiz.html", ar: "اكتشف مسارك", en: "Discover your path", kind: "page", kw: "اختبار مسار كورس ابدأ تحديد" },
    { href: "committee-quiz.html", ar: "اختر لجنتك", en: "Choose your committee", kind: "page", kw: "اختبار لجنة تطوع دور" },
    { href: "study-planner.html", ar: "مخطط المذاكرة", en: "Study planner", kind: "page", kw: "جدول مذاكرة خطة أيام كورس تنظيم وقت" },
    { href: "learning-calculator.html", ar: "حاسبة وقت التعلم", en: "Learning-time calculator", kind: "page", kw: "حاسبة وقت تعلم ساعات أسبوع مدة كورس" },
    { href: "index.html#methodology", ar: "منهجيتنا", en: "Our methodology", kind: "section", kw: "منهجية طريقة تعليم" },
    { href: "index.html#journey", ar: "رحلة الطالب", en: "Student journey", kind: "section", kw: "رحلة طالب خطوات" },
    { href: "index.html#structure", ar: "هيكل الأكاديمية واللجان", en: "Academy structure and committees", kind: "section", kw: "هيكل لجان تنظيم موارد بشرية محتوى تسويق" },
    { href: "index.html#volunteer-journey", ar: "رحلة المتطوع", en: "Volunteer journey", kind: "section", kw: "رحلة متطوع تقديم مقابلة تدريب" },
    { href: "index.html#future", ar: "إلى أين نتجه؟", en: "Where are we heading?", kind: "section", kw: "مستقبل خطط اتجاه" },
    { href: "index.html#student-portal", ar: "بوابة الطلاب والكورسات المسجلة", en: "Student portal and recorded courses", kind: "section", kw: "بوابة طالب كورسات مسجلة شهادة" },
    { href: "index.html#faq", ar: "الأسئلة الشائعة", en: "Frequently asked questions", kind: "section", kw: "أسئلة شائعة استفسارات" },
    { href: "login.html", ar: "تسجيل الدخول وبوابة الطلاب", en: "Sign in and student portal", kind: "page", kw: "دخول حساب تسجيل بوابة" },
    { href: "certificate-verify.html", ar: "التحقق من الشهادة", en: "Verify a certificate", kind: "page", kw: "تحقق شهادة رقم تسلسلي" },
    { href: "contact.html", ar: "تواصل معنا", en: "Contact us", kind: "page", kw: "تواصل بريد رسالة استفسار" },
    { href: "index.html#contact-links", ar: "روابط المنصات الرسمية", en: "Official platform links", kind: "section", kw: "فيسبوك لينكدإن تليجرام واتساب منصات" },
    { href: "privacy.html", ar: "سياسة الخصوصية", en: "Privacy policy", kind: "page", kw: "خصوصية بيانات" }
  ];
  var T = {
    ar: { btn: "بحث", title: "ابحث في الموقع", ph: "ابحث عن صفحة أو كورس أو درس…", page: "صفحة", section: "قسم في الرئيسية", course: "كورس", lesson: "درس في", none: "لا توجد نتائج مطابقة، جرّب كلمة أخرى.", hint: "اكتب كلمتين على الأقل لبدء البحث في الصفحات والأقسام والكورسات والدروس.", close: "إغلاق البحث" },
    en: { btn: "Search", title: "Search the site", ph: "Search for a page, course or lesson…", page: "Page", section: "Homepage section", course: "Course", lesson: "Lesson in", none: "No matching results, try another word.", hint: "Type at least two characters to search pages, sections, courses and lessons.", close: "Close search" }
  };
  function lang() { return (document.documentElement.lang || "ar").indexOf("en") === 0 ? "en" : "ar"; }
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[ً-ٰٟ]/g, "").replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  var style = document.createElement("style");
  style.textContent =
    ".ngd-site-search-btn{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border:1px solid rgba(255,255,255,.28);border-radius:8px;background:transparent;color:#fff;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}" +
    ".ngd-site-search-btn:hover{border-color:#B48F4C;color:#E5C98D}" +
    ".ngd-site-search-btn svg{width:15px;height:15px;flex:0 0 auto}" +
    ".ngd-search-overlay{position:fixed;inset:0;z-index:200;background:rgba(6,24,46,.72);display:none;padding:7vh 16px 16px}" +
    ".ngd-search-overlay.open{display:block}" +
    ".ngd-search-box{width:min(680px,100%);margin:0 auto;background:#fff;border-radius:20px;box-shadow:0 30px 70px rgba(0,0,0,.35);overflow:hidden;font-family:'IBM Plex Sans Arabic',sans-serif}" +
    ".ngd-search-head{display:flex;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid rgba(9,35,66,.10)}" +
    ".ngd-search-head input{flex:1;border:0;outline:0;font:inherit;font-size:17px;color:#092342;background:transparent;min-width:0}" +
    ".ngd-search-close{border:1px solid rgba(9,35,66,.15);background:#F9F7F1;border-radius:8px;width:38px;height:38px;font-size:18px;cursor:pointer;color:#092342;flex:0 0 auto}" +
    ".ngd-search-results{max-height:62vh;overflow:auto;padding:12px;display:grid;gap:8px}" +
    ".ngd-search-hit{display:block;background:#F9F7F1;border:1px solid rgba(9,35,66,.10);border-radius:14px;padding:11px 15px;text-decoration:none;color:#092342}" +
    ".ngd-search-hit:hover{border-color:#B48F4C}" +
    ".ngd-search-hit strong{display:block;font-size:15.5px}" +
    ".ngd-search-hit span{display:block;font-size:13px;color:#4F5B66;margin-top:2px}" +
    ".ngd-search-none{color:#4F5B66;font-size:15px;margin:6px 4px}" +
    "@media(max-width:760px){.ngd-site-search-btn{padding:6px 8px}.ngd-site-search-btn .ngd-search-label{display:none}.ngd-search-overlay{padding-top:4vh}.top{gap:8px}.top .brand{font-size:13px;gap:8px}.ngd-bar{gap:8px}.ngd-brand{font-size:13px;gap:8px}}";
  document.head.appendChild(style);

  var overlay = document.createElement("div");
  overlay.className = "ngd-search-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.innerHTML =
    '<div class="ngd-search-box">' +
    '<div class="ngd-search-head">' +
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B48F4C" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path stroke-linecap="round" d="m20 20-3.5-3.5"/></svg>' +
    '<input type="search" id="ngd-site-search-input" autocomplete="off">' +
    '<button type="button" class="ngd-search-close" aria-label="Close">✕</button>' +
    "</div>" +
    '<div class="ngd-search-results" id="ngd-site-search-results" aria-live="polite"></div>' +
    "</div>";
  document.body.appendChild(overlay);
  var input = overlay.querySelector("input");
  var box = overlay.querySelector(".ngd-search-results");
  var closeBtn = overlay.querySelector(".ngd-search-close");

  var coursesLoaded = !!window.NGD_COURSE_SEARCH_INDEX;
  function loadCourses() {
    if (coursesLoaded) return;
    coursesLoaded = true;
    var s = document.createElement("script");
    s.src = "assets/course-search-index.js?v=20261220-search";
    s.onload = render;
    document.head.appendChild(s);
  }

  function render() {
    var t = T[lang()];
    input.placeholder = t.ph;
    closeBtn.setAttribute("aria-label", t.close);
    var q = norm(input.value);
    if (q.length < 2) { box.innerHTML = '<p class="ngd-search-none">' + t.hint + "</p>"; return; }
    var hits = [];
    PAGES.forEach(function (p) {
      if (norm(p.ar + " " + p.en + " " + p.kw).indexOf(q) !== -1)
        hits.push({ href: p.href, main: lang() === "en" ? p.en : p.ar, sub: t[p.kind] });
    });
    (window.NGD_COURSE_SEARCH_INDEX || []).forEach(function (c) {
      if (norm(c.titleAr + " " + c.title).indexOf(q) !== -1)
        hits.push({ href: "student.html?course=" + encodeURIComponent(c.id), main: c.titleAr, sub: t.course + " · " + c.title });
      (c.lessons || []).forEach(function (l) {
        if (norm(l.title).indexOf(q) !== -1)
          hits.push({ href: "student.html?course=" + encodeURIComponent(c.id) + "&lesson=" + encodeURIComponent(l.id), main: l.title, sub: t.lesson + " " + c.titleAr });
      });
    });
    box.innerHTML = hits.length
      ? hits.slice(0, 20).map(function (h) {
          return '<a class="ngd-search-hit" href="' + h.href + '"><strong>' + esc(h.main) + "</strong><span>" + esc(h.sub) + "</span></a>";
        }).join("")
      : '<p class="ngd-search-none">' + t.none + "</p>";
  }

  function open() {
    overlay.classList.add("open");
    loadCourses();
    render();
    setTimeout(function () { input.focus(); }, 30);
  }
  function close() { overlay.classList.remove("open"); }

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ngd-site-search-btn";
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path stroke-linecap="round" d="m20 20-3.5-3.5"/></svg><span class="ngd-search-label"></span>';
  function labelBtn() {
    btn.querySelector(".ngd-search-label").textContent = T[lang()].btn;
    btn.setAttribute("aria-label", T[lang()].title);
  }
  labelBtn();
  btn.addEventListener("click", open);

  var host = document.querySelector(".ngd-actions") ||
             document.querySelector("header .header-actions") ||
             document.querySelector(".portal-nav");
  if (host) host.insertBefore(btn, host.firstChild);
  else {
    btn.style.cssText = "position:fixed;bottom:84px;inset-inline-end:20px;z-index:60;background:#092342;box-shadow:0 10px 24px rgba(9,35,66,.25)";
    document.body.appendChild(btn);
  }

  input.addEventListener("input", render);
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
  });
  new MutationObserver(function () { labelBtn(); if (overlay.classList.contains("open")) render(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
