(() => {
  const mount = document.getElementById('recorded-course-app');
  if (!mount || !window.NGDPortal?.client || !window.NGD_RECORDED_COURSES) return;
  const db = NGDPortal.client, esc = NGDPortal.esc;
  const course = NGD_RECORDED_COURSES.courses[0];
  let user, profileName = '', player, currentLesson = null, timer = null, state, profileComplete = false, view = 'dashboard';
  const requiredProfileFields = ['full_name','phone','country','governorate','city','education_level','current_status','interest_type'];
  const key = () => `ngd-recorded-${user.id}-${course.id}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(key())) || {}; } catch { return {}; } };
  const save = () => localStorage.setItem(key(), JSON.stringify(state));
  const fmt = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  async function sha(text){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  function lessonState(id){state.lessons ||= {}; state.lessons[id] ||= {max:0,completed:false}; return state.lessons[id]}
  function watched(l){const s=lessonState(l.id);return Boolean(s.completed||s.watched)}
  function quizPassed(l){return Boolean(lessonState(l.id).quizPassed)}
  function allDone(){return course.lessons.every(l=>quizPassed(l))}
  function lessonUnlocked(i){return i===0||quizPassed(course.lessons[i-1])}
  function courseProgress(){
    const done=course.lessons.filter(l=>quizPassed(l)).length;
    return {done,total:course.lessons.length,percent:Math.round(done/course.lessons.length*100)};
  }
  function stopPlayer(){
    clearInterval(timer); timer=null; currentLesson=null;
    if(player?.destroy){try{player.destroy()}catch(_){}}
    player=null;
  }
  function render(){
    if(!profileComplete){stopPlayer(); mount.innerHTML=''; return;}
    if(view==='course') renderCourse(); else renderDashboard();
  }
  function renderDashboard(){
    stopPlayer();
    const p=courseProgress();
    const totalMinutes=Math.round(course.lessons.reduce((a,l)=>a+l.durationSeconds,0)/60);
    const status=state.certificate?'الشهادة جاهزة':p.done===p.total?'جاهز للامتحان النهائي':p.done?'قيد التقدم':'لم يبدأ بعد';
    mount.innerHTML=`
      <section class="student-dashboard" aria-label="لوحة الطالب">
        <div class="dashboard-head">
          <div><span class="eyebrow">لوحة الطالب</span><h2>أهلًا${profileName?`، ${esc(profileName.split(' ')[0])}`:''}</h2>
          <p class="muted">دي مساحتك المنظمة في الأكاديمية. اختار كورسًا من الكروت بالأسفل لفتح دروسه.</p></div>
          <button class="btn secondary" type="button" id="rc-edit-profile">تعديل بياناتي</button>
        </div>
        <div class="dashboard-stats">
          <article class="stat-card"><span>الكورسات المتاحة</span><strong>1</strong><small>كورس مسجل داخل البوابة</small></article>
          <article class="stat-card"><span>دروس مجتازة</span><strong>${p.done} / ${p.total}</strong><small>في كورس كتابة المحتوى</small></article>
          <article class="stat-card"><span>تقدمك الحالي</span><strong>${p.percent}%</strong><small>${esc(status)}</small></article>
          <article class="stat-card"><span>الشهادة</span><strong>${state.certificate?'جاهزة':'بعد الامتحان'}</strong><small>${state.certificate?`نتيجتك ${state.certificate.score}%`:'النجاح من '+course.passPercent+'%'}</small></article>
        </div>
        <div class="section-title dashboard-title"><h2>كورساتي المتاحة</h2><span class="pill">نسخة تجربة</span></div>
        <div class="course-cards">
          <article class="course-card">
            <div class="course-card-top"><span class="course-badge">Content Writing</span><span class="pill">${esc(status)}</span></div>
            <h3>${esc(course.titleAr)}</h3>
            <p class="muted">${esc(course.description)}</p>
            <div class="course-meta"><span>${p.total} دروس</span><span>حوالي ${totalMinutes} دقيقة</span><span>امتحان وشهادة</span></div>
            <div class="rc-progress" aria-label="تقدم الكورس ${p.percent}%"><div style="width:${p.percent}%"></div></div>
            <div class="course-card-foot"><strong>${p.done} من ${p.total} دروس مجتازة باختباراتها</strong>
            <button class="btn" type="button" id="rc-open-course">${p.done?'أكمل الكورس':'افتح الكورس'}</button></div>
          </article>
        </div>
      </section>`;
    document.getElementById('rc-open-course').onclick=()=>{view='course';render();mount.scrollIntoView({behavior:'smooth'})};
    document.getElementById('rc-edit-profile').onclick=()=>window.NGD_TOGGLE_PROFILE_EDIT?.();
  }
  function renderCourse(){
    const p=courseProgress();
    mount.innerHTML=`
      <section class="course-page" aria-label="${esc(course.titleAr)}">
        <button class="btn secondary back-btn" type="button" id="rc-back">← الرجوع إلى كورساتي</button>
        <div class="section-title"><h2>${esc(course.titleAr)} <span class="muted small">${esc(course.title)}</span></h2><span class="pill">نسخة تجربة</span></div>
        <section class="card recorded-course">
          <p>${esc(course.description)}</p>
          <p class="muted small">تقدمك محفوظ على هذا الجهاز في نسخة التجربة. اكتمال الدرس عند مشاهدة 90% على الأقل.</p>
          <div class="rc-progress"><div style="width:${p.percent}%"></div></div>
          <p><strong>${p.done} من ${p.total} دروس مجتازة · ${p.percent}%</strong></p><p class="muted small">كل درس: شاهد 90% على الأقل، ثم اجتز اختباره القصير (5 أسئلة، النجاح من 60%، والإعادة متاحة) لفتح الدرس التالي.</p>
          <div class="rc-lessons">${course.lessons.map((l,i)=>{const s=lessonState(l.id);const watchedPct=Math.min(100,Math.round((s.max||0)/l.durationSeconds*100));const unlocked=lessonUnlocked(i);const status=quizPassed(l)?'اجتزت اختبار الدرس':watched(l)?'شاهدت الدرس — اختبار الدرس مفتوح':watchedPct?'قيد المشاهدة':unlocked?'لم يبدأ':'مقفل حتى اجتياز الدرس السابق';return `<div class="rc-lesson ${quizPassed(l)?'done':''} ${unlocked?'':'locked'}"><div><strong>${i+1}. ${esc(l.title)}</strong><div class="muted small">${fmt(l.durationSeconds)} · شاهدت ${watchedPct}% · ${status}${s.quizScore!=null?` · آخر نتيجة اختبار: ${s.quizScore}%`:''}</div></div><div class="lesson-actions">${unlocked?`<button class="btn ${watched(l)?'secondary':''}" data-lesson="${l.id}">${watched(l)?'إعادة المشاهدة':watchedPct?'أكمل الدرس':'تشغيل الدرس'}</button>`:`<button class="btn secondary" disabled>مقفل</button>`}${watched(l)&&!quizPassed(l)?`<button class="btn" data-quiz="${l.id}">اختبار الدرس (5 أسئلة)</button>`:''}${quizPassed(l)?`<button class="btn secondary" data-quiz="${l.id}">إعادة اختبار الدرس</button>`:''}</div></div>`}).join('')}</div>
          <div id="rc-quiz-area"></div>
          <div id="rc-player-wrap"></div>
          <hr>
          <h3>${esc(course.exam.title)}</h3>
          <p class="muted small">${esc(course.exam.notice)} النجاح من ${course.passPercent}%، وعدد المحاولات ${course.maxAttempts}.</p>
          <div id="rc-exam-area">${examArea()}</div>
          <div id="certificate-print-area">${state.certificate?certificateHtml():''}</div>
        </section>
      </section>`;
    document.getElementById('rc-back').onclick=()=>{view='dashboard';render();mount.scrollIntoView({behavior:'smooth'})};
    mount.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>play(course.lessons.find(l=>l.id===b.dataset.lesson)));
    mount.querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>renderLessonQuiz(course.lessons.find(l=>l.id===b.dataset.quiz)));
    const start=document.getElementById('rc-start-exam'); if(start) start.onclick=renderExam;
    const print=document.getElementById('rc-print-cert'); if(print) print.onclick=()=>window.print();
    if(state.certificate) drawQr();
  }
  function examArea(){
    if(state.certificate) return `<p class="status success">نجحت في الامتحان (${state.certificate.score}%). شهادتك جاهزة بالأسفل.</p>`;
    if(!allDone()) return `<button class="btn" disabled>اجتز اختبارات الدروس لفتح الامتحان النهائي</button>`;
    const left=course.maxAttempts-(state.attempts||0);
    if(left<=0) return `<p class="status error">انتهت محاولات الامتحان في نسخة التجربة. تواصل مع إدارة الأكاديمية.</p>`;
    return `<button class="btn" id="rc-start-exam">ابدأ الامتحان</button> <span class="muted small">المحاولات المتبقية: ${left}</span>${state.lastScore!=null?`<p>آخر نتيجة: ${state.lastScore}%</p>`:''}`;
  }
  function play(lesson){
    currentLesson=lesson;
    const wrap=document.getElementById('rc-player-wrap');
    wrap.innerHTML=`<h3>${esc(lesson.title)}</h3><div id="rc-player" class="rc-player"></div><p class="muted small" id="rc-watch-status">جارٍ تجهيز المشغل…</p>`;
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
    if(el)el.textContent=(s.completed||s.watched)?'اكتملت المشاهدة. افتح اختبار الدرس بالأسفل.':`شاهدت ${Math.round(s.max/currentLesson.durationSeconds*100)}% — فتح الاختبار عند 90%.`;
    if(!wasWatched && s.watched && view==='course') render();
  }
  function renderLessonQuiz(lesson){
    const quiz=lesson.quiz; if(!quiz)return;
    const area=document.getElementById('rc-quiz-area');
    area.innerHTML=`<section class="lesson-quiz"><h3>اختبار ${esc(lesson.title)}</h3><p class="muted small">5 أسئلة من محتوى الدرس. النجاح من ${quiz.passPercent}% (3 من 5)، ويمكنك إعادة المحاولة دون حد أقصى.</p><form id="rc-lesson-quiz-form">${quiz.questions.map((q,i)=>`<fieldset class="rc-exam-q"><legend><strong>${i+1}. ${esc(q.text)}</strong></legend>${q.options.map((o,j)=>`<label><input type="radio" name="${q.id}" value="${j}" required> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<button class="btn">تسليم اختبار الدرس</button></form><div id="rc-lesson-quiz-result"></div></section>`;
    area.scrollIntoView({behavior:'smooth'});
    document.getElementById('rc-lesson-quiz-form').onsubmit=async e=>{
      e.preventDefault(); const fd=new FormData(e.target); let correct=0;
      for(const q of quiz.questions){const h=await sha(`${NGD_RECORDED_COURSES.examSalt}:${q.id}:${fd.get(q.id)}`); if(h===q.answerHash)correct++}
      const score=Math.round(correct/quiz.questions.length*100);
      const s=lessonState(lesson.id); s.quizAttempts=(s.quizAttempts||0)+1; s.quizScore=score;
      if(score>=quiz.passPercent)s.quizPassed=true;
      save();
      if(s.quizPassed){render();}
      else document.getElementById('rc-lesson-quiz-result').innerHTML=`<p class="status error">نتيجتك ${score}% (${correct} من 5). راجع الدرس وحاول مرة أخرى — الإعادة متاحة.</p>`;
    };
  }
  function shuffled(a){return a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
  function renderExam(){
    const qs=shuffled(course.exam.questions);
    document.getElementById('rc-exam-area').innerHTML=`<form id="rc-exam-form">${qs.map((q,i)=>`<fieldset class="rc-exam-q"><legend><strong>${i+1}. ${esc(q.text)}</strong></legend>${q.options.map((o,j)=>`<label><input type="radio" name="${q.id}" value="${j}" required> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<button class="btn">تسليم الامتحان</button></form>`;
    document.getElementById('rc-exam-form').onsubmit=async e=>{
      e.preventDefault(); const fd=new FormData(e.target); let correct=0;
      for(const q of course.exam.questions){const h=await sha(`${NGD_RECORDED_COURSES.examSalt}:${q.id}:${fd.get(q.id)}`); if(h===q.answerHash)correct++}
      const score=Math.round(correct/course.exam.questions.length*100);
      state.attempts=(state.attempts||0)+1; state.lastScore=score;
      if(score>=course.passPercent){
        const date=new Date().toISOString().slice(0,10);
        const serial='NGD-'+(await sha(`${user.id}:${course.id}:${date}:${score}`)).slice(0,10).toUpperCase();
        state.certificate={name:profileName||user.email,course:course.title,date,score,serial};
      }
      save(); render();
    };
  }
  function verifyUrl(c){const u=new URL('certificate-verify.html',location.href);Object.entries(c).forEach(([k,v])=>u.searchParams.set(k,v));return u.href}
  function certificateHtml(){
    const c=state.certificate, date=new Date(c.date+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
    return `<h3>شهادتك</h3><div class="certificate-wrap"><div class="certificate">
      <h2>CERTIFICATE</h2><h3>OF ACHIEVEMENT</h3>
      <div class="presented">THIS CERTIFICATE IS PROUDLY PRESENTED TO</div>
      <div class="cert-name">${esc(c.name)}</div>
      <p class="cert-body">In recognition of his active participation and communication through<br>the ${esc(c.course.toLowerCase())} course</p>
      <div class="cert-foot"><div><div class="signature">Shehab Ibrahim Sayed</div><div class="cert-line">President Of Academy</div></div>
      <div class="seal">NGD<br>COURSES</div>
      <div><div style="font-size:24px">${esc(date)}</div><div class="cert-line">Date</div></div></div>
      <div class="serial">Serial: ${esc(c.serial)} · Score: ${c.score}%</div><div class="cert-qr" id="rc-qr"></div>
    </div></div><p class="muted small">شهادة إتمام من NGD Academy، وليست اعتمادًا رسميًا من جهة خارجية.</p><button class="btn" id="rc-print-cert">تنزيل / طباعة PDF</button>`;
  }
  function drawQr(){const el=document.getElementById('rc-qr');if(!el||!window.qrcode)return;const qr=qrcode(0,'M');qr.addData(verifyUrl(state.certificate));qr.make();el.innerHTML=qr.createSvgTag({cellSize:3,margin:4})}
  document.addEventListener('ngd:profile-status', e=>{
    profileComplete=Boolean(e.detail?.complete);
    profileName=e.detail?.profile?.full_name||profileName;
    if(user && state) render();
  });
  (async()=>{
    const {data}=await db.auth.getSession(); user=data?.session?.user; if(!user)return;
    const {data:profile}=await db.from('profiles').select(requiredProfileFields.join(',')).eq('id',user.id).maybeSingle();
    profileName=profile?.full_name||user.user_metadata?.full_name||user.user_metadata?.name||'';
    profileComplete=typeof window.NGD_PROFILE_COMPLETE==='boolean'
      ? window.NGD_PROFILE_COMPLETE
      : requiredProfileFields.every(f=>String(profile?.[f]||'').trim());
    state=load(); render();
  })();
})();
