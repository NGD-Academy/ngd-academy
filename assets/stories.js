/* نموذج قصص النجاح: يحفظ في جدول ngd_success_stories بقاعدة بيانات الأكاديمية */
(function () {
  "use strict";
  var form = document.getElementById("stories-form");
  if (!form) return;
  var status = document.getElementById("stories-status");
  var submit = document.getElementById("stories-submit");
  function lang() { return (document.documentElement.lang || "ar").indexOf("en") === 0 ? "en" : "ar"; }
  var T = {
    ar: {
      sending: "جارٍ إرسال قصتك…",
      ok: "وصلتنا قصتك، شكرًا لك! سنراجعها، ولن ننشر شيئًا إلا حسب إذن النشر الذي اخترته.",
      fail: "تعذر إرسال القصة الآن. جرّب مرة أخرى، أو أرسلها عبر نموذج التواصل الرسمي أو بريد الأكاديمية ngd.academy@gmail.com.",
      short: "اكتب تجربتك وما استفدته بجمل أوضح قبل الإرسال."
    },
    en: {
      sending: "Sending your story…",
      ok: "Your story reached us, thank you! We will review it and publish nothing except as your permission allows.",
      fail: "Your story could not be sent now. Try again, or send it via the official contact form or the academy email ngd.academy@gmail.com.",
      short: "Please write your experience and what you gained more clearly before sending."
    }
  };
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = T[lang()];
    var data = new FormData(form);
    if (String(data.get("website") || "").trim()) return; /* honeypot */
    var payload = {
      name: String(data.get("name") || "").trim(),
      participant_type: String(data.get("participant_type") || "").trim(),
      course_or_role: String(data.get("course_or_role") || "").trim(),
      experience: String(data.get("experience") || "").trim(),
      benefit: String(data.get("benefit") || "").trim(),
      quote: String(data.get("quote") || "").trim(),
      publish_permission: String(data.get("publish_permission") || "").trim(),
      contact: String(data.get("contact") || "").trim()
    };
    if (payload.experience.length < 20 || payload.benefit.length < 10) {
      status.textContent = t.short;
      return;
    }
    var cfg = window.NGD_SUPABASE_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseKey) { status.textContent = t.fail; return; }
    submit.disabled = true;
    status.textContent = t.sending;
    fetch(cfg.supabaseUrl + "/rest/v1/ngd_success_stories", {
      method: "POST",
      headers: {
        "apikey": cfg.supabaseKey,
        "Authorization": "Bearer " + cfg.supabaseKey,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error("insert failed");
      form.reset();
      status.textContent = t.ok;
    }).catch(function () {
      status.textContent = t.fail;
    }).finally(function () {
      submit.disabled = false;
    });
  });
})();
