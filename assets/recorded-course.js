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
  // أيقونات ومسارات بطاقات الكورسات: نفس بطاقات صفحة البرامج (المسارات).
  const COURSE_ICONS={
    'content-writing':['creative','<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'],
    'ai-design':['creative','<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>'],
    'hr-session':['business','<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 15.2c2.6.3 4.6 2 5.3 4.8"/>'],
    'linkedin-session':['professional','<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v5M8 7.5v.1M12 16v-3a2.5 2.5 0 0 1 5 0v3"/>'],
    'stress-management':['professional','<path d="M12 21s-7.5-4.6-9.5-10A5.4 5.4 0 0 1 12 6.2 5.4 5.4 0 0 1 21.5 11C19.5 16.4 12 21 12 21Z"/>'],
    'ai-video-creation':['creative','<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3Z"/>'],
    'programming':['technology','<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'],
    'cv-workshop':['professional','<path d="M7 3h7l4 4v14H7Z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>'],
    'soft-skills':['professional','<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8Z"/>'],
    'content-writing-course':['creative','<path d="M5 4h14v16H5Z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4.5"/>'],
    'web-development':['technology','<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M6.5 6.5h.1M9.5 6.5h.1M9 16.5 7 14.5l2-2M15 12.5l2 2-2 2"/>'],
    'ai-course':['technology','<rect x="6" y="6" width="12" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>']
  };
  const courseIcon=c=>{const [track,paths]=COURSE_ICONS[c.id]||['professional','<circle cx="12" cy="12" r="9"/>'];
    return {track,svg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`}};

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
  // التصحيح خادمي فقط: لا تصحيح محلي ولا شهادة من المتصفح. أي خطأ من
  // الخادم يعني «حاول تاني» دون تسجيل نتيجة أو تجاوز لحد المحاولات.
  const SERVER_ERROR='تعذر تصحيح إجاباتك الآن. حاول تاني بعد قليل.';
  async function serverGrade(fn, args){
    try{
      const {data,error}=await db.rpc(fn,args);
      if(error||!data) return null;
      return Array.isArray(data)?data[0]:data;
    }catch(_){ return null; }
  }
  const answersOf=(form,questions)=>{const fd=new FormData(form);const o={};questions.forEach(q=>{o[q.id]=Number(fd.get(q.id))});return o};
  function lessonState(id){state.lessons ||= {}; state.lessons[id] ||= {max:0,completed:false,ranges:[]}; return state.lessons[id]}
  // قياس مشاهدة فعلي: مجموع المقاطع التي شُغّلت فعلًا (ranges مدمجة)،
  // فالسحب للأمام أو إعادة نفس المقطع لا يحتسب مشاهدة جديدة.
  function coveredSeconds(ls){
    const rs=(ls.ranges||[]).filter(r=>Array.isArray(r)&&r[1]>r[0]).slice().sort((a,b)=>a[0]-b[0]);
    let total=0,cs=null,ce=null;
    for(const [a,b] of rs){ if(cs===null){cs=a;ce=b} else if(a<=ce+0.5){ce=Math.max(ce,b)} else {total+=ce-cs;cs=a;ce=b} }
    if(cs!==null)total+=ce-cs;
    return total;
  }
  function addRange(ls,a,b){
    if(!(b>a))return;
    ls.ranges=(ls.ranges||[]).concat([[a,b]]).sort((x,y)=>x[0]-y[0]);
    const merged=[]; for(const r of ls.ranges){const last=merged[merged.length-1];
      if(last&&r[0]<=last[1]+0.5)last[1]=Math.max(last[1],r[1]); else merged.push([r[0],r[1]]);}
    ls.ranges=merged.slice(-400);
  }
  function watchedPercent(l){
    const ls=lessonState(l.id);
    if(ls.completed||ls.watched)return 100;
    return Math.min(100,Math.round(coveredSeconds(ls)/l.durationSeconds*100));
  }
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
    const started=p.done>0 || (st.attempts||0)>0 || Object.values(st.lessons||{}).some(l=>l&&(l.max||l.watched||l.completed||l.quizAttempts||(l.ranges&&l.ranges.length)));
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
  /* ===== تكامل دور الطالب (2026-12-25): خطتي + تنبيهاتي + خطوتي الجاية =====
     يربط الموجود فقط: تقدم البوابة وشهاداتها، خطة مخطط المذاكرة المحفوظة
     على الجهاز (ngd-plan-inputs/checks)، إعلانات الأكاديمية، ومساعد
     عبقرينو بملخص مستوى الطالب ليرشح الخطوة الجاية. */
  let hubData=null;
  const hubLang=()=>String(document.documentElement.lang||'ar').startsWith('en')?'en':'ar';
  const HT={
    plan:['خطتي','My plan'], alerts:['تنبيهاتي','My alerts'], next:['خطوتي الجاية','My next step'],
    noPlan:['لسه ما عملتش خطة مذاكرة. اعمل خطة لكورسك وهتظهر هنا وتتابعها من لوحتك.','You have not made a study plan yet. Build one for your course and it will show here.'],
    makePlan:['اعمل خطتي','Build my plan'], openPlan:['افتح خطتي','Open my plan'],
    deletePlan:['مسح الخطة','Delete plan'],
    deletePlanConfirm:['متأكد إنك عايز تمسح خطتك؟ هتتمسح الخطة المحفوظة وعلامات إنجازها من الجهاز ده.','Are you sure you want to delete your plan? The saved plan and its checkmarks will be removed from this device.'],
    finishOn:['تخلص يوم','Finish by'], hoursDay:['ساعة مذاكرة في اليوم','study hours/day'],
    planDone:['خلصت من خطتك','of your plan done'],
    todayStudy:['النهاردة يوم مذاكرة حسب خطتك','Today is a study day in your plan'],
    todayRest:['النهاردة يوم راحة حسب خطتك','Today is a rest day in your plan'],
    planOverdue:['معاد خطتك عدى ولسه ما خلصتش — عدّل الخطة أو كمّل من حيث وقفت','Your plan date has passed and it is not finished yet — adjust the plan or continue where you left off'],
    planFinished:['خلصت خطتك كلها، أحسنت!','You finished your whole plan, well done!'],
    finalReady:['جاهز للامتحان النهائي','Ready for the final exam'],
    openFinal:['افتح الامتحان','Open the exam'],
    localCert:['شهادتك في كورس','Your certificate in'],
    localCert2:['محلية وغير مسجلة — أعد الامتحان النهائي مرة لتسجيلها والتحقق منها','is local and unregistered — retake the final once to register and verify it'],
    announcements:['إعلانات الأكاديمية','Academy announcements'],
    newAnn:['إعلان منشور — آخرها:','published announcement(s) — latest:'],
    noAnn:['لا إعلانات منشورة حاليًا','No announcements published right now'],
    viewAnn:['شوف الإعلانات','View announcements'],
    noAlerts:['لا تنبيهات دلوقتي. كمّل خطوتك الجاية.','No alerts right now. Continue with your next step.'],
    continueLesson:['كمّل درسك الجاي في','Continue your next lesson in'],
    startCourse:['ابدأ كورس','Start'],
    basedOn:['مرشح لك حسب اهتماماتك في ملفك','Recommended from the interests in your profile'],
    askAbqarino:['اسأل عبقرينو عن خطوتي الجاية','Ask Abqarino about my next step'],
    openLesson:['افتح الدرس','Open the lesson'], openCourse:['افتح الكورس','Open the course'],
    allDone:['خلصت كل الكورسات المتاحة وشهاداتها. أحسنت! اسأل عبقرينو يرشح لك اللي بعده.','You finished every available course and certificate. Well done! Ask Abqarino what is next.'],
    askQ:['أنا طالب في NGD Academy، دي حالتي من لوحتي. إيه خطوتي الجاية الأنسب وليه؟','I am an NGD Academy student; this is my status from my dashboard. What is my best next step and why?'],
  };
  const ht=k=>HT[k][hubLang()==='en'?1:0];
  /* ===== سلسلة الأيام والنقاط (2026-12-25) =====
     النقاط من بيانات الخادم الموثقة فقط: اجتياز اختبار درس لأول مرة
     10 نقاط، شهادة مسجلة 50 نقطة، وكل يوم نشاط مسجل (محاولة اختبار
     أو شهادة) 5 نقاط. السلسلة من أيام النشاط بتوقيت القاهرة، وتضم
     يوم إكمال مشاهدة درس محليًا حتى قبل اختباره. الغياب يومًا كاملًا
     يكسر السلسلة؛ وإن كان آخر نشاط أمس فالسلسلة حية حتى نهاية اليوم. */
  let serverAttempts=null, serverCerts=null;
  const RT={
    title:['سلسلتي ونقاطي','My streak & points'],
    streak:['يوم سلسلة','day streak'], points:['نقطة','points'],
    longest:['أطول سلسلة','Longest streak'], days:['يوم','days'],
    todayDone:['نشاط النهاردة اتسجل، سلسلتك مكملة 🔥','Today is counted — your streak continues 🔥'],
    todayTodo:['ذاكر درسًا أو عدِّ اختبارًا النهاردة عشان سلسلتك ما تنكسرش','Study a lesson or pass a quiz today to keep your streak alive'],
    startStreak:['ابدأ سلسلتك: ذاكر درسًا أو عدِّ اختبارًا النهاردة','Start your streak: study a lesson or pass a quiz today'],
    breakdown:['منين جت نقاطي؟','Where do my points come from?'],
    lessonPts:['اجتياز اختبارات دروس','lesson quizzes passed'],
    certPts:['شهادات مسجلة','registered certificates'],
    dayPts:['أيام نشاط','active days'],
    rules:['اجتياز اختبار درس لأول مرة 10 نقاط · شهادة مسجلة 50 نقطة · كل يوم نشاط 5 نقاط. الغياب يومًا كاملًا يكسر السلسلة.','First lesson-quiz pass: 10 points · registered certificate: 50 points · each active day: 5 points. Missing a full day breaks the streak.'],
  };
  const rt=k=>RT[k][hubLang()==='en'?1:0];
  const cairoDay=d=>{
    try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
    catch(_){return d.toISOString().slice(0,10);}
  };
  const dayShift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  function localActivityDays(){
    try{const v=JSON.parse(localStorage.getItem(`ngd-activity-${user.id}`)||'[]');return Array.isArray(v)?v.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)):[];}
    catch(_){return [];}
  }
  function recordActivity(){
    if(!user)return;
    const today=cairoDay(new Date());
    const days=localActivityDays();
    if(!days.includes(today)){
      days.push(today);
      try{localStorage.setItem(`ngd-activity-${user.id}`,JSON.stringify(days.slice(-400)));}catch(_){}
    }
  }
  function computeRewards(){
    let lessonPasses, certCount, serverDays;
    if(serverAttempts&&serverCerts){
      lessonPasses=new Set(serverAttempts.filter(a=>a.scope==='lesson'&&a.passed&&a.lesson_id)
        .map(a=>a.course_id+'|'+a.lesson_id)).size;
      certCount=serverCerts.length;
      serverDays=new Set([
        ...serverAttempts.map(a=>a.created_at?cairoDay(new Date(a.created_at)):null),
        ...serverCerts.map(c=>c.issued_at?cairoDay(new Date(c.issued_at)):null),
      ].filter(Boolean));
    }else{
      // الخادم غير متاح: من التقدم المحلي فقط حتى لا تختفي النقاط.
      const summaries=hubData?.summaries||courses.map(c=>({course:c,state:stateFor(c)}));
      lessonPasses=summaries.reduce((n,x)=>n+x.course.lessons.filter(l=>x.state.lessons?.[l.id]?.quizPassed).length,0);
      certCount=summaries.filter(x=>x.state.certificate&&!x.state.certificate.localOnly).length;
      serverDays=new Set();
    }
    const activeDays=new Set([...serverDays,...localActivityDays()]);
    const points=lessonPasses*10+certCount*50+serverDays.size*5;
    const today=cairoDay(new Date()), yesterday=dayShift(today,-1);
    let streak=0, cursor=activeDays.has(today)?today:(activeDays.has(yesterday)?yesterday:null);
    while(cursor&&activeDays.has(cursor)){streak++;cursor=dayShift(cursor,-1);}
    let longest=0,run=0,prev=null;
    [...activeDays].sort().forEach(day=>{
      run=(prev&&dayShift(prev,1)===day)?run+1:1;
      longest=Math.max(longest,run); prev=day;
    });
    return {points,streak,longest,lessonPasses,certCount,activeDayCount:serverDays.size,
      activeDays,today,todayActive:activeDays.has(today)};
  }
  function rewardsStripHtml(){
    const r=computeRewards();
    const en=hubLang()==='en';
    const week=[...Array(7)].map((_,i)=>dayShift(r.today,i-6));
    const weekHtml=week.map(day=>{
      const label=new Date(day+'T12:00:00Z').toLocaleDateString(en?'en-GB':'ar-EG',{weekday:'narrow',timeZone:'UTC'});
      return `<span class="streak-day${r.activeDays.has(day)?' active':''}${day===r.today?' today':''}" title="${day}"><i>${r.activeDays.has(day)?'🔥':'·'}</i><small>${esc(label)}</small></span>`;
    }).join('');
    const status=r.todayActive?rt('todayDone'):(r.streak>0?rt('todayTodo'):rt('startStreak'));
    return `<section class="dash-panel rewards-strip" aria-label="${rt('title')}">
      <div class="rewards-main">
        <span class="rewards-flame" aria-hidden="true">🔥</span>
        <div><p class="rewards-big">${r.streak} <small>${rt('streak')}</small></p>
        <p class="muted">${status}</p></div>
      </div>
      <div class="rewards-stat"><p class="rewards-big">⭐ ${r.points}</p><p class="muted">${rt('points')}</p></div>
      <div class="rewards-stat"><p class="rewards-big">${r.longest}</p><p class="muted">${rt('longest')} (${rt('days')})</p></div>
      <div class="streak-week" aria-hidden="true">${weekHtml}</div>
      <details class="rewards-rules"><summary>${rt('breakdown')}</summary>
        <p class="muted">${r.lessonPasses} ${rt('lessonPts')} × 10 · ${r.certCount} ${rt('certPts')} × 50 · ${r.activeDayCount} ${rt('dayPts')} × 5</p>
        <p class="muted">${rt('rules')}</p></details>
    </section>`;
  }
  function planInfo(){
    let inputs=null,checks={};
    try{inputs=JSON.parse(localStorage.getItem('ngd-plan-inputs')||'null')}catch(_){}
    try{checks=JSON.parse(localStorage.getItem('ngd-plan-checks')||'{}')}catch(_){}
    if(!inputs||!inputs.course) return null;
    const summary=hubData.summaries.find(x=>x.course.id===inputs.course);
    if(!summary) return null;
    const start=inputs.start?new Date(inputs.start+'T00:00:00'):null;
    let finish=null;
    if(inputs.mode==='end'&&inputs.end) finish=new Date(inputs.end+'T00:00:00');
    else if(start&&inputs.days){finish=new Date(start);finish.setDate(finish.getDate()+Math.max(1,+inputs.days)-1);}
    const keyPrefix=inputs.course+'|';
    let checked=0;
    Object.keys(checks).filter(k=>k.startsWith(keyPrefix)).forEach(k=>{
      if(Array.isArray(checks[k])) checked=Math.max(checked,checks[k].length);
    });
    const totalItems=summary.course.lessons.length+1;
    const doneItems=Math.min(totalItems,Math.max(checked,summary.progress.done+(summary.state.certificate?1:0)));
    const today=new Date(); today.setHours(0,0,0,0);
    const rest=Array.isArray(inputs.rest)?inputs.rest:[5];
    let status='active';
    if(doneItems>=totalItems) status='finished';
    else if(finish&&today>finish) status='overdue';
    else if(rest.includes(today.getDay())) status='rest';
    else if(start&&today<start) status='upcoming';
    return {inputs,summary,finish,doneItems,totalItems,status,
      percent:totalItems?Math.round(doneItems/totalItems*100):0};
  }
  function nextStepInfo(){
    const summaries=hubData.summaries;
    const target=hubData.continueWith||hubData.nearest&&hubData.nearest.progress.percent>0?hubData.continueWith||hubData.nearest:null;
    if(target&&!target.state.certificate){
      const idx=target.course.lessons.findIndex(l=>!target.state.lessons?.[l.id]?.quizPassed);
      return {summary:target,lessonIndex:idx,kind:idx===-1?'final':'lesson'};
    }
    const notStarted=summaries.filter(x=>x.category==='not-started');
    if(notStarted.length){
      const profile=window.NGD_STUDENT_PROFILE||{};
      const interest=String(profile.interest_areas||'').toLowerCase();
      const keywords=[['برمج','programming'],['ويب','web-development'],['ذكاء','ai-'],['تصميم','ai-design'],['فيديو','ai-video-creation'],['محتوى','content-writing'],['سوشيال','content-writing'],['تسويق','content-writing-course'],['مقال','content-writing-course'],['موارد','hr-session'],['hr','hr-session'],['لينكد','linkedin-session'],['سيرة','cv-workshop'],['cv','cv-workshop'],['مهارات','soft-skills'],['ضغط','stress-management']];
      let pick=null,based=false;
      for(const [word,idPart] of keywords){
        if(interest.includes(word)){pick=notStarted.find(x=>x.course.id.includes(idPart));if(pick){based=true;break;}}
      }
      return {summary:pick||notStarted[0],lessonIndex:0,kind:'start',basedOnInterest:based};
    }
    return null;
  }
  function buildStudentContext(plan,next){
    const en=hubLang()==='en';
    const profile=window.NGD_STUDENT_PROFILE||{};
    const lines=[];
    const level={beginner:en?'beginner':'مبتدئ',intermediate:en?'intermediate':'متوسط',advanced:en?'advanced':'متقدم'}[profile.experience_level];
    if(level) lines.push((en?'Experience level: ':'مستوى الخبرة: ')+level);
    if(profile.interest_areas) lines.push((en?'Interests: ':'الاهتمامات: ')+String(profile.interest_areas).slice(0,120));
    const inProgress=hubData.summaries.filter(x=>x.category==='progress');
    lines.push(inProgress.length
      ? (en?'Courses in progress: ':'كورسات قيد التقدم: ')+inProgress.map(x=>`${x.course.titleAr} ${x.progress.percent}% (${x.progress.done}/${x.progress.total})`).join(en?'; ':'؛ ')
      : (en?'No course in progress yet.':'لسه ما بدأش أي كورس.'));
    const certs=hubData.summaries.filter(x=>x.state.certificate);
    lines.push(certs.length
      ? (en?'Certificates: ':'الشهادات: ')+certs.map(x=>`${x.course.titleAr} ${x.state.certificate.score}%`).join(en?'; ':'؛ ')
      : (en?'No certificates yet.':'لا شهادات بعد.'));
    if(hubData.quizAverage!==null) lines.push((en?'Average lesson-quiz score: ':'متوسط نتائج اختبارات الدروس: ')+hubData.quizAverage+'%');
    if(plan) lines.push((en?'Study plan: ':'خطة المذاكرة: ')+plan.summary.course.titleAr+' — '+plan.percent+'% '+(en?'done':'منجزة')+(plan.finish?(', '+(en?'finish by ':'تخلص يوم ')+plan.finish.toLocaleDateString(en?'en-GB':'ar-EG')):''));
    if(next) lines.push((en?'Portal suggested next step: ':'الخطوة الجاية المقترحة من البوابة: ')+next.summary.course.titleAr+(next.kind==='final'?(en?' (final exam)':' (الامتحان النهائي)'):''));
    window.NGD_STUDENT_CONTEXT_TEXT=lines.join('\n').slice(0,900);
  }
  function renderHub(){
    const box=document.getElementById('rc-hub');
    if(!box||!hubData||view!=='dashboard') return;
    const plan=planInfo(), next=nextStepInfo();
    buildStudentContext(plan,next);
    const en=hubLang()==='en';
    const fmtDate=d=>d?d.toLocaleDateString(en?'en-GB':'ar-EG',{weekday:'long',day:'numeric',month:'long'}):'';
    /* خطتي */
    let planHtml;
    if(plan){
      const statusText={finished:ht('planFinished'),overdue:ht('planOverdue'),rest:ht('todayRest'),upcoming:'',active:ht('todayStudy')}[plan.status];
      planHtml=`<p class="dash-panel-main">${esc(plan.summary.course.titleAr)}</p>
        <div class="rc-progress" role="progressbar" aria-valuenow="${plan.percent}" aria-valuemin="0" aria-valuemax="100"><div style="width:${plan.percent}%"></div></div>
        <p class="muted">${plan.doneItems} ${en?'of':'من'} ${plan.totalItems} · ${plan.percent}٪ ${ht('planDone')}${plan.finish?` · ${ht('finishOn')} ${fmtDate(plan.finish)}`:''} · ${plan.inputs.hours||1} ${ht('hoursDay')}</p>
        ${statusText?`<p class="hub-alert-line">${statusText}</p>`:''}
        <div class="hub-actions">
          <a class="btn" href="study-planner.html?course=${esc(plan.summary.course.id)}">${ht('openPlan')}</a>
          <button type="button" class="btn secondary" id="rc-delete-plan" data-course="${esc(plan.summary.course.id)}">${ht('deletePlan')}</button>
        </div>`;
    }else{
      const suggested=next?next.summary.course.id:(hubData.summaries[0]?.course.id||'');
      planHtml=`<p class="muted">${ht('noPlan')}</p>
        <a class="btn" href="study-planner.html?course=${esc(suggested)}">${ht('makePlan')}</a>`;
    }
    /* تنبيهاتي: من حالة الطالب الحقيقية + إعلانات الأكاديمية */
    const alerts=[];
    hubData.summaries.filter(x=>!x.state.certificate&&x.progress.total&&x.progress.done===x.progress.total)
      .forEach(x=>alerts.push({text:`${ht('finalReady')}: ${x.course.titleAr}`,courseId:x.course.id,btn:ht('openFinal')}));
    hubData.summaries.filter(x=>x.state.certificate?.localOnly)
      .forEach(x=>alerts.push({text:`${ht('localCert')} ${x.course.titleAr} ${ht('localCert2')}`,courseId:x.course.id,btn:ht('openCourse')}));
    if(plan&&(plan.status==='overdue'||plan.status==='active'))
      alerts.push({text:plan.status==='overdue'?ht('planOverdue'):ht('todayStudy')+': '+plan.summary.course.titleAr,href:'study-planner.html?course='+plan.summary.course.id,btn:ht('openPlan')});
    const ann=window.NGD_ANNOUNCEMENTS;
    const alertsHtml=(alerts.length?`<ul class="hub-alerts">${alerts.slice(0,4).map(a=>`
        <li><span>${esc(a.text)}</span>${a.courseId?`<button type="button" class="btn secondary hub-alert-btn" data-open-course="${esc(a.courseId)}">${esc(a.btn)}</button>`:a.href?`<a class="btn secondary hub-alert-btn" href="${esc(a.href)}">${esc(a.btn)}</a>`:''}</li>`).join('')}</ul>`
      :`<p class="muted">${ht('noAlerts')}</p>`)
      +`<p class="muted hub-ann">${ht('announcements')}: ${ann&&ann.count?`${ann.count} ${ht('newAnn')} ${esc(ann.latest||'')}`:ht('noAnn')}
        <button type="button" class="btn secondary hub-alert-btn" id="rc-view-announcements">${ht('viewAnn')}</button></p>`;
    /* خطوتي الجاية */
    let nextHtml;
    if(next){
      const lesson=next.lessonIndex>=0?next.summary.course.lessons[next.lessonIndex]:null;
      const title=next.kind==='final'?`${ht('finalReady')}: ${next.summary.course.titleAr}`
        :next.kind==='start'?`${ht('startCourse')} ${next.summary.course.titleAr}`
        :`${ht('continueLesson')} ${next.summary.course.titleAr}`;
      nextHtml=`<p class="dash-panel-main">${esc(title)}</p>
        ${lesson?`<p class="muted">${esc(lesson.titleAr||lesson.title||'')}</p>`:''}
        ${next.basedOnInterest?`<p class="muted">${ht('basedOn')}</p>`:''}
        <div class="hub-actions">
          <button type="button" class="btn" data-open-course="${esc(next.summary.course.id)}">${next.kind==='final'?ht('openFinal'):ht('openLesson')}</button>
          <button type="button" class="btn secondary" id="rc-ask-next">${ht('askAbqarino')}</button>
        </div>`;
    }else{
      nextHtml=`<p class="muted">${ht('allDone')}</p>
        <button type="button" class="btn secondary" id="rc-ask-next">${ht('askAbqarino')}</button>`;
    }
    box.innerHTML=`
      ${rewardsStripHtml()}
      <section class="dash-panel" aria-label="${ht('plan')}"><h3>${ht('plan')}</h3>${planHtml}</section>
      <section class="dash-panel" aria-label="${ht('alerts')}"><h3>${ht('alerts')}</h3>${alertsHtml}</section>
      <section class="dash-panel" aria-label="${ht('next')}"><h3>${ht('next')}</h3>${nextHtml}</section>`;
    box.querySelectorAll('[data-open-course]').forEach(b=>b.onclick=()=>{
      const c=courses.find(x=>x.id===b.dataset.openCourse);
      if(c) openCourse(c);
    });
    const deletePlanBtn=document.getElementById('rc-delete-plan');
    if(deletePlanBtn)deletePlanBtn.onclick=()=>{
      if(!window.confirm(ht('deletePlanConfirm'))) return;
      try{localStorage.removeItem('ngd-plan-inputs');}catch(_){}
      try{
        const checks=JSON.parse(localStorage.getItem('ngd-plan-checks')||'{}');
        const prefix=(deletePlanBtn.dataset.course||'')+'|';
        Object.keys(checks).filter(k=>k.startsWith(prefix)).forEach(k=>delete checks[k]);
        if(Object.keys(checks).length) localStorage.setItem('ngd-plan-checks',JSON.stringify(checks));
        else localStorage.removeItem('ngd-plan-checks');
      }catch(_){}
      renderHub();
    };
    const annBtn=document.getElementById('rc-view-announcements');
    if(annBtn)annBtn.onclick=()=>document.getElementById('announcements')?.scrollIntoView({behavior:'smooth',block:'start'});
    const askBtn=document.getElementById('rc-ask-next');
    if(askBtn)askBtn.onclick=()=>{
      window.NGD_PENDING_ASK={text:ht('askQ'),at:Date.now()};
      document.dispatchEvent(new CustomEvent('ngd:ask-abqarino',{detail:{text:ht('askQ')}}));
    };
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
            <a class="btn" href="cv-builder.html">${hubLang()==='en'?'Build my ATS CV':'اعمل سيرتي الذاتية ATS'}</a>
            <a class="btn secondary" href="certificate-verify.html">التحقق من الشهادة</a>
            <button class="btn secondary" type="button" id="rc-edit-profile">تعديل بياناتي</button>
          </div>
        </div>
        <div class="dashboard-cards">
          <section class="dash-panel dash-card-certs" aria-label="شهاداتي">
            <h3>شهاداتي</h3>
            <p class="dash-big-number">${certificates}</p>
            ${summaries.filter(x=>x.state.certificate).length?`<div class="dash-ranked dash-scroll">${summaries.filter(x=>x.state.certificate).map(x=>`
              <button type="button" class="dash-ranked-row dash-cert-row" data-open-course="${esc(x.course.id)}">
                <span class="dash-ranked-name">🎓 ${esc(x.course.titleAr)}</span>
                <strong>${x.state.certificate.score}٪</strong>
              </button>`).join('')}</div>`
            : '<p class="muted">لا شهادات بعد؛ أكمل كورسًا واجتز امتحانه النهائي لتظهر شهادتك هنا.</p>'}
          </section>
          <section class="dash-panel dash-card-center" aria-label="متوسط النتائج">
            <h3>متوسط النتائج</h3>
            <p class="dash-big-number">${quizAverage===null?'—':quizAverage+'٪'}</p>
            <p class="muted">${quizAverage===null?'اجتز أول اختبار درس لتظهر نتيجتك هنا.':`متوسط آخر نتيجة في ${quizScores.length} ${quizScores.length===1?'اختبار درس':'اختبارات دروس'}`}</p>
          </section>
          <button type="button" class="dash-panel dash-card-center dash-card-btn" data-stat-filter="all" aria-label="الكورسات المتاحة">
            <h3>الكورسات المتاحة</h3>
            <p class="dash-big-number">${courses.length}</p>
            <p class="muted">كورسًا مسجلًا بشهادة — اضغط لعرضها كلها</p>
          </button>
          <section class="dash-panel dash-card-progress" aria-label="تقدمي في كل كورس">
            <h3>تقدمي في كل كورس</h3>
            ${ranked.length?`<div class="dash-ranked dash-scroll">${ranked.map(x=>`
              <button type="button" class="dash-ranked-row" data-open-course="${esc(x.course.id)}">
                <span class="dash-ranked-name">${esc(x.course.titleAr)}</span>
                <span class="rc-progress"><span style="width:${x.progress.percent}%"></span></span>
                <strong>${x.progress.percent}٪</strong>
              </button>`).join('')}</div>`
            : '<p class="muted">لم تبدأ أي كورس بعد؛ اختر كورسًا من الأسفل وابدأ أول درس.</p>'}
          </section>
          <section class="dash-panel dash-card-nearest" aria-label="أقرب شهادة">
            <h3>أقرب شهادة</h3>
            ${nearest&&nearest.progress.percent>0?`
              <p class="dash-panel-main">${esc(nearest.course.titleAr)}</p>
              <p class="muted">${nearestRemaining===0
                ? 'أنجزت كل دروسه — باقي الامتحان النهائي فقط.'
                : `باقي لك ${nearestRemaining} ${nearestRemaining===1?'درس':'دروس'} ثم الامتحان النهائي.`}</p>
              <button class="btn" type="button" data-open-course="${esc(nearest.course.id)}">${nearestRemaining===0?'افتح الامتحان النهائي':'أكمل هذا الكورس'}</button>`
            : certificates===courses.length&&courses.length
              ? '<p class="muted">أنجزت شهادات كل الكورسات المتاحة. أحسنت!</p>'
              : '<p class="muted">ابدأ أول درس في أي كورس، وسيظهر هنا أقرب كورس لشهادتك الأولى.</p>'}
          </section>
        </div>
        <div class="dashboard-panels dashboard-hub" id="rc-hub"></div>
        <div class="dashboard-panels dashboard-panels-1">
          <section class="dash-panel" aria-label="لوحة الأوائل">
            <h3>لوحة الأوائل</h3>
            <p class="muted">كل الحاصلين على شهادات بنتيجة الامتحان النهائي، أو ترتيب الطلاب بالنقاط والسلسلة. تظهر الأسماء الأولى فقط.</p>
            <div class="leaderboard-tabs" role="group" aria-label="نوع لوحة الأوائل">
              <button type="button" class="filter-chip active" data-lb-tab="certs" aria-pressed="true">الشهادات</button>
              <button type="button" class="filter-chip" data-lb-tab="points" aria-pressed="false">النقاط والسلسلة 🔥</button>
            </div>
            <label class="leaderboard-picker"><span class="sr-only">اختر الكورس</span>
              <select id="rc-leaderboard-course"><option value="">كل الكورسات</option>${courses.map(c=>`<option value="${esc(c.id)}">${esc(c.titleAr)}</option>`).join('')}</select>
            </label>
            <div id="rc-leaderboard"><p class="muted">جارٍ تحميل لوحة الأوائل…</p></div>
          </section>
        </div>
        <div class="section-title dashboard-title"><h2>الكورسات المتاحة لي</h2></div>
        <div class="dashboard-tools">
          <div class="dashboard-filters" role="group" aria-label="تصفية الكورسات حسب الحالة">
            ${filters.map(([key,label])=>`<button type="button" class="filter-chip${dashFilter===key?' active':''}" data-dash-filter="${key}" aria-pressed="${dashFilter===key}">${label} <span class="filter-count">${counts[key]}</span></button>`).join('')}
          </div>
          <label class="dashboard-search"><span class="sr-only">ابحث باسم الكورس</span><input type="search" id="rc-course-search" placeholder="ابحث باسم الكورس…" value="${esc(dashSearch)}" autocomplete="off"></label>
        </div>
        ${summaries.length?`<div class="course-cards">${summaries.map(({course:c,state:st,progress:p,status,category})=>`
          <article class="course-card recorded-card" data-track="${courseIcon(c).track}" data-category="${category}" data-search="${esc((c.titleAr+' '+c.title).toLowerCase())}">
            <div class="recorded-banner" aria-hidden="true"><span class="recorded-icon">${courseIcon(c).svg}</span><span class="recorded-brand">NGD</span></div>
            <div class="recorded-body">
              <h3>${esc(c.titleAr)}</h3>
              <ul class="recorded-badges"><li>${p.total} دروس</li><li>${durationLabel(c)}</li><li class="recorded-cert">امتحان وشهادة</li><li>${esc(status)}</li></ul>
              <div class="rc-progress" role="progressbar" aria-valuenow="${p.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم كورس ${esc(c.titleAr)} ${p.percent}٪"><div style="width:${p.percent}%"></div></div>
              <p class="rc-progress-label">${p.done} من ${p.total} دروس مجتازة باختباراتها · ${p.percent}٪</p>
              <button class="btn recorded-open" type="button" data-open-course="${esc(c.id)}">${st.certificate?'فتح الكورس والشهادة':p.done||status==='قيد التقدم'?'متابعة الكورس':'فتح الكورس'}</button>
            </div>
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
    hubData={summaries,certificates,quizAverage,continueWith,nearest};
    applyDashFilter();
    renderHub();
    loadLeaderboard();
  }
  async function loadLeaderboard(){
    const box=document.getElementById('rc-leaderboard');
    const sel=document.getElementById('rc-leaderboard-course');
    if(!box||!sel)return;
    let tab='certs';
    const en=()=>hubLang()==='en';
    const showCerts=async()=>{
      box.innerHTML=`<p class="muted">${en()?'Loading the leaderboard…':'جارٍ تحميل لوحة الأوائل…'}</p>`;
      try{
        let q=db.from('ngd_leaderboard')
          .select('course_id,display_name,score,issued_at')
          .order('score',{ascending:false}).order('issued_at',{ascending:true}).limit(200);
        if(sel.value) q=q.eq('course_id',sel.value);
        const {data,error}=await q;
        if(error)throw error;
        box.innerHTML=data&&data.length
          ? `<ol class="leaderboard-list">${data.map((r,i)=>{const c=courses.find(x=>x.id===r.course_id);return `<li><span>${i+1}. ${esc(r.display_name||'طالب')}${!sel.value&&c?` <small class="muted">· ${esc(c.titleAr)}</small>`:''}</span><strong>${r.score}٪</strong></li>`}).join('')}</ol>`
          : `<p class="muted">${en()?'No registered certificates yet.':'لا شهادات مسجلة بعد.'}</p>`;
      }catch(_){
        box.innerHTML=`<p class="muted">${en()?'The leaderboard will appear once results are saved and the first certificates are issued.':'ستظهر لوحة الأوائل بعد تفعيل حفظ النتائج في قاعدة البيانات وإصدار أول الشهادات.'}</p>`;
      }
    };
    const showPoints=async()=>{
      const mine=computeRewards();
      const myLine=`<p class="leaderboard-mine">${en()?'My points':'نقاطي'}: <strong>⭐ ${mine.points}</strong> · ${en()?'My streak':'سلسلتي'}: <strong>🔥 ${mine.streak} ${en()?'days':'يوم'}</strong></p>`;
      box.innerHTML=myLine+`<p class="muted">${en()?'Loading the points ranking…':'جارٍ تحميل ترتيب النقاط…'}</p>`;
      try{
        const {data,error}=await db.from('ngd_points_leaderboard')
          .select('display_name,points,streak_days,is_me')
          .order('points',{ascending:false}).order('streak_days',{ascending:false}).limit(200);
        if(error)throw error;
        if(!data||!data.length){
          box.innerHTML=myLine+`<p class="muted">${en()?'No points yet — pass a lesson quiz to appear here.':'لا نقاط بعد — عدِّ اختبار درس لتظهر هنا.'}</p>`;
          return;
        }
        const myRank=data.findIndex(r=>r.is_me);
        box.innerHTML=myLine
          +(myRank>=0?`<p class="muted">${en()?'My rank':'ترتيبي'}: <strong>${myRank+1}</strong> ${en()?'of':'من'} ${data.length}</p>`:'')
          +`<ol class="leaderboard-list">${data.map((r,i)=>`<li class="${r.is_me?'leaderboard-me':''}"><span>${i+1}. ${esc(r.display_name||'طالب')}${r.is_me?` <small>(${en()?'you':'أنت'})</small>`:''} <small class="muted">🔥 ${r.streak_days||0}</small></span><strong>⭐ ${r.points}</strong></li>`).join('')}</ol>`;
      }catch(_){
        // عرض ترتيب النقاط بين الطلاب يُفعَّل بملف SQL مرة واحدة في Supabase؛
        // حتى ذلك الحين نقاط الطالب وسلسلته ظاهرتان من بياناته الموثقة.
        box.innerHTML=myLine+`<p class="muted">${en()?'The points ranking across students will appear here soon. Your points and streak above are already counted from your real activity.':'ترتيب النقاط بين الطلاب هيظهر هنا قريبًا. نقاطك وسلسلتك فوق محسوبتان فعلًا من نشاطك الحقيقي.'}</p>`;
      }
    };
    const show=()=>tab==='points'?showPoints():showCerts();
    document.querySelectorAll('[data-lb-tab]').forEach(b=>b.onclick=()=>{
      tab=b.dataset.lbTab;
      document.querySelectorAll('[data-lb-tab]').forEach(x=>{
        const active=x.dataset.lbTab===tab;
        x.classList.toggle('active',active); x.setAttribute('aria-pressed',String(active));
      });
      sel.closest('.leaderboard-picker').style.display=tab==='points'?'none':'';
      show();
    });
    sel.onchange=show; show();
  }
  function renderCourse(){
    const p=courseProgress();
    mount.innerHTML=`
      <section class="course-page" aria-label="${esc(course.titleAr)}">
        <button class="btn secondary back-btn" type="button" id="rc-back">→ الرجوع إلى كورساتي</button>
        <div class="section-title course-head"><h2>${esc(course.titleAr)}<span class="course-en" dir="ltr">${esc(course.title)}</span></h2></div>
        ${notice?`<p class="status success rc-notice" role="status">${esc(notice)}</p>`:''}
        <section class="card recorded-course">
          <div class="rc-progress" role="progressbar" aria-valuenow="${p.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="نسبة إكمال الكورس"><div style="width:${p.percent}%"></div></div>
          <p class="rc-progress-label">أنجزت ${p.done} من ${p.total} دروس باختباراتها · ${p.percent}٪</p>
          <p class="muted small">خطوات كل درس: شاهد 90٪ على الأقل من المحاضرة، ثم اجتز اختباره القصير (5 أسئلة، والنجاح من 60٪، والإعادة متاحة) ليُفتح الدرس التالي. تقدمك وشهاداتك محفوظة على حسابك وتُسترجع عند دخولك من أي جهاز، والمشاهدة تُحسب بزمن التشغيل الفعلي فالسحب للأمام لا يحتسب.</p>
          <div class="rc-lessons">${course.lessons.map((l,i)=>{const s=lessonState(l.id);const watchedPct=watchedPercent(l);const unlocked=lessonUnlocked(i);const status=quizPassed(l)?'اجتزت اختبار الدرس':watched(l)?'شاهدت الدرس — اختبار الدرس مفتوح':watchedPct?'قيد المشاهدة':unlocked?'لم يبدأ':'مقفل حتى اجتياز الدرس السابق';return `<div class="rc-lesson ${quizPassed(l)?'done':''} ${unlocked?'':'locked'}"><div class="rc-lesson-main"><strong>الدرس ${i+1}: ${esc(l.title)}</strong><div class="rc-lesson-meta">المدة ${fmt(l.durationSeconds)} · شاهدت ${watchedPct}٪${s.quizScore!=null?` · آخر نتيجة في اختبار الدرس: ${s.quizScore}٪`:''}</div><span class="rc-lesson-status">${status}</span></div><div class="lesson-actions">${unlocked?`<button class="btn ${watched(l)?'secondary':''}" data-lesson="${l.id}">${watched(l)?'إعادة المشاهدة':watchedPct?'متابعة الدرس':'تشغيل الدرس'}</button>`:`<button class="btn secondary" disabled aria-disabled="true">مقفل</button>`}${watched(l)&&!quizPassed(l)?`<button class="btn" data-quiz="${l.id}">بدء اختبار الدرس</button>`:''}${quizPassed(l)?`<button class="btn secondary" data-quiz="${l.id}">إعادة اختبار الدرس</button>`:''}</div></div>`}).join('')}</div>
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
    if(state.certificate?.localOnly) return `<p class="status">شهادتك الحالية محفوظة على جهازك فقط وغير مسجلة في قاعدة بيانات الأكاديمية، فلن تظهر في لوحة الأوائل. أعد الامتحان النهائي مرة واحدة لتسجيلها رسميًا برقم تحقق.</p><button class="btn" id="rc-start-exam">إعادة الامتحان النهائي لتسجيل الشهادة</button>`;
    if(state.certificate) return `<p class="status success">لقد اجتزت الامتحان النهائي بنتيجة ${state.certificate.score}٪. شهادتك جاهزة في القسم التالي.</p>`;
    if(!allDone()) return `<button class="btn" disabled aria-disabled="true">الامتحان مقفل حتى اجتياز اختبارات جميع الدروس</button>`;
    const left=course.maxAttempts-(state.attempts||0);
    if(left<=0) return `<p class="status error">انتهت محاولات الامتحان. تواصل مع إدارة الأكاديمية.</p>`;
    return `<button class="btn" id="rc-start-exam">بدء الامتحان النهائي</button> <span class="muted small">المحاولات المتبقية: ${left}</span>${state.lastScore!=null?`<p class="muted">آخر نتيجة حصلت عليها: ${state.lastScore}٪</p>`:''}`;
  }
  let lastPos=null,lastTickAt=null;
  function play(lesson){
    currentLesson=lesson; lastPos=null; lastTickAt=null;
    const wrap=document.getElementById('rc-player-wrap');
    wrap.className='rc-player-wrap'; wrap.innerHTML=`<h3>${esc(lesson.title)}</h3><div id="rc-player" class="rc-player"></div><p class="muted small rc-watch-status" id="rc-watch-status">جارٍ تجهيز مشغل الفيديو…</p>`;
    const create=()=>{player=new YT.Player('rc-player',{videoId:lesson.youtubeId,playerVars:{rel:0,modestbranding:1,start:Math.floor(lessonState(lesson.id).max||0)},events:{onReady:()=>{document.getElementById('rc-watch-status').textContent='شغّل الفيديو؛ تُحسب مشاهدتك بزمن التشغيل الفعلي وتُحفظ تلقائيًا.';clearInterval(timer);timer=setInterval(track,1000)},onStateChange:e=>{lastPos=null;lastTickAt=null;if(e.data===YT.PlayerState.ENDED)track(true)}}})};
    if(window.YT?.Player) create(); else {const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc);window.onYouTubeIframeAPIReady=create}
    wrap.scrollIntoView({behavior:'smooth'});
  }
  function track(ended=false){
    if(!player?.getCurrentTime||!currentLesson)return;
    const now=Date.now();
    const pos=ended?currentLesson.durationSeconds:player.getCurrentTime();
    const playing=ended||(player.getPlayerState&&player.getPlayerState()===1);
    const rate=(player.getPlaybackRate&&player.getPlaybackRate())||1;
    const s=lessonState(currentLesson.id);
    if(playing&&lastPos!==null&&lastTickAt!==null){
      const elapsed=(now-lastTickAt)/1000, delta=pos-lastPos;
      // مقطع حقيقي فقط: تقدم صغير متناسب مع زمن التشغيل وسرعته.
      // السحب للأمام (قفزة كبيرة) أو الرجوع لا يضيف مشاهدة.
      if(delta>0&&delta<=elapsed*rate+1.5)addRange(s,lastPos,pos);
    }
    lastPos=pos; lastTickAt=now;
    s.max=Math.max(s.max||0,pos);
    const wasWatched=Boolean(s.completed||s.watched);
    if(coveredSeconds(s)/currentLesson.durationSeconds>=.9){s.completed=true;s.watched=true}
    save();
    const el=document.getElementById('rc-watch-status');
    if(el)el.textContent=(s.completed||s.watched)?'اكتملت مشاهدة الدرس، وأصبح اختباره متاحًا في قائمة الدروس.':`شاهدت فعليًا ${watchedPercent(currentLesson)}٪ من الدرس — يُفتح الاختبار عند مشاهدة 90٪ فعليًا، والسحب للأمام لا يحتسب.`;
    if(!wasWatched && s.watched && view==='course'){recordActivity();render();}
  }
  function renderLessonQuiz(lesson){
    const quiz=lesson.quiz; if(!quiz)return;
    const area=document.getElementById('rc-quiz-area');
    area.innerHTML=`<section class="lesson-quiz"><h3>اختبار ${esc(lesson.title)}</h3><p class="muted">خمسة أسئلة من محتوى الدرس، والنجاح من ${quiz.passPercent}٪ (3 إجابات صحيحة من 5). يمكنك إعادة المحاولة دون حد أقصى.</p><form id="rc-lesson-quiz-form">${quiz.questions.map((q,i)=>questionHtml(q,i)).join('')}<button class="btn rc-exam-submit">تسليم اختبار الدرس</button></form><div id="rc-lesson-quiz-result"></div></section>`;
    area.scrollIntoView({behavior:'smooth'});
    document.getElementById('rc-lesson-quiz-form').onsubmit=async e=>{
      e.preventDefault();
      const btn=e.target.querySelector('button[type="submit"],button:not([type])');
      if(btn)btn.disabled=true;
      const myAnswers=answersOf(e.target,quiz.questions);
      const server=await serverGrade('grade_lesson_quiz',{p_course_id:course.id,p_lesson_id:lesson.id,p_answers:myAnswers});
      if(btn)btn.disabled=false;
      if(!server||typeof server.score!=='number'){
        document.getElementById('rc-lesson-quiz-result').innerHTML=`<p class="status error" role="alert">${SERVER_ERROR}</p>`;
        return;
      }
      const score=server.score;
      const correct=typeof server.correct==='number'?server.correct:Math.round(score/100*quiz.questions.length);
      const s=lessonState(lesson.id); s.quizAttempts=(s.quizAttempts||0)+1; s.quizScore=score;
      const firstPass=score>=quiz.passPercent&&!s.quizPassed;
      if(score>=quiz.passPercent)s.quizPassed=true;
      save();
      recordActivity();
      if(serverAttempts)serverAttempts.push({course_id:course.id,scope:'lesson',lesson_id:lesson.id,score,passed:score>=quiz.passPercent,created_at:new Date().toISOString()});
      if(score>=quiz.passPercent){
        const r=computeRewards();
        notice=`أحسنت، اجتزت اختبار «${lesson.title}» بنتيجة ${score}٪.${firstPass?' +10 نقاط ⭐':''} سلسلتك ${r.streak} يوم 🔥 ونقاطك ${r.points}.`;
        const detailsHtml=mistakesHtml(lesson,myAnswers,server.details);
        render();
        if(detailsHtml){const area=document.getElementById('rc-quiz-area');if(area)area.innerHTML=detailsHtml;}
      }
      else document.getElementById('rc-lesson-quiz-result').innerHTML=`<p class="status error">نتيجتك ${score}٪ (${correct} من 5)، وهي أقل من حد النجاح. راجع الدرس ثم حاول مرة أخرى — الإعادة متاحة.</p>`;
    };
  }
  function shuffled(a){return a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
  function renderExam(){
    const qs=shuffled(course.exam.questions);
    document.getElementById('rc-exam-area').innerHTML=`<p class="muted">أجب عن جميع الأسئلة ثم اضغط «تسليم الامتحان». ترتيب الأسئلة عشوائي في كل محاولة.</p><form id="rc-exam-form">${qs.map((q,i)=>questionHtml(q,i)).join('')}<button class="btn rc-exam-submit">تسليم الامتحان</button></form><div id="rc-exam-result"></div>`;
    document.getElementById('rc-exam-form').onsubmit=async e=>{
      e.preventDefault();
      const btn=e.target.querySelector('button[type="submit"],button:not([type])');
      if(btn)btn.disabled=true;
      const server=await serverGrade('grade_final_exam',{p_course_id:course.id,p_answers:{...answersOf(e.target,course.exam.questions),_course_title:course.title}});
      if(btn)btn.disabled=false;
      const passed=server&&typeof server.score==='number'&&server.score>=course.passPercent;
      if(!server||typeof server.score!=='number'||(passed&&!server.serial)){
        document.getElementById('rc-exam-result').innerHTML=`<p class="status error" role="alert">${SERVER_ERROR}</p>`;
        return;
      }
      const score=server.score;
      state.attempts=(state.attempts||0)+1; state.lastScore=score;
      const newlyEarned=passed&&(!state.certificate||state.certificate.localOnly);
      if(passed){
        const date=server.issued_at?String(server.issued_at).slice(0,10):new Date().toISOString().slice(0,10);
        state.certificate={name:profileName||user.email,course:course.title,date,score,serial:server.serial};
      }
      notice=state.certificate?`مبارك، اجتزت الامتحان النهائي بنتيجة ${score}٪. شهادتك جاهزة للتنزيل بالأسفل.`:`نتيجتك في هذه المحاولة ${score}٪، وهي أقل من حد النجاح ${course.passPercent}٪. راجع الدروس ثم حاول مرة أخرى.`;
      save(); recordActivity();
      if(serverAttempts)serverAttempts.push({course_id:course.id,scope:'final',lesson_id:null,score,passed,created_at:new Date().toISOString()});
      if(passed&&serverCerts&&!serverCerts.some(c=>c.course_id===course.id))
        serverCerts.push({course_id:course.id,score,issued_at:new Date().toISOString()});
      if(passed){const r=computeRewards();notice+=` +50 نقطة ⭐ سلسلتك ${r.streak} يوم 🔥 ونقاطك ${r.points}.`;}
      render();
      if(newlyEarned) celebrateCertificate();
    };
  }
  function questionHtml(q,i){
    // خلط ترتيب الاختيارات عند العرض؛ القيمة تبقى المؤشر الأصلي فيبقى التصحيح الخادمي صحيحًا.
    const opts=shuffled(q.options.map((o,j)=>({o,j})));
    return `<fieldset class="rc-exam-q"><legend>السؤال ${i+1}: ${esc(q.text)}</legend>${opts.map(({o,j})=>`<label class="rc-option"><input type="radio" name="${q.id}" value="${j}" required><span>${esc(o)}</span></label>`).join('')}</fieldset>`;
  }
  function mistakesHtml(lesson,answers,details){
    if(!Array.isArray(details))return '';
    const wrong=details.filter(d=>d&&d.is_correct===false);
    if(!wrong.length)return '<p class="status success">إجاباتك كلها صحيحة في هذا الاختبار.</p>';
    const byId={}; lesson.quiz.questions.forEach(q=>byId[q.id]=q);
    return `<section class="rc-mistakes" aria-label="مواضع الخطأ"><h4>راجع مواضع خطئك</h4>${wrong.map(d=>{const q=byId[d.question_id];if(!q)return '';
      const your=q.options[d.your_index], right=q.options[d.correct_index];
      return `<div class="rc-mistake"><p><strong>${esc(q.text)}</strong></p><p>إجابتك: ${esc(your??'—')}</p><p>الإجابة الصحيحة: ${esc(right??'—')}</p></div>`}).join('')}</section>`;
  }
  function verifyUrl(c){const u=new URL('certificate-verify.html',location.href);u.searchParams.set('serial',c.serial);return u.href}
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
      <p class="muted small certificate-note">هذه شهادة إتمام من NGD Academy، ولا تعني اعتمادًا رسميًا من جهة خارجية. رمز QR في الشهادة يفتح صفحة التحقق.</p>
    </section>`;
  }
  // مولّد الشهادة وQR (~74KB) يُحمّلان عند الحاجة فقط (عند إتمام كورس)،
  // لا مع أول فتح للبوابة.
  let certLibsPromise=null;
  function loadCertLibs(){
    if(window.NGD_CERTIFICATE) return Promise.resolve(true);
    if(!certLibsPromise){
      const load=src=>new Promise((resolve,reject)=>{
        const el=document.createElement('script'); el.src=src;
        el.onload=resolve; el.onerror=reject; document.head.appendChild(el);
      });
      certLibsPromise=load('assets/qrcode.min.js')
        .then(()=>load('assets/certificate.js'))
        .then(()=>Boolean(window.NGD_CERTIFICATE))
        .catch(()=>{certLibsPromise=null;return false;});
    }
    return certLibsPromise;
  }
  async function initCertificate(){
    const status=document.getElementById('rc-cert-status');
    const setBusy=(busy,msg)=>{['rc-download-pdf','rc-download-png'].forEach(id=>{const b=document.getElementById(id);if(b)b.disabled=busy});if(status)status.textContent=msg||''};
    const download=async kind=>{
      if(!(await loadCertLibs())){setBusy(false,'تعذر تحميل مولّد الشهادة. حدّث الصفحة وحاول مرة أخرى.');return}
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
      if(!(await loadCertLibs())) throw new Error('cert libs unavailable');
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

  // استرجاع التقدم والشهادات من الخادم ودمجها مع المحلي: تغيير الجهاز أو
  // مسح المتصفح لا يضيع اجتياز الدروس أو المحاولات أو الشهادات.
  async function restoreFromServer(){
    try{
      const [attRes,certRes]=await Promise.all([
        db.from('ngd_exam_attempts').select('course_id,scope,lesson_id,score,passed,created_at').order('created_at',{ascending:true}),
        db.from('ngd_certificates').select('serial,course_id,course_title,student_name,score,issued_at')
      ]);
      const attempts=attRes.data||[], certs=certRes.data||[];
      if(!attRes.error&&!certRes.error){serverAttempts=attempts;serverCerts=certs;}
      for(const c of courses){
        const st=stateFor(c); let changed=false;
        const mine=attempts.filter(a=>a.course_id===c.id);
        for(const a of mine){
          if(a.scope==='lesson'&&a.lesson_id){
            st.lessons||={}; const ls=st.lessons[a.lesson_id]||(st.lessons[a.lesson_id]={max:0,completed:false,ranges:[]});
            ls.quizAttempts=Math.max(ls.quizAttempts||0,mine.filter(x=>x.scope==='lesson'&&x.lesson_id===a.lesson_id).length);
            ls.quizScore=a.score; ls.watched=true; ls.completed=true; // محاولة مسجلة تعني أن الدرس شُوهِد
            // الأحدث أخيرًا بسبب الترتيب التصاعدي
            if(a.passed){ls.quizPassed=true;ls.watched=true;ls.completed=true;}
            changed=true;
          }
        }
        const finals=mine.filter(a=>a.scope==='final');
        if(finals.length){
          st.attempts=Math.max(st.attempts||0,finals.length);
          st.lastScore=finals[finals.length-1].score;
          changed=true;
        }
        const cert=certs.find(x=>x.course_id===c.id);
        // شهادة محلية فقط (أُصدرت قبل التصحيح الخادمي): غير مسجلة في
        // ngd_certificates فلا تظهر في لوحة الأوائل ولا تُتحقق برقمها.
        // تُعلَّم هنا ليُعرض على الطالب إعادة الامتحان النهائي لتسجيلها خادميًا.
        if(!cert && st.certificate && !st.certificate.localOnly){st.certificate.localOnly=true;changed=true;}
        if(cert){
          st.certificate={name:cert.student_name||profileName||user.email,course:cert.course_title||c.title,
            date:String(cert.issued_at||'').slice(0,10),score:cert.score,serial:cert.serial};
          // الشهادة تعني اجتياز كل الدروس والنهائي خادميًا.
          c.lessons.forEach(l=>{st.lessons||={};const ls=st.lessons[l.id]||(st.lessons[l.id]={max:0,completed:false,ranges:[]});
            ls.quizPassed=true;ls.watched=true;ls.completed=true;});
          changed=true;
        }
        if(changed){try{localStorage.setItem(keyFor(c),JSON.stringify(st))}catch(_){}}
      }
    }catch(_){/* الخادم غير متاح: نكمل بالتقدم المحلي دون كسر الصفحة */}
  }
  document.addEventListener('ngd:announcements', ()=>renderHub());
  new MutationObserver(()=>renderHub()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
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
    await restoreFromServer();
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
