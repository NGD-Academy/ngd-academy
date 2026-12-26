/* نموذج طلب الانضمام كمدرب: يحفظ في جدول ngd_trainer_applications
   بقاعدة بيانات الأكاديمية، وتظهر الطلبات للإدارة فقط في admin.html */
(function () {
  "use strict";
  function lang() { return (document.documentElement.lang || "ar").indexOf("en") === 0 ? "en" : "ar"; }
  var form = document.getElementById("trainer-form");
  if (!form) return;
  var status = document.getElementById("trainer-status");
  var renderedAt = Date.now();
  var submit = document.getElementById("trainer-submit");
  var T = {
    ar: {
      sending: "جارٍ إرسال طلبك…",
      ok: "وصلنا طلبك، شكرًا لك! سيراجعه فريق الأكاديمية ويتواصل معك عند ملاءمته لخطط الأكاديمية. التقديم لا يعني القبول التلقائي.",
      fail: "تعذر إرسال الطلب الآن. جرّب مرة أخرى، أو أرسله عبر بريد الأكاديمية ngd.academy@gmail.com.",
      short: "اكتب خبرتك في موضوع التدريب بجمل أوضح قبل الإرسال.",
      missing: "من فضلك املأ كل الحقول قبل الإرسال، فكلها مطلوبة.",
      cooldown: "أرسلت طلبًا منذ قليل. انتظر دقيقة قبل إرسال طلب آخر.",
      invalid: "راجع البريد الإلكتروني ورقم الهاتف والروابط قبل الإرسال."
    },
    en: {
      sending: "Sending your application…",
      ok: "Your application reached us, thank you! The academy team will review it and contact you if it fits the academy's plans. Applying does not mean automatic acceptance.",
      fail: "Your application could not be sent now. Try again, or send it via the academy email ngd.academy@gmail.com.",
      short: "Please describe your experience in the training topic more clearly before sending.",
      missing: "Please fill in every field before sending; all fields are required.",
      cooldown: "You sent an application a moment ago. Please wait a minute before sending another.",
      invalid: "Please check the email, phone number and links before sending."
    }
  };
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = T[lang()];
    var data = new FormData(form);
    if (String(data.get("website") || "").trim()) return; /* honeypot */
    if (Date.now() - renderedAt < 3000) { status.textContent = t.cooldown; return; } /* time trap */
    try {
      var last = Number(localStorage.getItem("ngd-trainer-last") || 0);
      if (Date.now() - last < 60000) { status.textContent = t.cooldown; return; }
    } catch (err) {}
    var payload = {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      specialty: String(data.get("specialty") || "").trim(),
      track: String(data.get("track") || "").trim(),
      topic: String(data.get("topic") || "").trim(),
      audience: String(data.get("audience") || "").trim(),
      format: String(data.get("format") || "").trim(),
      sessions_count: String(data.get("sessions_count") || "").trim(),
      experience: String(data.get("experience") || "").trim(),
      links: String(data.get("links") || "").trim(),
      notes: String(data.get("notes") || "").trim()
    };
    var caps = { name: 120, email: 160, phone: 40, specialty: 160, track: 80, topic: 200, audience: 200, format: 80, sessions_count: 60, experience: 3000, links: 1000, notes: 1000 };
    Object.keys(caps).forEach(function (k) { payload[k] = payload[k].slice(0, caps[k]); });
    var missing = Object.keys(payload).filter(function (k) { return !payload[k]; });
    if (missing.length) {
      status.textContent = t.missing;
      var field = form.elements[missing[0]];
      if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
      return;
    }
    if (payload.experience.length < 10) { status.textContent = t.short; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email) ||
        !/^[+0-9][0-9\s-]{7,39}$/.test(payload.phone) ||
        /(?:javascript|data|vbscript):/i.test(payload.links)) {
      status.textContent = t.invalid; return;
    }
    var cfg = window.NGD_SUPABASE_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseKey) { status.textContent = t.fail; return; }
    submit.disabled = true;
    status.textContent = t.sending;
    fetch(cfg.supabaseUrl + "/rest/v1/ngd_trainer_applications", {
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
      try { localStorage.setItem("ngd-trainer-last", String(Date.now())); } catch (err) {}
      form.reset();
      status.textContent = t.ok;
    }).catch(function () {
      status.textContent = t.fail;
    }).finally(function () {
      submit.disabled = false;
    });
  });
})();
