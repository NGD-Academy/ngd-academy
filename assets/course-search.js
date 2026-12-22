/* بحث فوري في الكورسات المسجلة ودروسها من الصفحة الرئيسية */
(function () {
  "use strict";
  var input = document.getElementById("ngd-course-search");
  var box = document.getElementById("ngd-course-search-results");
  if (!input || !box || !window.NGD_COURSE_SEARCH_INDEX) return;
  var lang = function () { return (document.documentElement.lang || "ar").indexOf("en") === 0 ? "en" : "ar"; };
  var T = {
    ar: { course: "كورس", lesson: "درس في", none: "لا توجد نتائج مطابقة، جرّب كلمة أخرى.", open: "افتح في بوابة الطلاب" },
    en: { course: "Course", lesson: "Lesson in", none: "No matching results, try another word.", open: "Open in the student portal" }
  };
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[ً-ٰٟ]/g, "").replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function render() {
    var q = norm(input.value), t = T[lang()];
    if (q.length < 2) { box.innerHTML = ""; box.classList.add("hidden"); return; }
    var hits = [];
    window.NGD_COURSE_SEARCH_INDEX.forEach(function (c) {
      if (norm(c.titleAr + " " + c.title).indexOf(q) !== -1)
        hits.push({ href: "student.html?course=" + encodeURIComponent(c.id), main: c.titleAr, sub: t.course + " · " + c.title });
      c.lessons.forEach(function (l) {
        if (norm(l.title).indexOf(q) !== -1)
          hits.push({ href: "student.html?course=" + encodeURIComponent(c.id) + "&lesson=" + encodeURIComponent(l.id),
                      main: l.title, sub: t.lesson + " " + c.titleAr });
      });
    });
    box.classList.remove("hidden");
    box.innerHTML = hits.length
      ? hits.slice(0, 12).map(function (h) {
          return '<a class="ngd-search-hit" href="' + h.href + '"><strong>' + esc(h.main) + "</strong>" +
                 "<span>" + esc(h.sub) + " — " + t.open + "</span></a>";
        }).join("")
      : '<p class="ngd-search-none">' + t.none + "</p>";
  }
  var style = document.createElement("style");
  style.textContent =
    "#ngd-course-search-results{margin-top:12px;display:grid;gap:8px;text-align:start}" +
    "#ngd-course-search-results.hidden{display:none}" +
    ".ngd-search-hit{display:block;background:#F9F7F1;border:1px solid rgba(9,35,66,.12);border-radius:14px;padding:10px 14px;text-decoration:none;color:#092342}" +
    ".ngd-search-hit:hover{border-color:#B48F4C}" +
    ".ngd-search-hit strong{display:block;font-size:15.5px}" +
    ".ngd-search-hit span{display:block;font-size:13.5px;color:#4F5B66;margin-top:2px}" +
    ".ngd-search-none{color:#4F5B66;font-size:15px;margin:0}";
  document.head.appendChild(style);
  input.addEventListener("input", render);
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
