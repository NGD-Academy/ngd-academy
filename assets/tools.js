/* NGD Academy free tools: study planner + learning-time calculator.
   Real course/lesson durations from the portal catalogue (12 courses).
   Study time = lesson video + ~10 min lesson quiz + 30 min final exam.
   No login required; plan checkmarks persist in localStorage. */
(function () {
  'use strict';
  var root = document.getElementById('ngd-tool');
  if (!root) return;
  var kind = root.getAttribute('data-tool');
  var COURSES = [{"id":"content-writing","ar":"كتابة محتوى السوشيال ميديا","en":"Content Writing for Social Media","lessons":[["المحاضرة الأولى",65],["المحاضرة الثانية 1",6],["المحاضرة الثانية 2",6],["المحاضرة الثانية 3",6]]},{"id":"ai-design","ar":"التصميم باستخدام الذكاء الاصطناعي","en":"AI Design","lessons":[["المحاضرة 01 - الجزء 1",46],["المحاضرة 01 - الجزء 2",46],["المحاضرة 02 - الجزء 1",65],["المحاضرة 02 - الجزء 2",65],["المحاضرة 03 - الجزء 1",46],["المحاضرة 03 - الجزء 2",46],["المحاضرة 04 - الجزء 1",49],["المحاضرة 04 - الجزء 2",49]]},{"id":"hr-session","ar":"سيشن الموارد البشرية HR Session","en":"HR Session","lessons":[["المحاضرة 01 - الجزء 1",46],["المحاضرة 01 - الجزء 2",46]]},{"id":"linkedin-session","ar":"سيشن لينكدإن LinkedIn Session","en":"LinkedIn Session","lessons":[["المحاضرة 01 - الجزء 1",40],["المحاضرة 01 - الجزء 2",40]]},{"id":"stress-management","ar":"سيشن إدارة الضغوط النفسية","en":"Stress Management Session","lessons":[["المحاضرة 01 - الجزء 1",41],["المحاضرة 01 - الجزء 2",41]]},{"id":"ai-video-creation","ar":"كورس صناعة الفيديو بالذكاء الاصطناعي","en":"Ai Video Creation Course","lessons":[["المحاضرة 01 - الجزء 1",46],["المحاضرة 01 - الجزء 2",46],["المحاضرة 02",52],["المحاضرة 03 - الجزء 1",47],["المحاضرة 03 - الجزء 2",47],["المحاضرة 04 - الجزء 1",45],["المحاضرة 04 - الجزء 2",45],["المحاضرة 05 - الجزء 1",55],["المحاضرة 05 - الجزء 2",55],["المحاضرة 06 - الجزء 1",53],["المحاضرة 06 - الجزء 2",53]]},{"id":"programming","ar":"كورس البرمجة Programming Course","en":"Programming Course","lessons":[["المحاضرة 01 - الجزء 1",48],["المحاضرة 01 - الجزء 2",48],["المحاضرة 02 - الجزء 1",43],["المحاضرة 02 - الجزء 2",43],["المحاضرة 03",21],["المحاضرة 04 - الجزء 1",55],["المحاضرة 04 - الجزء 2",55],["المحاضرة 05 - الجزء 1",58],["المحاضرة 05 - الجزء 2",58],["المحاضرة 06 - الجزء 1",48],["المحاضرة 06 - الجزء 2",48],["المحاضرة 07 - الجزء 1",37],["المحاضرة 07 - الجزء 2",37],["المحاضرة 08 - الجزء 1",46],["المحاضرة 08 - الجزء 2",46],["المحاضرة 09",33],["المحاضرة 10",15]]},{"id":"cv-workshop","ar":"ورشة كتابة السيرة الذاتية CV Workshop","en":"CV Workshop","lessons":[["المحاضرة 01 - الجزء 1",59],["المحاضرة 01 - الجزء 2",59],["المحاضرة 02 - الجزء 1",44],["المحاضرة 02 - الجزء 2",44]]},{"id":"soft-skills","ar":"كورس المهارات الشخصية Soft skills","en":"Soft skills Course","lessons":[["المحاضرة 01",42],["المحاضرة 02 - الجزء 1",34],["المحاضرة 02 - الجزء 2",35]]},{"id":"content-writing-course","ar":"كتابة المحتوى التسويقي والمقالات","en":"Marketing Content & Article Writing","lessons":[["المحاضرة 01",59],["المحاضرة 02 - الجزء 1",45],["المحاضرة 02 - الجزء 2",45],["المحاضرة 03 - الجزء 1",62],["المحاضرة 03 - الجزء 2",62]]},{"id":"web-development","ar":"كورس تطوير الويب","en":"WEB development Course","lessons":[["المحاضرة 01 - الجزء 1",52],["المحاضرة 01 - الجزء 2",52],["المحاضرة 02 - الجزء 1",45],["المحاضرة 02 - الجزء 2",45],["المحاضرة 03 - الجزء 1",51],["المحاضرة 03 - الجزء 2",51]]},{"id":"ai-course","ar":"كورس الذكاء الاصطناعي Ai Course","en":"Ai Course","lessons":[["المحاضرة الأولى - الجزء الأول",39],["المحاضرة الأولى - الجزء الثاني",39],["المحاضرة الثانية",49],["المحاضرة الثالثة - الجزء الأول",40],["المحاضرة الثالثة - الجزء الثاني",40],["المحاضرة الرابعة - الجزء الأول",65],["المحاضرة الرابعة - الجزء الثاني",65],["المحاضرة الخامسة - الجزء الأول",54],["المحاضرة الخامسة - الجزء الثاني",54],["المحاضرة السادسة - الجزء الأول",47],["المحاضرة السادسة - الجزء الثاني",47]]}];
  var QUIZ_MIN = 10, FINAL_MIN = 30;

  function lang() { try { return localStorage.getItem('ngd-lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; } }
  function t(pair) { return pair[lang() === 'en' ? 1 : 0]; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function courseById(id) { for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === id) return COURSES[i]; return COURSES[0]; }
  function courseName(c) { return lang() === 'en' ? c.en : c.ar; }
  function lessonMin(c) { return c.lessons.reduce(function (s, l) { return s + l[1]; }, 0); }
  function totalMin(c) { return lessonMin(c) + c.lessons.length * QUIZ_MIN + FINAL_MIN; }
  function fmtDur(min) {
    min = Math.round(min);
    var h = Math.floor(min / 60), m = min % 60;
    if (lang() === 'en') return h ? (h + 'h' + (m ? ' ' + m + 'm' : '')) : (m + 'm');
    if (!h) return m + ' دقيقة';
    return h + ' ساعة' + (m ? ' و' + m + ' دقيقة' : '');
  }
  function fmtHours(min) { var v = min / 60; return (Math.round(v * 10) / 10).toString(); }
  var WEEKDAYS = [['الأحد','Sunday'],['الاثنين','Monday'],['الثلاثاء','Tuesday'],['الأربعاء','Wednesday'],['الخميس','Thursday'],['الجمعة','Friday'],['السبت','Saturday']];
  var MONTHS = [['يناير','January'],['فبراير','February'],['مارس','March'],['أبريل','April'],['مايو','May'],['يونيو','June'],['يوليو','July'],['أغسطس','August'],['سبتمبر','September'],['أكتوبر','October'],['نوفمبر','November'],['ديسمبر','December']];
  function fmtDate(d) {
    var wd = t(WEEKDAYS[d.getDay()]), mo = t(MONTHS[d.getMonth()]);
    return lang() === 'en' ? (wd + ', ' + mo + ' ' + d.getDate() + ', ' + d.getFullYear())
                            : (wd + ' ' + d.getDate() + ' ' + mo + ' ' + d.getFullYear());
  }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseDate(v) { var p = String(v || '').split('-'); if (p.length !== 3) return null; var d = new Date(+p[0], +p[1] - 1, +p[2]); return isNaN(d) ? null : d; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }

  var UI = {
    course: ['الكورس', 'Course'],
    lessons: ['درس', 'lessons'],
    totalStudy: ['إجمالي وقت المذاكرة التقريبي', 'Approximate total study time'],
    note: ['الوقت شامل مدة الدروس واختبار قصير بعد كل درس والامتحان النهائي.', 'Includes lesson videos, a short quiz after each lesson, and the final exam.'],
    startCourse: ['ابدأ الكورس في بوابة الطلاب', 'Start the course in the student portal'],
    /* planner */
    startDate: ['تاريخ البداية', 'Start date'],
    byDays: ['عدد الأيام', 'Number of days'],
    byEnd: ['تاريخ النهاية', 'End date'],
    daysCount: ['عايز تخلص في كام يوم؟', 'Finish within how many days?'],
    endDate: ['عايز تخلص يوم إيه؟', 'Finish by which date?'],
    hoursDay: ['ساعات المذاكرة في اليوم', 'Study hours per day'],
    restDays: ['أيام الراحة (من غير مذاكرة)', 'Rest days (no studying)'],
    makePlan: ['اعمل الجدول', 'Build my schedule'],
    yourPlan: ['جدولك يوم بيوم', 'Your day-by-day schedule'],
    studyDays: ['أيام مذاكرة', 'study days'],
    finishOn: ['تخلص يوم', 'You finish on'],
    perDay: ['في اليوم حوالي', 'About per day'],
    lessonQuiz: ['+ اختباره القصير', '+ its short quiz'],
    finalExam: ['الامتحان النهائي والشهادة', 'Final exam & certificate'],
    rest: ['راحة', 'Rest'],
    done: ['خلصت', 'Done'],
    progress: ['تقدمك في الجدول', 'Schedule progress'],
    print: ['اطبع الجدول', 'Print schedule'],
    download: ['نزّل الجدول (تقويم)', 'Download schedule (calendar)'],
    toCalc: ['مش عارف الوقت المناسب؟ جرّب حاسبة وقت التعلم', 'Not sure about the pace? Try the learning-time calculator'],
    savedAccount: ['خطتك محفوظة في حسابك وتظهر لك من أي جهاز.', 'Your plan is saved to your account and available on any device.'],
    savedLocal: ['سجّل دخولك عشان خطتك تتحفظ في حسابك وتظهر من أي جهاز.', 'Sign in to save your plan to your account and use it on any device.'],
    warnTight: ['الوقت اللي اخترته ضيق على الكورس ده.', 'The time you chose is tight for this course.'],
    warnNeed: ['محتاج على الأقل', 'You need at least'],
    warnOr: ['أو تزود المذاكرة لـ', 'or raise studying to'],
    warnPerDay: ['ساعة في اليوم عشان تخلص في معادك. الجدول اللي تحت معمول بأقرب معاد ممكن.', 'hours a day to finish on time. The schedule below uses the earliest possible finish.'],
    fits: ['الجدول مريح ويناسب وقتك.', 'This schedule fits your time comfortably.'],
    /* calculator */
    weeks: ['عايز تخلص في كام أسبوع؟', 'Finish within how many weeks?'],
    daysWeek: ['أيام مذاكرة في الأسبوع', 'Study days per week'],
    youNeed: ['محتاج تذاكر', 'You need to study'],
    hoursPerDay: ['ساعة في اليوم', 'hours per day'],
    lessonsWeek: ['درس في الأسبوع تقريبًا', 'lessons per week approx.'],
    comfortable: ['إيقاع مريح جدًا، تقدر تلتزم بيه بسهولة.', 'A very comfortable pace you can easily keep.'],
    doable: ['إيقاع معقول لو التزمت بأيام المذاكرة.', 'A reasonable pace if you stick to your study days.'],
    heavy: ['إيقاع تقيل شوية، ممكن يتعبك مع الوقت.', 'A heavy pace that may wear you down over time.'],
    unrealistic: ['ده وقت غير واقعي لأغلب الناس، صعب تلتزم بيه.', 'That is unrealistic for most people and hard to sustain.'],
    suggest: ['الأريح تخلص في', 'More comfortably, finish in'],
    suggestWeeks: ['أسبوع بمعدل ساعة ونص في اليوم.', 'weeks at 1.5 hours a day.'],
    useSuggest: ['استخدم المدة الأريح', 'Use the comfortable duration'],
    toPlanner: ['حوّلها لجدول يوم بيوم في مخطط المذاكرة', 'Turn it into a day-by-day schedule in the study planner'],
    altTitle: ['نفس المدة بأيام مذاكرة مختلفة', 'Same duration, different study days'],
    dayWord: ['أيام', 'days']
  };

  var style = document.createElement('style');
  style.textContent =
    '.ngd-tool-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px}' +
    '.ngd-tool-form label{font-weight:700;color:#092342;display:block;margin-bottom:7px}' +
    '.ngd-tool-wide{grid-column:1/-1}' +
    '.ngd-rest{display:flex;flex-wrap:wrap;gap:8px}' +
    '.ngd-rest label{display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(9,35,66,.18);border-radius:999px;padding:8px 14px;cursor:pointer;font-weight:600;margin:0}' +
    '.ngd-rest input{width:auto;accent-color:#B48F4C}' +
    '.ngd-mode{display:flex;gap:8px;margin-bottom:8px}' +
    '.ngd-mode button{flex:1;padding:10px;border-radius:10px;border:1px solid rgba(9,35,66,.2);background:#fff;font:inherit;font-weight:700;color:#092342;cursor:pointer}' +
    '.ngd-mode button.on{background:#092342;color:#fff;border-color:#092342}' +
    '.ngd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:18px 0}' +
    '.ngd-stat{background:#F9F7F1;border:1px solid rgba(9,35,66,.1);border-radius:16px;padding:16px;text-align:center}' +
    '.ngd-stat b{display:block;font-size:26px;color:#092342}' +
    '.ngd-stat span{color:#4F5B66;font-size:14px}' +
    '.ngd-day{border:1px solid rgba(9,35,66,.12);border-radius:16px;padding:16px 18px;margin:10px 0;background:#fff}' +
    '.ngd-day h3{margin:0 0 10px;font-size:17px;color:#092342;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
    '.ngd-day h3 span{color:#86682F;font-size:14px}' +
    '.ngd-item{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px dashed rgba(9,35,66,.12)}' +
    '.ngd-item input{width:20px;height:20px;accent-color:#B48F4C;flex:0 0 auto}' +
    '.ngd-item label{flex:1;cursor:pointer;color:#092342}' +
    '.ngd-item.done label{text-decoration:line-through;color:#8a94a0}' +
    '.ngd-item .mins{color:#4F5B66;font-size:14px;white-space:nowrap}' +
    '.ngd-final{background:#FFF6DF;border-color:#E6D3A6}' +
    '.ngd-warn{padding:16px 18px;border:1px solid #E6B8A6;border-radius:16px;background:#FFF1E8;color:#6B3418;margin:16px 0}' +
    '.ngd-ok{padding:16px 18px;border:1px solid #B9D8BE;border-radius:16px;background:#EFF8F0;color:#24512C;margin:16px 0}' +
    '.ngd-progress{height:12px;background:#EDE8DA;border-radius:999px;overflow:hidden;margin:8px 0 16px}' +
    '.ngd-progress i{display:block;height:100%;background:#B48F4C;border-radius:999px;transition:width .3s}' +
    '.ngd-big{font-size:clamp(34px,6vw,52px);font-weight:800;color:#092342;line-height:1.2}' +
    '.ngd-alt{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:14px 0}' +
    '.ngd-alt div{background:#F9F7F1;border:1px solid rgba(9,35,66,.1);border-radius:14px;padding:12px;text-align:center;color:#4F5B66}' +
    '.ngd-alt b{display:block;color:#092342;font-size:20px}' +
    '@media print{header,footer,.hero,.ngd-no-print,#ngd-lang-toggle,.ngd-site-search-btn{display:none!important}.container{padding:0}.card{box-shadow:none;border:0}}';
  document.head.appendChild(style);

  function courseOptions(selected) {
    return COURSES.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === selected ? ' selected' : '') + '>' +
        esc(courseName(c)) + ' — ' + c.lessons.length + ' ' + t(UI.lessons) + ' · ' + fmtHours(totalMin(c)) + (lang() === 'en' ? 'h' : ' ساعة') + '</option>';
    }).join('');
  }
  function params() { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } }

  /* ---------------- Study planner ---------------- */
  function buildPlan(course, start, windowDays, hoursPerDay, restSet) {
    var items = course.lessons.map(function (l, i) {
      return { id: 'l' + i, title: l[0], min: l[1] + QUIZ_MIN, video: l[1], final: false };
    });
    items.push({ id: 'final', title: t(UI.finalExam), min: FINAL_MIN, video: 0, final: true });
    var capacity = Math.max(15, hoursPerDay * 60);
    /* study dates inside the chosen window */
    var windowDates = [];
    for (var i = 0; i < windowDays; i++) { var d = addDays(start, i); if (!restSet[d.getDay()]) windowDates.push(d); }
    /* greedy days needed at this capacity */
    function greedyGroups() {
      var groups = [], cur = [], load = 0;
      items.forEach(function (it) {
        if (cur.length && load + it.min > capacity) { groups.push(cur); cur = []; load = 0; }
        cur.push(it); load += it.min;
      });
      if (cur.length) groups.push(cur);
      return groups;
    }
    var needed = greedyGroups().length;
    var feasible = windowDates.length >= needed;
    var dates, groups;
    if (feasible) {
      dates = windowDates;
      /* balanced sequential partition into at most dates.length groups */
      var k = Math.min(dates.length, items.length);
      var target = totalMin(course) / k;
      groups = []; var cur = [], load = 0;
      items.forEach(function (it, idx) {
        var remainingItems = items.length - idx;
        var remainingGroups = k - groups.length;
        if (cur.length && load + it.min > target && remainingItems >= remainingGroups - 1 && groups.length < k - 1) {
          groups.push(cur); cur = []; load = 0;
        }
        cur.push(it); load += it.min;
      });
      if (cur.length) groups.push(cur);
      /* spread groups evenly over the window dates, last group on last date */
      var picked = groups.map(function (_, g) {
        if (groups.length === 1) return dates[dates.length - 1];
        return dates[Math.round(g * (dates.length - 1) / (groups.length - 1))];
      });
      /* ensure strictly increasing */
      for (var g = 1; g < picked.length; g++) {
        if (picked[g] <= picked[g - 1]) {
          var idx2 = dates.indexOf(picked[g - 1]) + 1;
          picked[g] = dates[Math.min(idx2, dates.length - 1)];
        }
      }
      dates = picked;
    } else {
      groups = greedyGroups();
      dates = []; var d2 = new Date(start);
      while (dates.length < groups.length) { if (!restSet[d2.getDay()]) dates.push(new Date(d2)); d2 = addDays(d2, 1); }
    }
    return { items: items, groups: groups, dates: dates, feasible: feasible, needed: needed, windowStudyDays: windowDates.length };
  }

  function initPlanner() {
    var q = params();
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('ngd-plan-inputs') || '{}'); } catch (e) {}
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var state = {
      course: q.get('course') || saved.course || 'programming',
      start: q.get('start') || saved.start || iso(today),
      mode: q.get('end') ? 'end' : (saved.mode || 'days'),
      days: +(q.get('days') || saved.days || 14),
      end: q.get('end') || saved.end || iso(addDays(today, 13)),
      hours: +(q.get('hours') || saved.hours || 1),
      rest: saved.rest || [5]
    };
    root.innerHTML =
      '<form class="ngd-tool-form" id="ngd-plan-form">' +
      '<div class="ngd-tool-wide"><label for="p-course">' + t(UI.course) + '</label><select id="p-course">' + courseOptions(state.course) + '</select></div>' +
      '<div><label for="p-start">' + t(UI.startDate) + '</label><input type="date" id="p-start" value="' + state.start + '"></div>' +
      '<div><label>' + t(UI.byDays) + ' / ' + t(UI.byEnd) + '</label><div class="ngd-mode">' +
        '<button type="button" data-mode="days" class="' + (state.mode === 'days' ? 'on' : '') + '">' + t(UI.byDays) + '</button>' +
        '<button type="button" data-mode="end" class="' + (state.mode === 'end' ? 'on' : '') + '">' + t(UI.byEnd) + '</button></div>' +
        '<input type="number" id="p-days" min="1" max="365" value="' + state.days + '" aria-label="' + t(UI.daysCount) + '"' + (state.mode === 'end' ? ' hidden' : '') + '>' +
        '<input type="date" id="p-end" value="' + state.end + '" aria-label="' + t(UI.endDate) + '"' + (state.mode === 'days' ? ' hidden' : '') + '></div>' +
      '<div><label for="p-hours">' + t(UI.hoursDay) + '</label><input type="number" id="p-hours" min="0.25" max="12" step="0.25" value="' + state.hours + '"></div>' +
      '<div class="ngd-tool-wide"><label>' + t(UI.restDays) + '</label><div class="ngd-rest">' +
        [6, 0, 1, 2, 3, 4, 5].map(function (d) {
          return '<label><input type="checkbox" class="p-rest" value="' + d + '"' + (state.rest.indexOf(d) >= 0 ? ' checked' : '') + '> ' + t(WEEKDAYS[d]) + '</label>';
        }).join('') + '</div></div>' +
      '<div class="ngd-tool-wide ngd-no-print"><button class="btn" type="submit">' + t(UI.makePlan) + '</button> ' +
      '<a class="btn btn-secondary" id="p-calc-link" href="learning-calculator.html">' + t(UI.toCalc) + '</a></div>' +
      '</form><div id="ngd-plan-out" aria-live="polite"></div>';

    var form = document.getElementById('ngd-plan-form');
    form.querySelectorAll('.ngd-mode button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.mode = b.getAttribute('data-mode');
        form.querySelectorAll('.ngd-mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.getElementById('p-days').hidden = state.mode === 'end';
        document.getElementById('p-end').hidden = state.mode === 'days';
      });
    });

    var applyingAccountPlan = false;
    var accountPlanReady = !window.NGDStudyPlanSync;
    function render() {
      var course = courseById(document.getElementById('p-course').value);
      var start = parseDate(document.getElementById('p-start').value) || today;
      var hours = Math.min(12, Math.max(0.25, +document.getElementById('p-hours').value || 1));
      var rest = Array.prototype.map.call(form.querySelectorAll('.p-rest:checked'), function (x) { return +x.value; });
      var restSet = {}; rest.forEach(function (d) { restSet[d] = true; });
      var windowDays;
      if (state.mode === 'end') {
        var end = parseDate(document.getElementById('p-end').value) || addDays(start, 13);
        windowDays = Math.max(1, Math.round((end - start) / 86400000) + 1);
      } else {
        windowDays = Math.min(365, Math.max(1, +document.getElementById('p-days').value || 14));
      }
      var planInputs = {
        course: course.id, start: iso(start), mode: state.mode,
        days: +document.getElementById('p-days').value || 14,
        end: document.getElementById('p-end').value, hours: hours, rest: rest
      };
      try { localStorage.setItem('ngd-plan-inputs', JSON.stringify(planInputs)); } catch (e) {}
      if (accountPlanReady && !applyingAccountPlan && window.NGDStudyPlanSync) {
        var savedChecks = {};
        try { savedChecks = JSON.parse(localStorage.getItem('ngd-plan-checks') || '{}'); } catch (e) {}
        window.NGDStudyPlanSync.save(planInputs, savedChecks);
      }
      document.getElementById('p-calc-link').href = 'learning-calculator.html?course=' + course.id;

      var plan = buildPlan(course, start, windowDays, hours, restSet);
      var total = totalMin(course);
      var key = course.id + '|' + iso(start) + '|' + windowDays + '|' + hours + '|' + rest.join(',');
      var checks = {};
      try { checks = JSON.parse(localStorage.getItem('ngd-plan-checks') || '{}'); } catch (e) {}
      var doneSet = {}; (checks[key] || []).forEach(function (id) { doneSet[id] = true; });
      /* ربط بالبوابة: الدروس المجتازة فعلًا في بوابة الطالب تتعلم تلقائيًا
         في الخطة (تقدم محفوظ على نفس الجهاز بمفتاح ngd-recorded-*) */
      try {
        var bestPassed = [];
        for (var li = 0; li < localStorage.length; li++) {
          var lk = localStorage.key(li);
          if (!lk || lk.indexOf('ngd-recorded-') !== 0 || lk.slice(-(course.id.length + 1)) !== '-' + course.id) continue;
          var st = JSON.parse(localStorage.getItem(lk) || '{}');
          /* الدروس تُفتح بالتتابع في البوابة، فالمجتاز هو أول دروس بنفس العدد */
          var passedCount = Object.values(st.lessons || {}).filter(function (l) { return l && l.quizPassed; }).length;
          if (passedCount > bestPassed.length) bestPassed = course.lessons.slice(0, passedCount).map(function (_, i) { return 'l' + i; });
          if (st.certificate) doneSet['final'] = true;
        }
        bestPassed.forEach(function (id) { doneSet[id] = true; });
      } catch (e) {}

      var html = '<h2 style="margin-top:28px">' + t(UI.yourPlan) + ' — ' + esc(courseName(course)) + '</h2>';
      html += '<div class="ngd-stats">' +
        '<div class="ngd-stat"><b>' + fmtDur(total) + '</b><span>' + t(UI.totalStudy) + '</span></div>' +
        '<div class="ngd-stat"><b>' + plan.groups.length + '</b><span>' + t(UI.studyDays) + '</span></div>' +
        '<div class="ngd-stat"><b>' + fmtDate(plan.dates[plan.dates.length - 1]) + '</b><span>' + t(UI.finishOn) + '</span></div></div>';
      html += '<p style="color:#4F5B66">' + t(UI.note) + '</p>';
      html += '<p class="ngd-plan-save-status" style="color:#4F5B66">' + t(window.NGDStudyPlanSync && window.NGDStudyPlanSync.isSignedIn() ? UI.savedAccount : UI.savedLocal) + '</p>';
      if (!plan.feasible) {
        var needHours = Math.ceil((total / Math.max(1, plan.windowStudyDays)) / 15) * 15 / 60;
        html += '<div class="ngd-warn"><strong>' + t(UI.warnTight) + '</strong> ' + t(UI.warnNeed) + ' ' +
          plan.needed + ' ' + t(UI.studyDays) + ' (' + hours + ' ' + t(UI.hoursPerDay) + ') ' + t(UI.warnOr) + ' ' +
          needHours + ' ' + t(UI.warnPerDay) + '</div>';
      } else {
        html += '<div class="ngd-ok">' + t(UI.fits) + '</div>';
      }
      html += '<div class="ngd-no-print"><strong>' + t(UI.progress) + ': <span id="ngd-prog-num">0%</span></strong>' +
        '<div class="ngd-progress"><i id="ngd-prog-bar" style="width:0%"></i></div></div>';

      plan.groups.forEach(function (group, gi) {
        var load = group.reduce(function (s, it) { return s + it.min; }, 0);
        var isFinal = group.some(function (it) { return it.final; });
        html += '<div class="ngd-day' + (isFinal ? ' ngd-final' : '') + '"><h3>' + fmtDate(plan.dates[gi]) +
          '<span>' + t(UI.perDay) + ' ' + fmtDur(load) + '</span></h3>';
        group.forEach(function (it) {
          var done = !!doneSet[it.id];
          html += '<div class="ngd-item' + (done ? ' done' : '') + '">' +
            '<input type="checkbox" id="chk-' + it.id + '" data-item="' + it.id + '"' + (done ? ' checked' : '') + '>' +
            '<label for="chk-' + it.id + '">' + esc(it.title) + (it.final ? '' : ' ' + t(UI.lessonQuiz)) + '</label>' +
            '<span class="mins">' + fmtDur(it.min) + '</span></div>';
        });
        html += '</div>';
      });
      html += '<p class="button-row ngd-no-print" style="margin-top:20px">' +
        '<button class="btn" type="button" id="ngd-print">' + t(UI.print) + '</button>' +
        '<button class="btn btn-secondary" type="button" id="ngd-ics">' + t(UI.download) + '</button>' +
        '<a class="btn btn-secondary" href="student.html?course=' + course.id + '">' + t(UI.startCourse) + '</a></p>';

      var out = document.getElementById('ngd-plan-out');
      out.innerHTML = html;

      function updateProgress() {
        var boxes = out.querySelectorAll('input[data-item]');
        var done = 0; boxes.forEach(function (b) { if (b.checked) done++; });
        var pct = boxes.length ? Math.round(done * 100 / boxes.length) : 0;
        document.getElementById('ngd-prog-num').textContent = pct + '%';
        document.getElementById('ngd-prog-bar').style.width = pct + '%';
      }
      out.querySelectorAll('input[data-item]').forEach(function (b) {
        b.addEventListener('change', function () {
          b.closest('.ngd-item').classList.toggle('done', b.checked);
          var ids = [];
          out.querySelectorAll('input[data-item]:checked').forEach(function (x) { ids.push(x.getAttribute('data-item')); });
          var allChecks = {};
          try {
            allChecks = JSON.parse(localStorage.getItem('ngd-plan-checks') || '{}');
            allChecks[key] = ids; localStorage.setItem('ngd-plan-checks', JSON.stringify(allChecks));
          } catch (e) {}
          if (accountPlanReady && window.NGDStudyPlanSync) window.NGDStudyPlanSync.save(planInputs, allChecks);
          updateProgress();
        });
      });
      updateProgress();
      document.getElementById('ngd-print').addEventListener('click', function () { window.print(); });
      document.getElementById('ngd-ics').addEventListener('click', function () {
        function icsDate(d) { return iso(d).replace(/-/g, ''); }
        function escIcs(s) { return String(s).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
        var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NGD Academy//Study Planner//AR'];
        plan.groups.forEach(function (group, gi) {
          var d = plan.dates[gi];
          lines.push('BEGIN:VEVENT',
            'UID:ngd-plan-' + course.id + '-' + icsDate(d) + '-' + gi + '@ngd-academy.github.io',
            'DTSTAMP:' + icsDate(new Date()) + 'T000000Z',
            'DTSTART;VALUE=DATE:' + icsDate(d),
            'DTEND;VALUE=DATE:' + icsDate(addDays(d, 1)),
            'SUMMARY:' + escIcs(courseName(course) + ' — ' + group.map(function (it) { return it.title; }).join(' + ')),
            'DESCRIPTION:' + escIcs('NGD Academy: https://ngd-academy.github.io/ngd-academy/student.html?course=' + course.id),
            'END:VEVENT');
        });
        lines.push('END:VCALENDAR');
        var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'ngd-study-plan-' + course.id + '.ics';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
    form.addEventListener('change', render);
    render();
    if (window.NGDStudyPlanSync) {
      window.NGDStudyPlanSync.init().then(function (record) {
        accountPlanReady = true;
        if (!record || !record.inputs) { render(); return; }
        var explicit = q.get('start') || q.get('days') || q.get('end') || q.get('hours');
        if (explicit) { render(); return; }
        applyingAccountPlan = true;
        state.mode = record.inputs.mode || 'days';
        document.getElementById('p-course').value = record.inputs.course;
        document.getElementById('p-start').value = record.inputs.start || iso(today);
        document.getElementById('p-days').value = record.inputs.days || 14;
        document.getElementById('p-end').value = record.inputs.end || iso(addDays(today, 13));
        document.getElementById('p-hours').value = record.inputs.hours || 1;
        form.querySelectorAll('.p-rest').forEach(function (box) {
          box.checked = (record.inputs.rest || [5]).indexOf(+box.value) >= 0;
        });
        form.querySelectorAll('.ngd-mode button').forEach(function (b) {
          b.classList.toggle('on', b.getAttribute('data-mode') === state.mode);
        });
        document.getElementById('p-days').hidden = state.mode === 'end';
        document.getElementById('p-end').hidden = state.mode === 'days';
        render();
        applyingAccountPlan = false;
      }).catch(function () { accountPlanReady = true; });
    }
  }

  /* ---------------- Learning-time calculator ---------------- */
  function initCalculator() {
    var q = params();
    var state = {
      course: q.get('course') || 'programming',
      weeks: +(q.get('weeks') || 4),
      days: +(q.get('days') || 5)
    };
    root.innerHTML =
      '<form class="ngd-tool-form" id="ngd-calc-form">' +
      '<div class="ngd-tool-wide"><label for="c-course">' + t(UI.course) + '</label><select id="c-course">' + courseOptions(state.course) + '</select></div>' +
      '<div><label for="c-weeks">' + t(UI.weeks) + '</label><input type="number" id="c-weeks" min="1" max="52" value="' + state.weeks + '"></div>' +
      '<div><label for="c-days">' + t(UI.daysWeek) + '</label><select id="c-days">' +
        [2, 3, 4, 5, 6, 7].map(function (d) { return '<option value="' + d + '"' + (d === state.days ? ' selected' : '') + '>' + d + ' ' + t(UI.dayWord) + '</option>'; }).join('') +
      '</select></div></form><div id="ngd-calc-out" aria-live="polite"></div>';

    function render() {
      var course = courseById(document.getElementById('c-course').value);
      var weeks = Math.min(52, Math.max(1, +document.getElementById('c-weeks').value || 4));
      var days = +document.getElementById('c-days').value || 5;
      var total = totalMin(course);
      var perDayMin = total / (weeks * days);
      var perDayH = perDayMin / 60;
      var verdict, cls;
      if (perDayH <= 1.5) { verdict = t(UI.comfortable); cls = 'ngd-ok'; }
      else if (perDayH <= 3) { verdict = t(UI.doable); cls = 'ngd-ok'; }
      else if (perDayH <= 5) { verdict = t(UI.heavy); cls = 'ngd-warn'; }
      else { verdict = t(UI.unrealistic); cls = 'ngd-warn'; }
      var suggestWeeks = Math.max(1, Math.ceil(total / 60 / 1.5 / days));
      var lessonsWeek = Math.round(course.lessons.length / weeks * 10) / 10;

      var html = '<div class="ngd-stats">' +
        '<div class="ngd-stat"><b>' + fmtDur(total) + '</b><span>' + t(UI.totalStudy) + '</span></div>' +
        '<div class="ngd-stat"><b>' + course.lessons.length + '</b><span>' + t(UI.lessons) + '</span></div>' +
        '<div class="ngd-stat"><b>' + lessonsWeek + '</b><span>' + t(UI.lessonsWeek) + '</span></div></div>';
      html += '<p style="color:#4F5B66">' + t(UI.note) + '</p>';
      html += '<p>' + t(UI.youNeed) + '</p><p class="ngd-big">' + (Math.round(perDayH * 10) / 10) + ' ' + t(UI.hoursPerDay) + '</p>';
      html += '<p>' + days + ' ' + t(UI.dayWord) + ' × ' + weeks + ' ' + (lang() === 'en' ? 'weeks' : 'أسبوع') +
        ' · ' + t(UI.perDay) + ' ' + fmtDur(perDayMin) + '</p>';
      html += '<div class="' + cls + '">' + verdict;
      if (perDayH > 1.5 && suggestWeeks !== weeks) {
        html += ' ' + t(UI.suggest) + ' <strong>' + suggestWeeks + ' ' + t(UI.suggestWeeks) + '</strong>' +
          ' <button class="btn btn-secondary" type="button" id="c-suggest" style="margin-inline-start:8px">' + t(UI.useSuggest) + '</button>';
      }
      html += '</div>';
      html += '<h3>' + t(UI.altTitle) + '</h3><div class="ngd-alt">' +
        [3, 5, 6].map(function (d) {
          return '<div><b>' + (Math.round(total / 60 / (weeks * d) * 10) / 10) + ' ' + t(UI.hoursPerDay) + '</b>' + d + ' ' + t(UI.dayWord) + '</div>';
        }).join('') + '</div>';
      var planHours = Math.max(0.5, Math.ceil(perDayH * 2) / 2);
      html += '<p class="button-row" style="margin-top:20px">' +
        '<a class="btn" href="study-planner.html?course=' + course.id + '&days=' + (weeks * 7) + '&hours=' + planHours + '">' + t(UI.toPlanner) + '</a>' +
        '<a class="btn btn-secondary" href="student.html?course=' + course.id + '">' + t(UI.startCourse) + '</a></p>';

      var out = document.getElementById('ngd-calc-out');
      out.innerHTML = html;
      var sug = document.getElementById('c-suggest');
      if (sug) sug.addEventListener('click', function () {
        document.getElementById('c-weeks').value = suggestWeeks; render();
      });
    }
    var form = document.getElementById('ngd-calc-form');
    form.addEventListener('change', render);
    form.addEventListener('input', render);
    render();
  }

  if (kind === 'planner') initPlanner();
  else if (kind === 'calculator') initCalculator();
})();
