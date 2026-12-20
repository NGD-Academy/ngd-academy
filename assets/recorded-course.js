(() => {
  const mount = document.getElementById('recorded-course-app');
  if (!mount || !window.NGDPortal?.client || !window.NGD_RECORDED_COURSES) return;
  const db = NGDPortal.client, esc = NGDPortal.esc;
  // كل كورس في config/recorded-courses.js يظهر في اللوحة ويُفتح مستقلًا.
  // مفتاح تقدم كل كورس: ngd-recorded-<userId>-<courseId> — وهو نفس مفتاح
  // كورس كتابة المحتوى الحالي، فلا يضيع تقدم أي طالب عند إضافة كورسات جديدة.
  const seenCourseIds = new Set();
  const courses = (NGD_RECORDED_COURSES.courses || []).filter(c => {
    if(!c || !c.id || seenCourseIds.has(c.id) || !Array.isArray(c.lessons) || !c.lessons.length || !c.exam) return false;
    seenCourseIds.add(c.id); return true;
  });
  let user, profileName = '', player, currentLesson = null, timer = null, profileComplete = false, view = 'dashboard', notice = '';
  let course = null, state = null;
  let dashFilter = 'all', dashSearch = '';
  const states = new Map();
  const requiredProfileFields = ['full_name','phone','country','governorate','city','education_level','current_status','interest_type'];
  const keyFor = c => `ngd-recorded-${user.id}-${c.id}`;
  function stateFor(c){
    if(!states.has(c.id)){
      let loaded = {};
      try { loaded = JSON.parse(localStorage.getItem(keyFor(c))) || {}; } catch { loaded = {}; }
      states.set(c.id, loaded);
    }
    return states.get(c.id);
  }
  const save = () => { if(course && state) localStorage.setItem(keyFor(course), JSON.stringify(state)); };
  const fmt = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  async function sha(text){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  // التصحيح الخادمي (بند 11): إن فُعّلت دوال قاعدة البيانات تُصحَّح الإجابات هناك
  // ولا يمكن تزوير النتيجة أو الرقم التسلسلي من المتصفح؛ وإن لم تُفعَّل بعد
  // نرجع للتصحيح المحلي التجريبي حتى لا يتعطل الطالب.
  async function serverGrade(fn, args){
    try{
      const {data,error}=await db.rpc(fn,args);
      if(error||!data) return null;
      return Array.isArray(data)?data[0]:data;
    }catch(_){ return null; }
  }
  const answersOf=(form,questions)=>{const fd=new FormData(form);const o={};questions.forEach(q=>{o[q.id]=Number(fd.get(q.id))});return o};
  function lessonState(id){state.lessons ||= {}; state.lessons[id] ||= {max:0,completed:false}; return state.lessons[id]}
  function watched(l){const s=lessonState(l.id);return Boolean(s.completed||s.watched)}
  function quizPassed(l){return Boolean(lessonState(l.id).quizPassed)}
  function allDone(){return course.lessons.every(l=>quizPassed(l))}
  function lessonUnlocked(i){return i===0||quizPassed(course.lessons[i-1])}
  function progressFor(c, st){
    const done=c.lessons.filter(l=>st.lessons?.[l.id]?.quizPassed).length;
    const total=c.lessons.length;
    return {done,total,percent:total?Math.round(done/total*100):0};
  }
  function courseProgress(){return progressFor(course,state)}
  function statusFor(c, st, p){
    if(st.certificate) return 'الشهادة جاهزة';
    if(p.total && p.done===p.total) return 'جاهز للامتحان النهائي';
    const started=p.done>0 || (st.attempts||0)>0 || Object.values(st.lessons||{}).some(l=>l&&(l.max||l.watched||l.completed||l.quizAttempts));
    return started?'قيد التقدم':'لم يبدأ بعد';
  }
  function totalDuration(c){return c.lessons.reduce((a,l)=>a+(l.durationSeconds||0),0)}
  function durationLabel(c){
    const minutes=Math.round(totalDuration(c)/60);
    if(minutes<60) return `حوالي ${minutes} دقيقة`;
    const h=Math.floor(minutes/60), m=minutes%60;
    return m?`حوالي ${h} ساعة و${m} دقيقة`:`حوالي ${h} ساعة`;
  }
  function openCourse(c){
    course=c; state=stateFor(c); view='course'; notice='';
    try{localStorage.setItem(`ngd-recorded-last-${user.id}`, c.id)}catch(_){}
    render(); mount.scrollIntoView({behavior:'smooth'});
  }
  function backToDashboard(){
    stopPlayer(); view='dashboard'; course=null; state=null; notice='';
    render(); mount.scrollIntoView({behavior:'smooth'});
  }
  function stopPlayer(){
    clearInterval(timer); timer=null; currentLesson=null;
    if(player?.destroy){try{player.destroy()}catch(_){}}
    player=null;
  }
  function render(){
    if(!profileComplete){stopPlayer(); mount.innerHTML=''; return;}
    if(view==='course' && course && state) renderCourse(); else renderDashboard();
  }
  function categoryFor(x){
    if(x.state.certificate) return 'done';
    return x.status==='لم يبدأ بعد' ? 'not-started' : 'progress';
  }
  function renderDashboard(){
    stopPlayer();
    const summaries=courses.map(c=>{
      const st=stateFor(c), p=progressFor(c,st);
      const x={course:c,state:st,progress:p,status:statusFor(c,st,p)};
      x.category=categoryFor(x); return x;
    });
    const totalLessons=summaries.reduce((a,x)=>a+x.progress.total,0);
    const totalDone=summaries.reduce((a,x)=>a+x.progress.done,0);
    const overallPercent=totalLessons?Math.round(totalDone/totalLessons*100):0;
    const certificates=summaries.filter(x=>x.state.certificate).length;
    const counts={all:summaries.length,
      progress:summaries.filter(x=>x.category==='progress').length,
      done:summaries.filter(x=>x.category==='done').length,
      'not-started':summaries.filter(x=>x.category==='not-started').length};
    let lastId=''; try{lastId=localStorage.getItem(`ngd-recorded-last-${user.id}`)||''}catch(_){}
    const inProgress=summaries.filter(x=>x.category==='progress');
    const continueWith=inProgress.find(x=>x.course.id===lastId)
      || inProgress.slice().sort((a,b)=>b.progress.percent-a.progress.percent)[0] || null;
    const displayName=profileName||user.user_metadata?.full_name||user.user_metadata?.name||'';
    const ringC=2*Math.PI*34;
    // Useful panels from real local progress only.
    const nearest=summaries.filter(x=>!x.state.certificate)
      .slice().sort((a,b)=>b.progress.percent-a.progress.percent
        || (a.progress.total-a.progress.done)-(b.progress.total-b.progress.done))[0] || null;
    const nearestRemaining=nearest?nearest.progress.total-nearest.progress.done:0;
    const ranked=summaries.filter(x=>x.progress.percent>0||x.state.certificate)
      .slice().sort((a,b)=>b.progress.percent-a.progress.percent);
    const quizScores=summaries.flatMap(x=>x.course.lessons
      .map(l=>x.state.lessons?.[l.id]?.quizScore)
      .filter(v=>typeof v==='number'));
    const quizAverage=quizScores.length
      ? Math.round(quizScores.reduce((a,v)=>a+v,0)/quizScores.length) : null;
    const filters=[['all','الكل'],['progress','قيد التقدم'],['done','مكتملة بشهادة'],['not-started','لم تبدأ بعد']];
    mount.innerHTML=`
      <section class="student-dashboard" aria-label="لوحة الطالب">
        <div class="dashboard-head">
          <div><span class="eyebrow">لوحة الطالب</span><h2>مساحتك التعليمية</h2>
          ${displayName||user.email?`<p class="dashboard-identity">${displayName?`<strong>${esc(displayName)}</strong>`:''}${user.email?`<span dir="ltr">${esc(user.email)}</span>`:''}</p>`:''}
          <p class="muted">اختر كورسًا من البطاقات التالية لفتح دروسه ومتابعة تقدمك، أو صفِّ الكورسات وابحث فيها من هنا.</p></div>
          <div class="dashboard-head-actions">
            ${continueWith?`<button class="btn" type="button" id="rc-continue">تابع من حيث وقفت: ${esc(continueWith.course.titleAr)}</button>`:''}
            <button class="btn secondary" type="button" id="rc-edit-profile">تعديل بياناتي</button>
          </div>
        </div>
        <div class="dashboard-overview">
          <div class="progress-ring" role="img" aria-label="تقدمك الإجمالي ${overallPercent}٪">
            <svg viewBox="0 0 84 84" aria-hidden="true"><circle class="ring-track" cx="42" cy="42" r="34"></circle><circle class="ring-fill" cx="42" cy="42" r="34" stroke-dasharray="${ringC.toFixed(1)}" stroke-dashoffset="${ringC.toFixed(1)}" data-ring-target="${(ringC*(1-overallPercent/100)).toFixed(1)}"></circle></svg>
            <strong>${overallPercent}٪</strong><small>تقدمك الإجمالي</small>
          </div>
          <div class="dashboard-stats">
            <button type="button" class="stat-card" data-stat-filter="all"><span>الكورسات المتاحة</span><strong>${courses.length}</strong><small>كورسات مسجلة داخل البوابة — اضغط لعرض الكل</small></button>
            <button type="button" class="stat-card" data-stat-filter="progress"><span>دروس مجتازة</span><strong dir="ltr">${totalDone} / ${totalLessons}</strong><small>من اختبارات الدروس — اضغط لعرض قيد التقدم</small></button>
            <button type="button" class="stat-card" data-stat-filter="done"><span>الشهادات</span><strong dir="ltr">${certificates} / ${courses.length}</strong><small>${certificates?'شهادات جاهزة — اضغط لعرض المكتملة':'تُفتح بعد اجتياز الامتحان النهائي لكل كورس'}</small></button>
            <button type="button" class="stat-card" data-stat-filter="not-started"><span>لم تبدأ بعد</span><strong>${counts['not-started']}</strong><small>كورسات بانتظار أول درس — اضغط لعرضها</small></button>
          </div>
        </div>
        <div class="dashboard-panels">
          <section class="dash-panel" aria-label="أقرب شهادة">
            <h3>أقرب شهادة</h3>
            ${nearest&&nearest.progress.percent>0?`
              <p class="dash-panel-main">${esc(nearest.course.titleAr)}</p>
              <p class="muted">${nearestRemaining===0
                ? 'أنجزت كل دروسه — باقي الامتحان النهائي فقط.'
                : `باقي لك ${nearestRemaining} ${nearestRemaining===1?'درس':'دروس'} ثم الامتحان النهائي.`} تقدمك فيه ${nearest.progress.percent}٪.</p>
              <button class="btn" type="button" data-open-course="${esc(nearest.course.id)}">${nearestRemaining===0?'افتح الامتحان النهائي':'أكمل هذا الكورس'}</button>`
            : certificates===courses.length&&courses.length
              ? '<p class="muted">أنجزت شهادات كل الكورسات المتاحة. أحسنت!</p>'
              : '<p class="muted">ابدأ أول درس في أي كورس، وسيظهر هنا أقرب كورس لشهادتك الأولى.</p>'}
          </section>
          <section class="dash-panel" aria-label="تقدمي في كل كورس">
            <h3>تقدمي في كل كورس</h3>
            ${ranked.length?`<div class="dash-ranked">${ranked.map(x=>`
              <button type="button" class="dash-ranked-row" data-open-course="${esc(x.course.id)}">
                <span class="dash-ranked-name">${esc(x.course.titleAr)}${x.state.certificate?' ✓':''}</span>
                <span class="rc-progress"><span style="width:${x.progress.percent}%"></span></span>
                <strong>${x.progress.percent}٪</strong>
              </button>`).join('')}</div>`
            : '<p class="muted">لم تبدأ أي كورس بعد؛ أشرطة تقدمك ستظهر هنا مرتبة من الأعلى.</p>'}
          </section>
          <section class="dash-panel" aria-label="اختبارات الدروس">
            <h3>اختبارات الدروس</h3>
            <div class="dash-quiz-stats">
              <div><strong>${totalDone}</strong><span>اختبار مجتاز</span></div>
              <div><strong>${totalLessons-totalDone}</strong><span>اختبار متبقٍ</span></div>
              <div><strong>${quizAverage==null?'—':quizAverage+'٪'}</strong><span>متوسط آخر نتائجك</span></div>
            </div>
            <p class="muted">${quizAverage==null
              ? 'اجتز أول اختبار درس وسيظهر متوسط نتائجك هنا.'
              : `متوسط آخر نتيجة في ${quizScores.length} ${quizScores.length===1?'اختبار':'اختبارات'} أجبت عنها.`}</p>
          </section>
        </div>
        <div class="dashboard-panels dashboard-panels-2">
          <section class="dash-panel" aria-label="شهاداتي">
            <h3>شهاداتي</h3>
            ${summaries.filter(x=>x.state.certificate).length?`<div class="dash-ranked">${summaries.filter(x=>x.state.certificate).map(x=>`
              <button type="button" class="dash-ranked-row" data-open-course="${esc(x.course.id)}">
                <span class="dash-ranked-name">🎓 ${esc(x.course.titleAr)}</span>
                <strong>${x.state.certificate.score}٪</strong>
              </button>`).join('')}</div>
              <p class="muted">اضغط أي شهادة لفتح كورسها وتنزيلها أو مشاركتها.</p>`
            : '<p class="muted">لا شهادات بعد؛ أكمل كورسًا واجتز امتحانه النهائي لتظهر شهادتك هنا.</p>'}
          </section>
          <section class="dash-panel" aria-label="لوحة الأوائل">
            <h3>لوحة الأوائل</h3>
            <p class="muted">أوائل كل كورس بنتيجة الامتحان النهائي. تظهر الأسماء الأولى فقط.</p>
            <label class="leaderboard-picker"><span class="sr-only">اختر الكورس</span>
              <select id="rc-leaderboard-course">${courses.map(c=>`<option value="${esc(c.id)}">${esc(c.titleAr)}</option>`).join('')}</select>
            </label>
            <div id="rc-leaderboard"><p class="muted">جارٍ تحميل لوحة الأوائل…</p></div>
          </section>
        </div>
        <div class="section-title dashboard-title"><h2>الكورسات المتاحة لي</h2><span class="pill">نسخة تجريبية</span></div>
        <div class="dashboard-tools">
          <div class="dashboard-filters" role="group" aria-label="تصفية الكورسات حسب الحالة">
            ${filters.map(([key,label])=>`<button type="button" class="filter-chip${dashFilter===key?' active':''}" data-dash-filter="${key}" aria-pressed="${dashFilter===key}">${label} <span class="filter-count">${counts[key]}</span></button>`).join('')}
          </div>
          <label class="dashboard-search"><span class="sr-only">ابحث باسم الكورس</span><input type="search" id="rc-course-search" placeholder="ابحث باسم الكورس…" value="${esc(dashSearch)}" autocomplete="off"></label>
        </div>
        ${summaries.length?`<div class="course-cards">${summaries.map(({course:c,state:st,progress:p,status,category})=>`
          <article class="course-card" data-category="${category}" data-search="${esc((c.titleAr+' '+c.title).toLowerCase())}">
            <div class="course-card-top"><span class="course-badge">${esc(c.title)}</span><span class="pill">${esc(status)}</span></div>
            <h3>${esc(c.titleAr)}</h3>
            <p class="muted">${esc(c.description)}</p>
            <div class="course-meta"><span>${p.total} دروس</span><span>${durationLabel(c)}</span><span>امتحان وشهادة</span></div>
            <div class="rc-progress" role="progressbar" aria-valuenow="${p.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم كورس ${esc(c.titleAr)} ${p.percent}٪"><div style="width:${p.percent}%"></div></div>
            <div class="course-card-foot"><strong>${p.done} من ${p.total} دروس مجتازة باختباراتها · ${p.percent}٪</strong>
            <button class="btn" type="button" data-open-course="${esc(c.id)}">${st.certificate?'فتح الكورس والشهادة':p.done||status==='قيد التقدم'?'متابعة الكورس':'فتح الكورس'}</button></div>
          </article>`).join('')}</div>
          <p class="status hidden" id="rc-no-results">لا توجد كورسات مطابقة للفلتر أو البحث الحالي.</p>`
        :'<p class="status">لا توجد كورسات مسجلة متاحة حاليًا.</p>'}
      </section>`;
    const applyDashFilter=()=>{
      let visible=0;
      mount.querySelectorAll('.course-card').forEach(card=>{
        const show=(dashFilter==='all'||card.dataset.category===dashFilter)
          && (!dashSearch || card.dataset.search.includes(dashSearch.trim().toLowerCase()));
        card.classList.toggle('hidden',!show); if(show)visible++;
      });
      const empty=document.getElementById('rc-no-results');
      if(empty)empty.classList.toggle('hidden',visible>0);
      mount.querySelectorAll('[data-dash-filter]').forEach(b=>{
        const active=b.dataset.dashFilter===dashFilter;
        b.classList.toggle('active',active); b.setAttribute('aria-pressed',String(active));
      });
    };
    mount.querySelectorAll('[data-open-course]').forEach(b=>b.onclick=()=>{
      const c=courses.find(x=>x.id===b.dataset.openCourse);
      if(c) openCourse(c);
    });
    mount.querySelectorAll('[data-dash-filter]').forEach(b=>b.onclick=()=>{dashFilter=b.dataset.dashFilter;applyDashFilter()});
    mount.querySelectorAll('[data-stat-filter]').forEach(b=>b.onclick=()=>{
      dashFilter=b.dataset.statFilter; applyDashFilter();
      mount.querySelector('.dashboard-tools')?.scrollIntoView({behavior:'smooth',block:'center'});
    });
    const search=document.getElementById('rc-course-search');
    if(search)search.oninput=()=>{dashSearch=search.value;applyDashFilter()};
    const cont=document.getElementById('rc-continue');
    if(cont&&continueWith)cont.onclick=()=>openCourse(continueWith.course);
    document.getElementById('rc-edit-profile').onclick=()=>window.NGD_TOGGLE_PROFILE_EDIT?.();
    applyDashFilter();
    loadLeaderboard();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const ring=mount.querySelector('.ring-fill');
      if(ring)ring.style.strokeDashoffset=ring.dataset.ringTarget;
    }));
  }
  async function loadLeaderboard(){
    const box=document.getElementById('rc-leaderboard');
    const sel=document.getElementById('rc-leaderboard-course');
    if(!box||!sel)return;
    const show=async()=>{
      box.innerHTML='<p class="muted">جارٍ تحميل لوحة الأوائل…</p>';
      try{
        const {data,error}=await db.from('ngd_leaderboard')
          .select('display_name,score').eq('course_id',sel.value)
          .order('score',{ascending:false}).limit(5);
        if(error)throw error;
        box.innerHTML=data&&data.length
          ? `<ol class="leaderboard-list">${data.map((r,i)=>`<li><span>${i+1}. ${esc(r.display_name||'طالب')}</span><strong>${r.score}٪</strong></li>`).join('')}</ol>`
          : '<p class="muted">لا نتائج مسجلة في هذا الكورس بعد.</p>';
      }catch(_){
        box.innerHTML='<p class="muted">ستظهر لوحة الأوائل بعد تفعيل حفظ النتائج في قاعدة البيانات وإصدار أول الشهادات.</p>';
      }
    };
    sel.onchange=show; show();
  }
  function renderCourse(){
    const p=courseProgress();
    mount.innerHTML=`
      <section class="course-page" aria-label="${esc(course.titleAr)}">
        <button class="btn secondary back-btn" type="button" id="rc-back">→ الرجوع إلى كورساتي</button>
        <div class="section-title course-head"><h2>${esc(course.titleAr)}<span class="course-en" dir="ltr">${esc(course.title)}</span></h2><span class="pill">نسخة تجريبية</span></div>
        ${notice?`<p class="status success rc-notice" role="status">${esc(notice)}</p>`:''}
        <section class="card recorded-course">
          <p>${esc(course.description)}</p>
          <div class="rc-progress" role="progressbar" aria-valuenow="${p.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="نسبة إكمال الكورس"><div style="width:${p.percent}%"></div></div>
          <p class="rc-progress-label">أنجزت ${p.done} من ${p.total} دروس باختباراتها · ${p.percent}٪</p>
          <p class="muted small">خطوات كل درس: شاهد 90٪ على الأقل من المحاضرة، ثم اجتز اختباره القصير (5 أسئلة، والنجاح من 60٪، والإعادة متاحة) ليُفتح الدرس التالي. تقدمك محفوظ على هذا الجهاز في النسخة التجريبية.</p>
          <div class="rc-lessons">${course.lessons.map((l,i)=>{const s=lessonState(l.id);const watchedPct=Math.min(100,Math.round((s.max||0)/l.durationSeconds*100));const unlocked=lessonUnlocked(i);const status=quizPassed(l)?'اجتزت اختبار الدرس':watched(l)?'شاهدت الدرس — اختبار الدرس مفتوح':watchedPct?'قيد المشاهدة':unlocked?'لم يبدأ':'مقفل حتى اجتياز الدرس السابق';return `<div class="rc-lesson ${quizPassed(l)?'done':''} ${unlocked?'':'locked'}"><div class="rc-lesson-main"><strong>الدرس ${i+1}: ${esc(l.title)}</strong><div class="rc-lesson-meta">المدة ${fmt(l.durationSeconds)} · شاهدت ${watchedPct}٪${s.quizScore!=null?` · آخر نتيجة في اختبار الدرس: ${s.quizScore}٪`:''}</div><span class="rc-lesson-status">${status}</span></div><div class="lesson-actions">${unlocked?`<button class="btn ${watched(l)?'secondary':''}" data-lesson="${l.id}">${watched(l)?'إعادة المشاهدة':watchedPct?'متابعة الدرس':'تشغيل الدرس'}</button>`:`<button class="btn secondary" disabled aria-disabled="true">مقفل</button>`}${watched(l)&&!quizPassed(l)?`<button class="btn" data-quiz="${l.id}">بدء اختبار الدرس</button>`:''}${quizPassed(l)?`<button class="btn secondary" data-quiz="${l.id}">إعادة اختبار الدرس</button>`:''}</div></div>`}).join('')}</div>
          <div id="rc-quiz-area"></div>
          <div id="rc-player-wrap"></div>
          <section class="exam-section" aria-label="الامتحان النهائي">
            <h3>${esc(course.exam.title)}</h3>
            <p class="muted rc-exam-intro">${esc(course.exam.notice)}</p>
            <div class="rc-exam-meta"><span>${course.exam.questions.length} سؤالًا</span><span>النجاح من ${course.passPercent}٪</span><span>عدد المحاولات: ${course.maxAttempts}</span></div>
            <div id="rc-exam-area">${examArea()}</div>
          </section>
          ${state.certificate?certificateHtml():''}
        </section>
      </section>`;
    document.getElementById('rc-back').onclick=backToDashboard;
    mount.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>play(course.lessons.find(l=>l.id===b.dataset.lesson)));
    mount.querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>renderLessonQuiz(course.lessons.find(l=>l.id===b.dataset.quiz)));
    const start=document.getElementById('rc-start-exam'); if(start) start.onclick=renderExam;
    if(state.certificate) initCertificate();
  }
  function examArea(){
    if(state.certificate) return `<p class="status success">لقد اجتزت الامتحان النهائي بنتيجة ${state.certificate.score}٪. شهادتك جاهزة في القسم التالي.</p>`;
    if(!allDone()) return `<button class="btn" disabled aria-disabled="true">الامتحان مقفل حتى اجتياز اختبارات جميع الدروس</button>`;
    const left=course.maxAttempts-(state.attempts||0);
    if(left<=0) return `<p class="status error">انتهت محاولات الامتحان في نسخة التجربة. تواصل مع إدارة الأكاديمية.</p>`;
    return `<button class="btn" id="rc-start-exam">بدء الامتحان النهائي</button> <span class="muted small">المحاولات المتبقية: ${left}</span>${state.lastScore!=null?`<p class="muted">آخر نتيجة حصلت عليها: ${state.lastScore}٪</p>`:''}`;
  }
  function play(lesson){
    currentLesson=lesson;
    const wrap=document.getElementById('rc-player-wrap');
    wrap.className='rc-player-wrap'; wrap.innerHTML=`<h3>${esc(lesson.title)}</h3><div id="rc-player" class="rc-player"></div><p class="muted small rc-watch-status" id="rc-watch-status">جارٍ تجهيز مشغل الفيديو…</p>`;
    const create=()=>{player=new YT.Player('rc-player',{videoId:lesson.youtubeId,playerVars:{rel:0,modestbranding:1,start:Math.floor(lessonState(lesson.id).max||0)},events:{onReady:()=>{document.getElementById('rc-watch-status').textContent='شغّل الفيديو؛ سيُحفظ تقدمك تلقائيًا.';clearInterval(timer);timer=setInterval(track,3000)},onStateChange:e=>{if(e.data===YT.PlayerState.ENDED)track(true)}}})};
    if(window.YT?.Player) create(); else {const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s);window.onYouTubeIframeAPIReady=create}
    wrap.scrollIntoView({behavior:'smooth'});
  }
  function track(ended=false){
    if(!player?.getCurrentTime||!currentLesson)return;
    const pos=ended?currentLesson.durationSeconds:player.getCurrentTime();
    const s=lessonState(currentLesson.id); s.max=Math.max(s.max||0,pos);
    const wasWatched=Boolean(s.completed||s.watched); if(s.max/currentLesson.durationSeconds>=.9){s.completed=true;s.watched=true}
    save();
    const el=document.getElementById('rc-watch-status');
    if(el)el.textContent=(s.completed||s.watched)?'اكتملت مشاهدة الدرس، وأصبح اختباره متاحًا في قائمة الدروس.':`شاهدت ${Math.round(s.max/currentLesson.durationSeconds*100)}٪ من الدرس — يُفتح الاختبار عند مشاهدة 90٪.`;
    if(!wasWatched && s.watched && view==='course') render();
  }
  function renderLessonQuiz(lesson){
    const quiz=lesson.quiz; if(!quiz)return;
    const area=document.getElementById('rc-quiz-area');
    area.innerHTML=`<section class="lesson-quiz"><h3>اختبار ${esc(lesson.title)}</h3><p class="muted">خمسة أسئلة من محتوى الدرس، والنجاح من ${quiz.passPercent}٪ (3 إجابات صحيحة من 5). يمكنك إعادة المحاولة دون حد أقصى.</p><form id="rc-lesson-quiz-form">${quiz.questions.map((q,i)=>questionHtml(q,i)).join('')}<button class="btn rc-exam-submit">تسليم اختبار الدرس</button></form><div id="rc-lesson-quiz-result"></div></section>`;
    area.scrollIntoView({behavior:'smooth'});
    document.getElementById('rc-lesson-quiz-form').onsubmit=async e=>{
      e.preventDefault();
      const server=await serverGrade('grade_lesson_quiz',{p_course_id:course.id,p_lesson_id:lesson.id,p_answers:answersOf(e.target,quiz.questions)});
      let correct, score;
      if(server&&typeof server.score==='number'){ score=server.score; correct=Math.round(score/100*quiz.questions.length); }
      else{
        const fd=new FormData(e.target); correct=0;
        for(const q of quiz.questions){const h=await sha(`${NGD_RECORDED_COURSES.examSalt}:${q.id}:${fd.get(q.id)}`); if(h===q.answerHash)correct++}
        score=Math.round(correct/quiz.questions.length*100);
      }
      const s=lessonState(lesson.id); s.quizAttempts=(s.quizAttempts||0)+1; s.quizScore=score;
      if(score>=quiz.passPercent)s.quizPassed=true;
      save();
      if(s.quizPassed){notice=`أحسنت، اجتزت اختبار «${lesson.title}» بنتيجة ${score}٪.`;render();}
      else document.getElementById('rc-lesson-quiz-result').innerHTML=`<p class="status error">نتيجتك ${score}٪ (${correct} من 5)، وهي أقل من حد النجاح. راجع الدرس ثم حاول مرة أخرى — الإعادة متاحة.</p>`;
    };
  }
  function shuffled(a){return a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
  function renderExam(){
    const qs=shuffled(course.exam.questions);
    document.getElementById('rc-exam-area').innerHTML=`<p class="muted">أجب عن جميع الأسئلة ثم اضغط «تسليم الامتحان». ترتيب الأسئلة عشوائي في كل محاولة.</p><form id="rc-exam-form">${qs.map((q,i)=>questionHtml(q,i)).join('')}<button class="btn rc-exam-submit">تسليم الامتحان</button></form>`;
    document.getElementById('rc-exam-form').onsubmit=async e=>{
      e.preventDefault();
      const server=await serverGrade('grade_final_exam',{p_course_id:course.id,p_answers:{...answersOf(e.target,course.exam.questions),_course_title:course.title}});
      let score;
      if(server&&typeof server.score==='number'){ score=server.score; }
      else{
        const fd=new FormData(e.target); let correct=0;
        for(const q of course.exam.questions){const h=await sha(`${NGD_RECORDED_COURSES.examSalt}:${q.id}:${fd.get(q.id)}`); if(h===q.answerHash)correct++}
        score=Math.round(correct/course.exam.questions.length*100);
      }
      state.attempts=(state.attempts||0)+1; state.lastScore=score;
      const newlyEarned=score>=course.passPercent&&!state.certificate;
      if(score>=course.passPercent){
        const date=(server&&server.issued_at)?String(server.issued_at).slice(0,10):new Date().toISOString().slice(0,10);
        const serial=(server&&server.serial)||('NGD-'+(await sha(`${user.id}:${course.id}:${date}:${score}`)).slice(0,10).toUpperCase());
        state.certificate={name:profileName||user.email,course:course.title,date,score,serial};
      }
      notice=state.certificate?`مبارك، اجتزت الامتحان النهائي بنتيجة ${score}٪. شهادتك جاهزة للتنزيل بالأسفل.`:`نتيجتك في هذه المحاولة ${score}٪، وهي أقل من حد النجاح ${course.passPercent}٪. راجع الدروس ثم حاول مرة أخرى.`;
      save(); render();
      if(newlyEarned) celebrateCertificate();
    };
  }
  function questionHtml(q,i){
    return `<fieldset class="rc-exam-q"><legend>السؤال ${i+1}: ${esc(q.text)}</legend>${q.options.map((o,j)=>`<label class="rc-option"><input type="radio" name="${q.id}" value="${j}" required><span>${esc(o)}</span></label>`).join('')}</fieldset>`;
  }
  function verifyUrl(c){const u=new URL('certificate-verify.html',location.href);Object.entries(c).forEach(([k,v])=>u.searchParams.set(k,v));return u.href}
  function celebrateCertificate(){
    const c=state.certificate; if(!c)return;
    document.getElementById('rc-celebrate')?.remove();
    const wrap=document.createElement('div');
    wrap.id='rc-celebrate'; wrap.className='rc-celebrate'; wrap.setAttribute('role','dialog'); wrap.setAttribute('aria-modal','true');
    wrap.innerHTML=`<div class="rc-celebrate-card">
      <div class="rc-celebrate-icon" aria-hidden="true">🎓</div>
      <h3>مبارك! أكملت الكورس وحصلت على الشهادة 🎉</h3>
      <p>${esc(course.titleAr)} — نتيجتك ${c.score}٪</p>
      <div class="rc-celebrate-actions">
        <button class="btn" type="button" id="rc-celebrate-view">عرض الشهادة وتنزيلها</button>
        <a class="btn secondary" target="_blank" rel="noopener noreferrer" href="${linkedinShareUrl(c)}">مشاركة الشهادة على LinkedIn</a>
        <button class="btn secondary" type="button" id="rc-celebrate-close">إغلاق</button>
      </div></div>`;
    document.body.appendChild(wrap);
    const close=()=>wrap.remove();
    wrap.querySelector('#rc-celebrate-close').onclick=close;
    wrap.addEventListener('click',e=>{if(e.target===wrap)close()});
    wrap.querySelector('#rc-celebrate-view').onclick=()=>{
      close();
      document.querySelector('.certificate-section')?.scrollIntoView({behavior:'smooth'});
    };
  }
  function linkedinShareUrl(c){
    const text=`أكملت كورس ${course?course.titleAr:c.course} في NGD Academy وحصلت على شهادة الإتمام بنتيجة ${c.score}٪ 🎓`;
    return 'https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(verifyUrl(c))
      +'&title='+encodeURIComponent('شهادة إتمام — NGD Academy')
      +'&summary='+encodeURIComponent(text);
  }
  function certificateHtml(){
    const c=state.certificate;
    return `<section class="certificate-section" aria-label="شهادة إتمام الكورس">
      <h3>شهادة إتمام الكورس</h3>
      <p class="muted certificate-note">شهادتك جاهزة باسم «${esc(c.name)}» عن كورس ${esc(course.titleAr)}، بنتيجة ${c.score}٪ ورقم تسلسلي <span dir="ltr">${esc(c.serial)}</span>. نزّلها ملف PDF جاهزًا للطباعة أو صورة PNG، دون هوامش متصفح.</p>
      <div class="certificate-wrap"><p class="certificate-loading" id="rc-cert-loading">جارٍ تجهيز معاينة الشهادة…</p><img class="certificate-preview hidden" id="rc-cert-preview" alt="معاينة شهادة إتمام كورس ${esc(course.titleAr)}"></div>
      <div class="certificate-actions">
        <button class="btn" type="button" id="rc-download-pdf">تنزيل الشهادة PDF</button>
        <button class="btn secondary" type="button" id="rc-download-png">تنزيل الشهادة صورة PNG</button>
        <a class="btn secondary" target="_blank" rel="noopener noreferrer" href="${linkedinShareUrl(c)}">مشاركة الشهادة على LinkedIn</a>
        <button class="btn secondary" type="button" id="rc-copy-verify">نسخ رابط التحقق</button>
        <span class="muted small" id="rc-cert-status" role="status"></span>
      </div>
      <p class="muted small certificate-note">هذه شهادة إتمام من NGD Academy، ولا تعني اعتمادًا رسميًا من جهة خارجية. رمز QR في الشهادة يفتح صفحة التحقق التجريبية.</p>
    </section>`;
  }
  async function initCertificate(){
    const status=document.getElementById('rc-cert-status');
    const setBusy=(busy,msg)=>{['rc-download-pdf','rc-download-png'].forEach(id=>{const b=document.getElementById(id);if(b)b.disabled=busy});if(status)status.textContent=msg||''};
    const download=async kind=>{
      if(!window.NGD_CERTIFICATE){setBusy(false,'تعذر تحميل مولّد الشهادة. حدّث الصفحة وحاول مرة أخرى.');return}
      setBusy(true,'جارٍ تجهيز ملف الشهادة…');
      try{
        if(kind==='pdf') await NGD_CERTIFICATE.downloadPdf(state.certificate,verifyUrl(state.certificate));
        else await NGD_CERTIFICATE.downloadPng(state.certificate,verifyUrl(state.certificate));
        setBusy(false,'تم تنزيل الشهادة بنجاح.');
      }catch(_){setBusy(false,'حدث خطأ أثناء تجهيز الشهادة. حاول مرة أخرى.')}
    };
    const pdfBtn=document.getElementById('rc-download-pdf');
    const pngBtn=document.getElementById('rc-download-png');
    const copyBtn=document.getElementById('rc-copy-verify');
    if(copyBtn)copyBtn.onclick=async()=>{
      try{await navigator.clipboard.writeText(verifyUrl(state.certificate));copyBtn.textContent='تم نسخ رابط التحقق ✓';}
      catch(_){copyBtn.textContent=verifyUrl(state.certificate);}
    };
    if(pdfBtn)pdfBtn.onclick=()=>download('pdf');
    if(pngBtn)pngBtn.onclick=()=>download('png');
    try{
      const canvas=await NGD_CERTIFICATE.render(state.certificate,verifyUrl(state.certificate));
      const img=document.getElementById('rc-cert-preview');
      const loading=document.getElementById('rc-cert-loading');
      if(img){img.src=canvas.toDataURL('image/jpeg',0.9);img.classList.remove('hidden')}
      if(loading)loading.remove();
    }catch(_){
      const loading=document.getElementById('rc-cert-loading');
      if(loading)loading.textContent='تعذرت معاينة الشهادة هنا، لكن يمكنك تنزيلها من الأزرار التالية.';
    }
  }
  document.addEventListener('ngd:profile-status', e=>{
    profileComplete=Boolean(e.detail?.complete);
    profileName=e.detail?.profile?.full_name||profileName;
    if(user) render();
  });
  (async()=>{
    const {data}=await db.auth.getSession(); user=data?.session?.user; if(!user)return;
    const {data:profile}=await db.from('profiles').select(requiredProfileFields.join(',')).eq('id',user.id).maybeSingle();
    profileName=profile?.full_name||user.user_metadata?.full_name||user.user_metadata?.name||'';
    profileComplete=typeof window.NGD_PROFILE_COMPLETE==='boolean'
      ? window.NGD_PROFILE_COMPLETE
      : requiredProfileFields.every(f=>String(profile?.[f]||'').trim());
    render();
    // رابط مباشر من بحث الرئيسية: student.html?course=<id>&lesson=<id>
    try{
      const params=new URLSearchParams(location.search);
      const wanted=courses.find(c=>c.id===params.get('course'));
      if(wanted&&profileComplete){
        openCourse(wanted);
        const lessonId=params.get('lesson');
        if(lessonId){
          const idx=wanted.lessons.findIndex(l=>l.id===lessonId);
          const rows=mount.querySelectorAll('.rc-lesson');
          if(idx>=0&&rows[idx]){rows[idx].classList.add('rc-lesson-highlight');rows[idx].scrollIntoView({behavior:'smooth',block:'center'});}
        }
      }
    }catch(_){}
  })();
})();
