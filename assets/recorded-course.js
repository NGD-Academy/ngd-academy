(() => {
  const mount = document.getElementById('recorded-course-app');
  if (!mount || !window.NGDPortal?.client || !window.NGD_RECORDED_COURSES) return;
  const db = NGDPortal.client, esc = NGDPortal.esc;
  const course = NGD_RECORDED_COURSES.courses[0];
  let user, profileName = '', player, currentLesson = null, timer = null, state;
  const key = () => `ngd-recorded-${user.id}-${course.id}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(key())) || {}; } catch { return {}; } };
  const save = () => localStorage.setItem(key(), JSON.stringify(state));
  const fmt = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  async function sha(text){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  function lessonState(id){state.lessons ||= {}; state.lessons[id] ||= {max:0,completed:false}; return state.lessons[id]}
  function allDone(){return course.lessons.every(l=>lessonState(l.id).completed)}
  function render(){
    const done=course.lessons.filter(l=>lessonState(l.id).completed).length;
    mount.innerHTML=`
      <div class="section-title"><h2>${esc(course.titleAr)} <span class="muted small">${esc(course.title)}</span></h2><span class="pill">نسخة تجربة</span></div>
      <section class="card recorded-course">
        <p>${esc(course.description)}</p>
        <p class="muted small">تقدمك محفوظ على هذا الجهاز في نسخة التجربة. اكتمال الدرس عند مشاهدة 90% على الأقل.</p>
        <div class="rc-progress"><div style="width:${done/course.lessons.length*100}%"></div></div>
        <p><strong>${done} من ${course.lessons.length} دروس مكتملة</strong></p>
        <div class="rc-lessons">${course.lessons.map((l,i)=>{const s=lessonState(l.id);return `<div class="rc-lesson ${s.completed?'done':''}"><div><strong>${i+1}. ${esc(l.title)}</strong><div class="muted small">${fmt(l.durationSeconds)} · شاهدت ${Math.min(100,Math.round((s.max||0)/l.durationSeconds*100))}%</div></div><button class="btn ${s.completed?'secondary':''}" data-lesson="${l.id}">${s.completed?'إعادة المشاهدة':'تشغيل الدرس'}</button></div>`}).join('')}</div>
        <div id="rc-player-wrap"></div>
        <hr>
        <h3>${esc(course.exam.title)}</h3>
        <p class="muted small">${esc(course.exam.notice)} النجاح من ${course.passPercent}%، وعدد المحاولات ${course.maxAttempts}.</p>
        <div id="rc-exam-area">${examArea()}</div>
        <div id="certificate-print-area">${state.certificate?certificateHtml():''}</div>
      </section>`;
    mount.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>play(course.lessons.find(l=>l.id===b.dataset.lesson)));
    const start=document.getElementById('rc-start-exam'); if(start) start.onclick=renderExam;
    const print=document.getElementById('rc-print-cert'); if(print) print.onclick=()=>window.print();
    if(state.certificate) drawQr();
  }
  function examArea(){
    if(state.certificate) return `<p class="status success">نجحت في الامتحان (${state.certificate.score}%). شهادتك جاهزة بالأسفل.</p>`;
    if(!allDone()) return `<button class="btn" disabled>أكمل الدروس لفتح الامتحان</button>`;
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
    if(s.max/currentLesson.durationSeconds>=.9)s.completed=true;
    save();
    const el=document.getElementById('rc-watch-status');
    if(el)el.textContent=s.completed?'اكتمل هذا الدرس. أحسنت!':`شاهدت ${Math.round(s.max/currentLesson.durationSeconds*100)}% — الاكتمال عند 90%.`;
    if(s.completed && allDone()) render();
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
  (async()=>{
    const {data}=await db.auth.getSession(); user=data?.session?.user; if(!user)return;
    const {data:profile}=await db.from('profiles').select('full_name').eq('id',user.id).maybeSingle();
    profileName=profile?.full_name||user.user_metadata?.full_name||user.user_metadata?.name||'';
    state=load(); render();
  })();
})();
