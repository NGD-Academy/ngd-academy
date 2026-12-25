/* NGD Academy — ATS CV builder on the student dashboard.
   Ready-made phrasing by field (pick & edit, never write from scratch),
   ATS score, keyword matching against a pasted job ad, live preview,
   PDF download (print), academy certificates added automatically.
   Data stays on the student's device (localStorage), like the planner. */
(() => {
  const app = document.getElementById('cv-app');
  if (!app || !window.NGDPortal?.client) return;
  const db = NGDPortal.client, esc = NGDPortal.esc;
  let lang = 'ar';
  try { lang = localStorage.getItem('ngd-lang') === 'en' ? 'en' : 'ar'; } catch (_) {}
  const en = () => lang === 'en';
  const t = (ar, enTxt) => en() ? enTxt : ar;
  /* CV language is independent of the tool UI language */
  const cvEn = () => (state && state.cvLang ? state.cvLang : lang) === 'en';
  let profileNames = { ar: '', en: '' };

  /* ===== Ready-made phrasing by field ===== */
  const FIELDS = {
    general: { ar: 'عام / بداية مهنية', en: 'General / early career',
      titles: ['Fresh Graduate', 'Junior Specialist', 'Trainee'],
      titlesAr: ['خريج حديث', 'أخصائي مبتدئ', 'متدرب'],
      summaries: {
        ar: ['خريج حديث منظم وسريع التعلم، أجيد إدارة الوقت والعمل ضمن فريق، وأبحث عن فرصة بداية مهنية أطبّق فيها مهاراتي وأطوّرها بشكل مستمر.',
             'شخص ملتزم ودقيق في متابعة المهام والمواعيد، أطوّر مهاراتي باستمرار من خلال تدريب عملي وكورسات معتمدة، وأحرص على جودة العمل وإنجازه في وقته.'],
        en: ['Organized, fast-learning fresh graduate with strong time-management and teamwork skills, seeking an entry-level role where I can apply my skills and keep developing them.',
             'Committed and detail-oriented professional who follows tasks through to completion, continuously building skills through hands-on training and certified courses.'] },
      bullets: {
        ar: ['نظّمت المهام اليومية وتابعت تنفيذها حتى الإنجاز مع الالتزام بالمواعيد', 'تعاونت مع فريق العمل لإنجاز مهام مشتركة وتحقيق الأهداف المطلوبة في مواعيدها', 'استخدمت Excel والأدوات الرقمية لتنظيم البيانات ومتابعة التقدم وإعداد تقارير بسيطة'],
        en: ['Organized daily tasks and followed them through to completion, meeting deadlines consistently', 'Collaborated with team members to deliver shared tasks and meet agreed goals on schedule', 'Used Excel and digital tools to organize data, track progress and prepare simple reports'] },
      skills: ['Microsoft Excel', 'Microsoft Word', 'Time Management', 'Teamwork', 'Communication', 'Problem Solving', 'Data Entry', 'Email Writing'] },
    programming: { ar: 'برمجة وتطوير ويب', en: 'Programming & web development',
      titles: ['Junior Web Developer', 'Front-End Developer', 'Software Developer Trainee'],
      titlesAr: ['مطوّر ويب مبتدئ', 'مطوّر واجهات أمامية', 'متدرب تطوير برمجيات'],
      summaries: {
        ar: ['مطوّر واجهات أمامية أبني صفحات ويب متجاوبة وسريعة باستخدام HTML وCSS وJavaScript، مع اهتمام بتجربة المستخدم ونظافة الكود وقابليته للتطوير.',
             'مهتم بتطوير البرمجيات وحل المشكلات بالكود، أجيد أساسيات البرمجة وبناء واجهات استخدام نظيفة وسريعة.'],
        en: ['Front-end developer building responsive, fast web pages with HTML, CSS and JavaScript, with attention to user experience and clean, maintainable code.',
             'Passionate about software development and solving problems with code, with solid programming fundamentals and clean, fast user interfaces.'] },
      bullets: {
        ar: ['بنيت صفحات ويب متجاوبة تعمل بكفاءة على الموبايل والتابلت والكمبيوتر', 'حوّلت تصميمات جاهزة إلى كود HTML وCSS نظيف ومنظم', 'استخدمت Git لإدارة نسخ المشروع ومتابعة التعديلات'],
        en: ['Built responsive web pages that work smoothly on mobile, tablet and desktop', 'Turned ready designs into clean, organized HTML and CSS code', 'Used Git for version control and tracking project changes'] },
      skills: ['HTML', 'CSS', 'JavaScript', 'Git', 'GitHub', 'Responsive Design', 'Python', 'Problem Solving', 'REST API', 'VS Code'] },
    design: { ar: 'تصميم وجرافيك', en: 'Design & graphics',
      titles: ['Junior Graphic Designer', 'Social Media Designer', 'AI Design Specialist'],
      titlesAr: ['مصمم جرافيك مبتدئ', 'مصمم سوشيال ميديا', 'أخصائي تصميم بالذكاء الاصطناعي'],
      summaries: {
        ar: ['مصمم جرافيك أبتكر تصميمات سوشيال ميديا جذابة ومتسقة مع الهوية البصرية، باستخدام أدوات التصميم الحديثة والذكاء الاصطناعي لتسريع التنفيذ دون التأثير على الجودة.',
             'مصمم مبدع سريع التنفيذ، أحوّل الأفكار إلى تصميمات واضحة تخدم هدف التسويق وتلفت انتباه الجمهور.'],
        en: ['Graphic designer creating eye-catching, on-brand social media designs with modern design and AI tools, delivering fast without compromising quality.',
             'Creative, fast designer turning ideas into clear designs that serve marketing goals and capture audience attention.'] },
      bullets: {
        ar: ['صمّمت منشورات سوشيال ميديا بهوية بصرية موحدة', 'استخدمت أدوات ذكاء اصطناعي لتوليد أفكار وتصميمات أسرع', 'عدّلت التصميمات بناءً على ملاحظات العميل حتى الاعتماد النهائي'],
        en: ['Designed social media posts with a unified visual identity', 'Used AI tools to generate ideas and designs faster', 'Revised designs based on client feedback until final approval'] },
      skills: ['Photoshop', 'Illustrator', 'Canva', 'AI Design Tools', 'Social Media Design', 'Branding', 'Color Theory', 'Typography'] },
    marketing: { ar: 'تسويق وكتابة محتوى', en: 'Marketing & content writing',
      titles: ['Content Writer', 'Social Media Specialist', 'Digital Marketing Trainee'],
      titlesAr: ['كاتب محتوى', 'أخصائي سوشيال ميديا', 'متدرب تسويق رقمي'],
      summaries: {
        ar: ['كاتب محتوى أكتب منشورات ومقالات تسويقية واضحة تجذب الجمهور المستهدف وتخدم أهداف العلامة التجارية، مع فهم عملي لأساسيات التسويق الرقمي وتحليل الأداء.',
             'متخصص سوشيال ميديا مبتدئ، أخطط للمحتوى وأكتبه وأتابع تفاعل الجمهور لتحسين النتائج باستمرار.'],
        en: ['Content writer creating clear marketing posts and articles that engage the target audience and serve brand goals, grounded in digital marketing and performance analysis.',
             'Junior social media specialist who plans and writes content and tracks audience engagement to continuously improve results.'] },
      bullets: {
        ar: ['كتبت محتوى سوشيال ميديا زاد تفاعل الجمهور مع الصفحة', 'أعددت خطة محتوى شهرية بأفكار متنوعة لكل منصة', 'حلّلت أداء المنشورات وعدّلت الأسلوب بناءً على النتائج'],
        en: ['Wrote social media content that increased audience engagement', 'Prepared a monthly content plan with varied ideas per platform', 'Analyzed post performance and adjusted style based on results'] },
      skills: ['Content Writing', 'Social Media Marketing', 'Copywriting', 'SEO Basics', 'Content Planning', 'Facebook Ads', 'Market Research', 'Storytelling'] },
    hr: { ar: 'موارد بشرية وإدارة', en: 'HR & administration',
      titles: ['HR Trainee', 'HR Coordinator', 'Administrative Assistant'],
      titlesAr: ['متدرب موارد بشرية', 'منسق موارد بشرية', 'مساعد إداري'],
      summaries: {
        ar: ['أخصائي موارد بشرية مبتدئ، أجيد التنظيم والتواصل ومتابعة ملفات الموظفين، وأطوّر مهاراتي في التوظيف والتدريب وإدارة شؤون الأفراد.',
             'شخص منظم ودقيق في الأعمال الإدارية، أتابع الملفات والمواعيد وأدعم فرق العمل لتحقيق أهدافها بكفاءة.'],
        en: ['Junior HR specialist, strong in organization, communication and employee-file follow-up, developing skills in recruitment, training and people operations.',
             'Organized and accurate in administrative work, tracking files and schedules and supporting teams to achieve their goals efficiently.'] },
      bullets: {
        ar: ['تابعت ملفات وبيانات منظمة وحافظت على تحديثها باستمرار', 'نسّقت مواعيد واجتماعات وتابعت تنفيذ القرارات', 'ساعدت في تنظيم فعاليات وتدريبات ومتابعة الحضور'],
        en: ['Tracked organized files and data and kept them continuously updated', 'Coordinated schedules and meetings and followed up on decisions', 'Helped organize events and trainings and track attendance'] },
      skills: ['Recruitment Basics', 'Microsoft Excel', 'Data Entry', 'Communication', 'Organization', 'Interview Scheduling', 'Team Coordination', 'Report Writing'] },
    business: { ar: 'أعمال ومهارات مهنية', en: 'Business & professional skills',
      titles: ['Business Development Trainee', 'Operations Assistant', 'Customer Support Specialist'],
      titlesAr: ['متدرب تطوير أعمال', 'مساعد عمليات', 'أخصائي دعم عملاء'],
      summaries: {
        ar: ['متخصص تطوير أعمال وخدمة عملاء مبتدئ، أجيد التواصل وحل المشكلات ومتابعة طلبات العملاء، وأبحث عن فرصة للنمو وتحقيق نتائج قابلة للقياس.',
             'شخص عملي منظم، أفهم أساسيات إدارة الأعمال والتسويق، وأركز على تحقيق نتائج قابلة للقياس.'],
        en: ['Junior business development and customer-service specialist, strong in communication, problem solving and customer follow-up, focused on measurable results.',
             'Practical and organized, with business management and marketing fundamentals, focused on measurable results.'] },
      bullets: {
        ar: ['تواصلت مع عملاء وتابعت طلباتهم حتى إتمامها بنجاح', 'ساعدت في تنظيم عمليات يومية وتقليل الأخطاء والتأخير', 'أعددت تقارير متابعة بسيطة لقياس الأداء والنتائج'],
        en: ['Communicated with customers and followed up on their requests to successful completion', 'Helped organize daily operations and reduce errors and delays', 'Prepared simple follow-up reports to measure performance and results'] },
      skills: ['Customer Service', 'Communication', 'Microsoft Excel', 'Sales Basics', 'Negotiation', 'Problem Solving', 'Time Management', 'Presentation Skills'] }
  };

  const STOP = new Set(('the and for with you your are will this that from need needs looking join seeking responsibilities qualifications preferred plus ideal candidate role job work working knowledge understanding familiarity proficiency including include includes related field degree bachelor university apply application opportunity position department company business clients customers services solutions support ensure ensure deliver drive help build develop design create manage maintain provide perform assist collaborate have has our their they them then than into about work team years year experience skills ability strong good excellent required requirements job role candidate including using use used day days per all any can who what when where which while within across plus etc able well must should would could may also more most other such only over under between through during before after each both few own same so too very just'.split(' '))
    .concat('في من إلى على أن إن ما لا لم لن هو هي كان كانت يكون تكون مع عن عند لدى بين غير كل أي هذا هذه ذلك تلك الذي التي الذين وهو وهي كما لقد قد يتم تم تكون يكون لديك لديه لديها نحن أنت أنتم خبرة سنوات سنة العمل فريق مهارات قدرة جيد ممتاز مطلوب وظيفة مرشح شامل استخدام يوم أيام'.split(' ')));
  const VERBS = /^(built|designed|wrote|organized|managed|developed|created|led|improved|increased|reduced|coordinated|prepared|analyzed|used|helped|tracked|communicated|directed|delivered|achieved|trained|launched|automated|cleaned|conducted|implemented|produced|supported|maintained|handled|resolved|planned|executed|supervised|generated|optimized|streamlined|بنيت|صمّمت|صممت|كتبت|نظّمت|نظمت|أدرت|طوّرت|طورت|أنشأت|قُدت|قدت|حسّنت|حسنت|زدت|قلّلت|قللت|نسّقت|نسقت|أعددت|حلّلت|حللت|استخدمت|ساعدت|تابعت|تواصلت|حوّلت|حوّلت|عدّلت|عدلت|تعاونت|حققت|قدمت|قدّمت|دربت|درّبت|أطلقت|نفذت|نفّذت|أشرفت|أنتجت|جهزت|راجعت|طورت)/i;

  let user = null, certs = [], state = null;

  const blank = () => ({
    cvLang: lang, field: 'general', name: '', title: '', email: '', phone: '', city: '',
    linkedin: '', github: '', portfolio: '', summary: '',
    experience: [{ role: '', company: '', period: '', bullets: '' }],
    education: [{ degree: '', school: '', period: '' }],
    skills: [], extraSkills: '', languages: '', extraCerts: '', jobAd: '', includeCerts: {}, uploadMeta: null
  });
  const key = () => `ngd-cv-${user.id}`;
  const save = () => { try { localStorage.setItem(key(), JSON.stringify(state)); } catch (_) {} };
  const splitTopLevel = (txt, seps = ',،;\n') => {
    const out = []; let depth = 0, cur = '';
    for (const ch of String(txt || '')) {
      if (ch === '(') depth++;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if (depth === 0 && seps.includes(ch)) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  const skillsList = () => {
    const seen = new Set(), out = [];
    [...state.skills, ...splitTopLevel(state.extraSkills)].forEach(x => {
      const v = String(x).replace(/\.+$/, '').trim(), k = v.toLowerCase();
      if (v && !seen.has(k)) { seen.add(k); out.push(v); }
    });
    return out;
  };
  const includedCerts = () => certs.filter(c => state.includeCerts[c.id] !== false);

  function cvText() {
    const L = cvEn(), parts = [state.name, state.title,
      [state.email, state.phone, state.city, state.linkedin, state.github, state.portfolio].filter(Boolean).join(' | ')];
    const sec = (ar, enTxt, body) => { if (body && String(body).trim()) parts.push('', L ? enTxt : ar, String(body).trim()); };
    sec('الملخص المهني', 'Professional Summary', state.summary);
    sec('الخبرة', 'Experience', state.experience.filter(e => e.role || e.company)
      .map(e => [`${e.role}${e.company ? ' — ' + e.company : ''}${e.period ? ' (' + e.period + ')' : ''}`,
        ...e.bullets.split('\n').map(b => b.trim()).filter(Boolean).map(b => '- ' + b)].join('\n')).join('\n'));
    sec('التعليم', 'Education', state.education.filter(e => e.degree || e.school)
      .map(e => `${e.degree}${e.school ? ' — ' + e.school : ''}${e.period ? ' (' + e.period + ')' : ''}`).join('\n'));
    sec('المهارات', 'Skills', skillsList().join(', '));
    sec('الشهادات', 'Certificates', [
      ...includedCerts().map(c => `${c.title} — NGD Academy${c.score ? ' · ' + c.score + '%' : ''}${c.date ? ' · ' + c.date : ''}${c.serial ? ' · ' + (L ? 'Verification' : 'رقم التحقق') + ': ' + c.serial : ''}`),
      ...String(state.extraCerts || '').split('\n').map(x => x.trim()).filter(Boolean)
    ].join('\n'));
    sec('اللغات', 'Languages', state.languages);
    return parts.filter(x => x !== undefined).join('\n').trim();
  }
  const norm = s => String(s || '').toLowerCase().replace(/[ً-ٰٟ]/g, '').replace(/[^a-z0-9؀-ۿ+#.]+/gi, ' ');
  function keywords(text) {
    const freq = {};
    norm(text).split(/\s+/).forEach(w => {
      w = w.replace(/^\.+|\.+$/g, '');
      if (w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w)) freq[w] = (freq[w] || 0) + 1;
    });
    return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 30).map(x => x[0]);
  }
  function matchInfo() {
    if (!state.jobAd.trim()) return null;
    const kws = keywords(state.jobAd);
    const cv = ' ' + norm(cvText()) + ' ';
    const matched = kws.filter(k => cv.includes(' ' + k + ' ') || cv.includes(k));
    const missing = kws.filter(k => !matched.includes(k));
    return { kws, matched, missing, pct: kws.length ? Math.round(matched.length / kws.length * 100) : 0 };
  }
  /* ===== Detailed evaluation (Enhancv-style checks, Jobscan-style match,
     Resume-Worded-style writing checks) ===== */
  const WEAK = /(responsible for|duties included|worked on|helped with|مسؤول عن|مسئول عن|قمت بـ|عملت على|ساعدت في)/i;
  const PRONOUN = /\b(I|my|me|we|our)\b|أنا|نحن/;
  function parsePeriodYears(period) {
    const txt = String(period || '');
    const years = [...txt.matchAll(/(19|20)\d{2}/g)].map(m => +m[0]);
    const now = /present|current|now|حتى الآن|الحالي|الآن/i.test(txt);
    if (!years.length) return null;
    return { start: years[0], end: now ? new Date().getFullYear() : (years[years.length - 1] || years[0]), now };
  }
  function evaluate() {
    const bullets = state.experience.flatMap(e => e.bullets.split('\n').map(x => x.trim()).filter(Boolean));
    const m = matchInfo();
    const words = cvText().split(/\s+/).filter(Boolean).length;
    const meta = state.uploadMeta || null;
    const periods = state.experience.map(e => parsePeriodYears(e.period)).filter(Boolean)
      .sort((a, b) => a.start - b.start);
    let maxGap = 0;
    for (let i = 1; i < periods.length; i++) maxGap = Math.max(maxGap, periods[i].start - periods[i - 1].end);
    const recent = periods.length ? Math.max(...periods.map(x => x.end)) : 0;
    const verbRatio = bullets.length ? bullets.filter(b => VERBS.test(b)).length / bullets.length : 0;
    const numRatio = bullets.length ? bullets.filter(b => /\d/.test(b)).length / bullets.length : 0;
    const avgBullet = bullets.length ? bullets.reduce((a, b) => a + b.split(/\s+/).length, 0) / bullets.length : 0;
    const weakCount = bullets.filter(b => WEAK.test(b)).length;
    const pronounCount = bullets.filter(b => PRONOUN.test(b)).length;
    const firstWords = bullets.map(b => norm(b).split(' ')[0]).filter(Boolean);
    const repeated = firstWords.filter((w, i) => firstWords.indexOf(w) !== i).length;
    const dateFormats = new Set(state.experience.map(e => e.period).filter(Boolean).map(x =>
      /\d{1,2}[\/-]\d{4}/.test(x) ? 'my' : /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)/i.test(x) ? 'month' : 'year'));
    const special = (cvText().match(/[★☆●◆■▲►✓✔✿❖]/g) || []).length;
    const C = (label, status, pts, max, fix, action) => ({ label, status, pts, max, fix, action });
    const ok = (cond, partial) => cond ? 'pass' : (partial ? 'warn' : 'fail');
    const cats = [
      { id: 'contact', label: t('بيانات التواصل', 'Contact details'), checks: [
        C(t('بريد إلكتروني صحيح', 'Valid email'), ok(/.+@.+\..+/.test(state.email)), /.+@.+\..+/.test(state.email) ? 3 : 0, 3,
          t('ضيف بريدًا مهنيًا بسيطًا باسمك.', 'Add a simple professional email with your name.'), { id: 'focus', target: 'email' }),
        C(t('رقم هاتف كامل', 'Complete phone number'), ok(state.phone.replace(/\D/g, '').length >= 10), state.phone.replace(/\D/g, '').length >= 10 ? 3 : 0, 3,
          t('ضيف رقم موبايل/واتساب كامل.', 'Add a full mobile/WhatsApp number.'), { id: 'focus', target: 'phone' }),
        C(t('رابط LinkedIn', 'LinkedIn link'), ok(/linkedin\.com/i.test(state.linkedin)), /linkedin\.com/i.test(state.linkedin) ? 3 : 0, 3,
          t('ضيف رابط لينكدإن، الشركات بتدور عليه.', 'Add your LinkedIn link; employers look for it.'), { id: 'focus', target: 'linkedin' }),
        C(t('المدينة / المحافظة', 'City / governorate'), ok(Boolean(state.city.trim())), state.city.trim() ? 2 : 0, 2,
          t('اكتب مدينتك بس، من غير عنوان تفصيلي.', 'Write your city only, no detailed address.'), { id: 'focus', target: 'city' }),
        C(t('رابط أعمال / GitHub', 'Portfolio / GitHub link'), ok(Boolean((state.portfolio || state.github).trim())), (state.portfolio || state.github).trim() ? 2 : 0, 2,
          t('ضيف رابط شغلك أو GitHub لو عندك.', 'Add a link to your work or GitHub if you have one.'), { id: 'focus', target: 'portfolio' }),
        C(t('الاسم والمسمى الوظيفي', 'Name and job title'), ok(Boolean(state.name.trim() && state.title.trim().length >= 3), Boolean(state.name.trim() || state.title.trim())),
          (state.name.trim() ? 1 : 0) + (state.title.trim().length >= 3 ? 1 : 0), 2,
          t('مسمى واضح مطابق للوظيفة المستهدفة.', 'A clear title matching the target job.'), { id: 'focus', target: 'title' })
      ]},
      { id: 'sections', label: t('الأقسام الأساسية', 'Core sections'), checks: [
        C(t('ملخص مهني', 'Professional summary'), ok(state.summary.trim().length >= 80, state.summary.trim().length >= 30),
          state.summary.trim().length >= 80 ? 4 : state.summary.trim().length >= 30 ? 2 : 0, 4,
          t('ملخص 2-3 سطور: مين أنت ومهارتك وهدفك.', 'A 2-3 line summary: who you are, your skill, your goal.'), { id: 'addSummary' }),
        C(t('قسم خبرة / تدريب', 'Experience / training section'), ok(state.experience.some(e => e.role.trim() && e.company.trim()), state.experience.some(e => e.role.trim() || e.company.trim())),
          state.experience.some(e => e.role.trim() && e.company.trim()) ? 5 : state.experience.some(e => e.role.trim() || e.company.trim()) ? 2 : 0, 5,
          t('ضيف خبرة أو تدريب أو تطوع بمسمى وجهة.', 'Add experience, training or volunteering with role and organization.'), { id: 'focusExp' }),
        C(t('قسم تعليم مكتمل', 'Complete education section'), ok(state.education.some(e => e.degree.trim() && e.school.trim()), state.education.some(e => e.degree.trim() || e.school.trim())),
          state.education.some(e => e.degree.trim() && e.school.trim()) ? 4 : state.education.some(e => e.degree.trim() || e.school.trim()) ? 2 : 0, 4,
          t('المؤهل والجامعة وسنة التخرج.', 'Degree, university and graduation year.'), { id: 'focusEdu' }),
        C(t('6 مهارات على الأقل', 'At least 6 skills'), ok(skillsList().length >= 6, skillsList().length >= 3),
          skillsList().length >= 6 ? 4 : skillsList().length >= 3 ? 2 : 0, 4,
          t('اختار مهارات من الجاهز أو اكتب مهاراتك الحقيقية.', 'Pick suggested skills or write your real ones.'), { id: 'focus', target: 'extraSkills' }),
        C(t('قسم لغات', 'Languages section'), ok(Boolean(state.languages.trim())), state.languages.trim() ? 2 : 0, 2,
          t('اكتب لغاتك ومستوى كل واحدة بصدق.', 'Write your languages and honest level for each.'), { id: 'addLanguages' }),
        C(t('شهادات مضافة', 'Certificates added'), ok(includedCerts().length > 0), includedCerts().length > 0 ? 1 : 0, 1,
          t('شهادات الأكاديمية بتتضاف تلقائيًا بعد أول شهادة.', 'Academy certificates are added automatically after your first one.'), null)
      ]},
      { id: 'writing', label: t('جودة الكتابة والإنجازات', 'Writing & achievements'), checks: [
        C(t('نقاط تبدأ بأفعال قوية', 'Bullets start with strong action verbs'), ok(verbRatio >= 0.6, verbRatio >= 0.3),
          verbRatio >= 0.6 ? 5 : verbRatio >= 0.3 ? 3 : bullets.length ? 1 : 0, 5,
          t('ابدأ كل نقطة بفعل: بنيت، صممت، نظمت، حللت…', 'Start each bullet with a verb: built, designed, organized, analyzed…'), { id: 'addBullet' }),
        C(t('إنجازات بأرقام ونتائج', 'Achievements with numbers and results'), ok(numRatio >= 0.4, numRatio > 0),
          numRatio >= 0.4 ? 6 : numRatio > 0 ? 3 : 0, 6,
          t('ضيف أرقامًا: كم عميل؟ كم % تحسن؟ كم مشروع؟', 'Add numbers: how many clients? what % improvement? how many projects?'), { id: 'addNumbers' }),
        C(t('عدد نقاط وطول مناسب', 'Enough bullets, good length'), ok(bullets.length >= 3 && avgBullet >= 5 && avgBullet <= 25, bullets.length >= 1),
          bullets.length >= 3 && avgBullet >= 5 && avgBullet <= 25 ? 4 : bullets.length >= 1 ? 2 : 0, 4,
          t('3 نقاط على الأقل، كل نقطة سطر أو سطرين.', 'At least 3 bullets, each one or two lines.'), { id: 'addBullet' }),
        C(t('من غير عبارات ضعيفة', 'No weak phrases'), ok(weakCount === 0 && bullets.length > 0, weakCount <= 1 && bullets.length > 0),
          bullets.length && weakCount === 0 ? 3 : bullets.length && weakCount <= 1 ? 1 : 0, 3,
          t('بدّل «مسؤول عن» بنتيجة: إيه اللي حققته فعلًا؟', 'Replace “responsible for” with the result you achieved.'), null),
        C(t('من غير ضمائر شخصية', 'No personal pronouns'), ok(pronounCount === 0 && bullets.length > 0, pronounCount <= 1 && bullets.length > 0),
          bullets.length && pronounCount === 0 ? 2 : bullets.length && pronounCount <= 1 ? 1 : 0, 2,
          t('السيرة بتتكتب من غير «أنا» و«نحن».', 'CVs are written without “I” and “we”.'), null),
        C(t('ملخص مركز مش عام', 'Focused, non-generic summary'), ok(state.summary.trim().length >= 80 && state.summary.trim().length <= 420, state.summary.trim().length >= 30),
          state.summary.trim().length >= 80 && state.summary.trim().length <= 420 ? 3 : state.summary.trim().length >= 30 ? 1 : 0, 3,
          t('خليه قصير ومحدد بمجالك ومهارتك الأقوى.', 'Keep it short and specific to your field and strongest skill.'), { id: 'addSummary' }),
        C(t('من غير تكرار بداية النقاط', 'No repeated bullet openings'), ok(bullets.length > 0 && repeated === 0, repeated <= 1 && bullets.length > 0),
          bullets.length && repeated === 0 ? 2 : bullets.length && repeated <= 1 ? 1 : 0, 2,
          t('نوّع الأفعال بدل تكرار نفس الكلمة.', 'Vary the verbs instead of repeating the same word.'), null)
      ]},
      { id: 'format', label: t('التنسيق وقراءة ATS', 'Format & ATS parsing'), checks: [
        C(t('عناوين أقسام قياسية', 'Standard section headings'),
          ok(!meta || (meta.sections || []).length >= 3, !meta || (meta.sections || []).length >= 1),
          !meta || (meta.sections || []).length >= 3 ? 4 : (meta.sections || []).length >= 1 ? 2 : 0, 4,
          t('استخدم عناوين واضحة: الخبرة، التعليم، المهارات.', 'Use clear headings: Experience, Education, Skills.'), null),
        C(t('نص قابل للقراءة آليًا', 'Machine-readable text'), ok(!meta || meta.words >= 80, !meta || meta.words >= 30),
          !meta || meta.words >= 80 ? 3 : meta.words >= 30 ? 1 : 0, 3,
          t('لو ملفك صورة ممسوحة، ATS مش هيقراه؛ اعمل نسخة نصية هنا.', 'If your file is a scanned image, ATS cannot read it; build a text version here.'), null),
        C(t('طول مناسب (صفحة إلى صفحتين)', 'Good length (1-2 pages)'), ok(words >= 200 && words <= 900, words >= 100 && words <= 1300),
          words >= 200 && words <= 900 ? 4 : words >= 100 && words <= 1300 ? 2 : 0, 4,
          words > 900 ? t('اختصر: شيل القديم وغير المرتبط بالوظيفة.', 'Shorten: remove old or irrelevant items.')
                      : t('زوّد تفاصيل خبرتك ومهاراتك الحقيقية.', 'Add more detail about your real experience and skills.'), null),
        C(t('من غير رموز وزخارف معطلة', 'No blocking symbols/decoration'), ok(special === 0, special <= 3),
          special === 0 ? 2 : special <= 3 ? 1 : 0, 2,
          t('شيل النجوم والأيقونات من النص، ATS بيتلخبط فيها.', 'Remove stars and icons from text; ATS gets confused by them.'), null),
        C(t('صيغة ملف مناسبة للتقديم', 'Suitable file format'), ok(!meta || /pdf|docx/i.test(meta.ext || ''), true),
          !meta || /pdf|docx/i.test(meta.ext || '') ? 2 : 1, 2,
          t('قدّم PDF نصيًا، أو Word لو الشركة طلبته.', 'Submit a text PDF, or Word if the company asks for it.'), null)
      ]},
      { id: 'timeline', label: t('التواريخ والفجوات', 'Dates & gaps'), checks: [
        C(t('تواريخ لكل خبرة', 'Dates on every experience'),
          ok(state.experience.filter(e => e.role || e.company).length > 0 && state.experience.filter(e => e.role || e.company).every(e => parsePeriodYears(e.period)),
             periods.length > 0),
          state.experience.filter(e => e.role || e.company).length > 0 && state.experience.filter(e => e.role || e.company).every(e => parsePeriodYears(e.period)) ? 4 : periods.length ? 2 : 0, 4,
          t('اكتب فترة كل خبرة: سنة البداية والنهاية.', 'Write each experience period: start and end year.'), { id: 'focusExp' }),
        C(t('صيغة تاريخ موحدة', 'Consistent date format'), ok(dateFormats.size <= 1 && periods.length > 0, periods.length > 0),
          periods.length && dateFormats.size <= 1 ? 3 : periods.length ? 1 : 0, 3,
          t('وحّد شكل التواريخ في كل السيرة.', 'Use one date style across the CV.'), null),
        C(t('من غير فجوات كبيرة غير مفسرة', 'No large unexplained gaps'), ok(periods.length > 0 && maxGap <= 1, periods.length > 0 && maxGap <= 3),
          periods.length && maxGap <= 1 ? 3 : periods.length && maxGap <= 3 ? 1 : 0, 3,
          maxGap > 1 ? t(`في فجوة حوالي ${maxGap} سنة؛ ضيف تدريب أو تطوع أو دراسة في الفترة دي لو حصل.`, `There is a gap of about ${maxGap} years; add training, volunteering or study from that period if any.`)
                     : t('ضيف تواريخ خبرتك عشان نقيس الفجوات.', 'Add experience dates so gaps can be measured.'), { id: 'focusExp' })
      ]},
      { id: 'match', label: t('مطابقة إعلان الوظيفة', 'Job-ad match'), checks: m ? [
        C(t('نسبة مطابقة الكلمات المفتاحية', 'Keyword match rate'), ok(m.pct >= 60, m.pct >= 35),
          m.pct >= 60 ? 9 : m.pct >= 35 ? 5 : m.pct > 0 ? 2 : 0, 9,
          t('ضيف الكلمات الناقصة اللي عندك فعلًا في مهاراتك وخبرتك.', 'Add missing keywords you truly have to your skills and experience.'), { id: 'focus', target: 'extraSkills' }),
        C(t('المسمى الوظيفي مطابق للإعلان', 'Job title matches the ad'),
          ok(Boolean(state.title.trim()) && norm(m.kws.join(' ')).includes(norm(state.title).split(' ').filter(w => w.length > 3)[0] || '~~'), Boolean(state.title.trim())),
          state.title.trim() && norm(m.kws.join(' ')).includes(norm(state.title).split(' ').filter(w => w.length > 3)[0] || '~~') ? 3 : state.title.trim() ? 1 : 0, 3,
          t('قرّب مسماك من مسمى الإعلان لو هو نفس شغلك فعلًا.', 'Align your title with the ad title if it is truly your work.'), { id: 'focus', target: 'title' }),
        C(t('كلمات الإعلان في الملخص والمهارات', 'Ad keywords in summary and skills'),
          ok(m.matched.some(k => norm(state.summary + ' ' + skillsList().join(' ')).includes(k)), m.matched.length > 0),
          m.matched.some(k => norm(state.summary + ' ' + skillsList().join(' ')).includes(k)) ? 3 : m.matched.length ? 1 : 0, 3,
          t('حط أهم كلمات الإعلان في ملخصك ومهاراتك بصدق.', 'Put the ad’s key terms in your summary and skills, honestly.'), { id: 'addSummary' })
      ] : [
        C(t('الصق إعلان وظيفة لقياس المطابقة', 'Paste a job ad to measure matching'), 'na', 0, 15,
          t('المطابقة بتتحسب لما تلصق إعلان الوظيفة المستهدفة.', 'Matching is measured once you paste the target job ad.'), { id: 'focusJob' })
      ]}
    ];
    cats.forEach(cat => {
      cat.max = cat.checks.reduce((a, c) => a + (c.status === 'na' ? 0 : c.max), 0);
      cat.pts = cat.checks.reduce((a, c) => a + c.pts, 0);
      cat.pct = cat.max ? Math.round(cat.pts / cat.max * 100) : 0;
    });
    const max = cats.reduce((a, c) => a + c.max, 0);
    const pts = cats.reduce((a, c) => a + c.pts, 0);
    const fixes = cats.flatMap(cat => cat.checks.filter(c => c.status !== 'pass' && c.status !== 'na')
      .map(c => ({ ...c, cat: cat.label, lost: c.max - c.pts })))
      .sort((a, b) => b.lost - a.lost).slice(0, 6);
    return { score: max ? Math.round(pts / max * 100) : 0, pts, max, cats, fixes, match: m, words,
             checks: cats.flatMap(c => c.checks) };
  }
  const atsScore = evaluate;

  function previewHtml() {
    const L = cvEn();
    const contactParts = [
      state.email && `<span dir="ltr">${esc(state.email)}</span>`,
      state.phone && `<span dir="ltr">${esc(state.phone)}</span>`,
      state.city && `<span>${esc(state.city)}</span>`,
      state.linkedin && `<span dir="ltr">${esc(state.linkedin.replace(/^https?:\/\//, ''))}</span>`,
      state.github && `<span dir="ltr">${esc(state.github.replace(/^https?:\/\//, ''))}</span>`,
      state.portfolio && state.portfolio !== state.github && `<span dir="ltr">${esc(state.portfolio.replace(/^https?:\/\//, ''))}</span>`
    ].filter(Boolean);
    const sec = (title, body) => body ? `<section class="cv-sec"><h2>${title}</h2>${body}</section>` : '';
    const entry = (head, period, sub, bullets) => `
      <div class="cv-entry-block">
        <div class="cv-item-head"><span class="cv-item-title">${head}</span>${period ? `<span class="cv-period"><bdi>${esc(period)}</bdi></span>` : ''}</div>
        ${sub ? `<p class="cv-item-sub">${sub}</p>` : ''}
        ${bullets && bullets.length ? `<ul>${bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      </div>`;
    const exp = state.experience.filter(e => e.role || e.company).map(e => entry(
      `${esc(e.role)}${e.company ? ` <span class="cv-company">— ${esc(e.company)}</span>` : ''}`,
      e.period, '',
      e.bullets.split('\n').map(x => x.trim()).filter(Boolean))).join('');
    const edu = state.education.filter(e => e.degree || e.school).map(e => entry(
      esc(e.degree), e.period, e.school ? esc(e.school) : '', [])).join('');
    const certItems = [
      ...includedCerts().map(c => `${c.title} — NGD Academy${c.score ? ` (${c.score}%)` : ''}${c.date ? ` · ${c.date}` : ''}${c.serial ? ` · ${L ? 'Verification' : 'رقم التحقق'}: ${c.serial}` : ''}`),
      ...String(state.extraCerts || '').split('\n').map(x => x.trim()).filter(Boolean)
    ];
    const skills = skillsList();
    return `<article class="cv-preview" dir="${L ? 'ltr' : 'rtl'}" lang="${L ? 'en' : 'ar'}">
      <header class="cv-head">
        <h1>${esc(state.name || (L ? 'Your Name' : 'اسمك'))}</h1>
        ${state.title ? `<p class="cv-role">${esc(state.title)}</p>` : ''}
        ${contactParts.length ? `<p class="cv-contact">${contactParts.join('<span class="cv-sep">|</span>')}</p>` : ''}
      </header>
      ${sec(L ? 'Professional Summary' : 'الملخص المهني', state.summary.trim() ? `<p class="cv-summary">${esc(state.summary.trim())}</p>` : '')}
      ${sec(L ? 'Experience' : 'الخبرة', exp)}
      ${sec(L ? 'Education' : 'التعليم', edu)}
      ${sec(L ? 'Skills' : 'المهارات', skills.length ? `<ul class="cv-skills">${skills.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '')}
      ${sec(L ? 'Certificates' : 'الشهادات', certItems.length ? `<ul class="cv-certs">${certItems.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '')}
      ${sec(L ? 'Languages' : 'اللغات', state.languages.trim() ? `<p>${esc(state.languages.trim())}</p>` : '')}
    </article>`;
  }

  /* ===== Upload an existing CV (PDF / Word) — parsed on the student's
     device only; the file is never sent to any server ===== */
  const SECTION_HEADS = [
    ['summary', /^(professional summary|career summary|summary|profile|professional profile|career objective|objective|about me|about|الملخص المهني|ملخص مهني|الملخص|نبذة تعريفية|نبذة عني|نبذة|الهدف المهني|الهدف الوظيفي|الهدف)$/i],
    ['experience', /^(work experience|professional experience|employment history|work history|leadership (&|and) volunteer experience|volunteer leadership experience|leadership experience|volunteer experience|volunteering|internships? (&|and) practical training|internships?|practical training|training experience|experience|الخبرة العملية|الخبرات العملية|الخبرة المهنية|الخبرة|الخبرات|العمل التطوعي والقيادة|القيادة والعمل التطوعي|العمل التطوعي|التدريب العملي|التدريب والخبرة|التدريب)$/i],
    ['education', /^(education|academic background|academic qualifications|educational background|التعليم|المؤهل الدراسي|المؤهلات الدراسية|المؤهل العلمي|المؤهل|الخلفية الأكاديمية)$/i],
    ['skills', /^(technical skills|core skills|key skills|skills (&|and) tools|professional skills|skills|المهارات التقنية|المهارات الفنية|المهارات الأساسية|المهارات الشخصية|المهارات)$/i],
    ['languages', /^(languages|language skills|اللغات|مهارات اللغة)$/i],
    ['certificates', /^(certifications? (&|and) professional development|certificates? (&|and) courses|courses (&|and) certificates?|certifications?|certificates?|professional development|courses|الشهادات والدورات التدريبية|الشهادات والدورات|الشهادات|الدورات التدريبية|الدورات|التطوير المهني)$/i],
    ['projects', /^(technical projects|key projects|projects|المشاريع التقنية|المشاريع|مشاريع)$/i],
    ['other', /^(achievements|awards (&|and) honou?rs|awards|honou?rs|interests|hobbies|references|publications|الإنجازات|الجوائز والتكريم|الجوائز|الاهتمامات|الهوايات|المراجع|المنشورات)$/i]
  ];
  const GOVS = 'القاهرة الجيزة الإسكندرية الاسكندرية أسيوط اسيوط المنصورة الدقهلية طنطا الغربية المنوفية الشرقية الزقازيق بنها القليوبية الفيوم بني سويف المنيا سوهاج قنا الأقصر أسوان بورسعيد الإسماعيلية السويس دمياط كفر الشيخ البحيرة مطروح Cairo Giza Alexandria Asyut Assiut Mansoura Tanta Zagazig Fayoum Minya Sohag Qena Luxor Aswan Suez Damietta'.split(' ');
  const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?|يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر';
  const DATE_RE = new RegExp(`((?:${MONTH})\\s*)?(19|20)\\d{2}\\s*(?:[-–—]|to|إلى|حتى)\\s*((?:${MONTH})\\s*)?((19|20)\\d{2}|present|current|now|حتى الآن|الآن)`, 'i');
  const SINGLE_DATE_RE = new RegExp(`((?:${MONTH})\\s+)?(19|20)\\d{2}`, 'i');

  /* Fix spacing artifacts PDF extractors leave inside words/numbers/URLs */
  function fixArtifacts(text) {
    let out = String(text || '').normalize('NFKC').replace(/[\u200e\u200f\u202a-\u202e]/g, '');
    out = out.replace(/(\d)\s*,\s*(\d{3}\b)/g, '$1,$2');            // 5 ,000 -> 5,000
    out = out.replace(/(\d)\s+\+/g, '$1+');                          // 180,000 + -> 180,000+
    out = out.replace(/[ \t]+([,.;:!?%])/g, '$1');                  // space before punctuation
    out = out.replace(/([A-Za-z])[ \t]+-[ \t]+([A-Za-z])/g, '$1-$2'); // hands - on -> hands-on
    out = out.replace(/([A-Za-z])[ \t]+-[ \t]+([A-Za-z])/g, '$1-$2');
    out = out.replace(/([\w.-]+@[\w.-]+)[ \t]+/g, '$1 ');
    /* Re-join URLs broken at hyphens/slashes: linkedin.com/in/shehab -ibrahim-sayed */
    out = out.replace(/((?:linkedin|github)\.com\/[\w\-/]+)[ \t]*-[ \t]*/gi, '$1-');
    out = out.replace(/((?:linkedin|github)\.com)[ \t]*\/[ \t]*/gi, '$1/');
    out = out.replace(/(www\.)[ \t]+/gi, '$1');
    return out;
  }
  function cleanLines(text) {
    return fixArtifacts(text).replace(/\r/g, '\n').split('\n')
      .map(l => l.replace(/[\u00a0\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim())
      .filter(l => l && !/^[-_=•·]{3,}$/.test(l) && !/^\d{1,2}$/.test(l));
  }
  const isBulletLine = l => /^[-•·*▪◦–—]\s+/.test(l) || /^[•·▪◦]/.test(l);
  const stripBullet = l => l.replace(/^[-•·*▪◦–—]\s*/, '').trim();
  function headingOf(line) {
    const bare = line.replace(/[:：]\s*$/, '').replace(/\s*\((continued|cont\.?)\)$/i, '').trim();
    if (bare.length > 60 || isBulletLine(line)) return null;
    const hit = SECTION_HEADS.find(([, re]) => re.test(bare));
    if (hit) return hit[0];
    if (/[؀-ۿ]/.test(bare) && bare.length >= 4 && bare.length <= 30) {
      const known = [
        ['summary', 'الملخص المهني'], ['experience', 'الخبرة العملية'], ['education', 'التعليم'],
        ['skills', 'المهارات'], ['languages', 'اللغات'], ['certificates', 'الشهادات'],
        ['projects', 'المشاريع'], ['experience', 'التدريب العملي'], ['certificates', 'الدورات التدريبية']
      ];
      const dist = (a, b) => {
        const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
        for (let j = 1; j <= b.length; j++) d[0][j] = j;
        for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
          d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1,
            d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        return d[a.length][b.length];
      };
      const best = known.map(([k, v]) => [k, dist(bare, v)]).sort((a, b) => a[1] - b[1])[0];
      if (best && best[1] <= 2) return best[0];
    }
    /* Unknown ALL-CAPS heading: start a throwaway section so its lines
       never pollute the previous real section */
    const letters = bare.replace(/[^A-Za-z]/g, '');
    if (letters.length >= 4 && letters === letters.toUpperCase() &&
        bare.split(/\s+/).length <= 6 && !/[.،,]$/.test(bare) && !/\d{4}/.test(bare) &&
        !/^(CV|RESUME|CURRICULUM VITAE)$/i.test(bare)) return 'other';
    return null;
  }
  function splitSections(lines) {
    const sections = { head: [] }, found = [];
    let cur = 'head';
    lines.forEach(line => {
      /* Inline heading with content: "Skills: Python, SQL" */
      const inline = line.match(/^([^:：]{2,45})[:：]\s+(.+)$/);
      if (inline && !isBulletLine(line)) {
        const hit = SECTION_HEADS.find(([, re]) => re.test(inline[1].trim()));
        if (hit) {
          cur = hit[0];
          if (!sections[cur]) sections[cur] = [];
          if (!found.includes(cur)) found.push(cur);
          sections[cur].push(inline[2].trim());
          return;
        }
      }
      let head = headingOf(line);
      if (head === 'other' && !found.length && (sections.head || []).length < 8) head = null;
      if (head) {
        cur = head;
        if (!sections[cur]) sections[cur] = [];
        if (head !== 'other' && !found.includes(head)) found.push(head);
        return;
      }
      (sections[cur] = sections[cur] || []).push(line);
    });
    return { sections, found };
  }
  function extractPeriod(line) {
    const presentAr = line.match(/(حتى الآن|الآن)/);
    const yearOnly = line.match(/\b(19|20)\d{2}\b/);
    if (presentAr && yearOnly && !DATE_RE.test(line)) {
      return { period: `${yearOnly[0]} – حتى الآن`,
        rest: line.replace(presentAr[0], ' ').replace(yearOnly[0], ' '), duration: '' };
    }
    const range = line.match(DATE_RE);
    if (range) {
      const dur = line.match(/\|\s*(\d+\s*(?:months?|years?|أشهر|شهر|سنوات|سنة))\s*$/i);
      let period = range[0].replace(/\s+/g, ' ').replace(/(\d{4})\s*[-–—]\s*/g, '$1 – ').trim();
      const yrs = period.match(/\d{4}/g);
      if (yrs && yrs.length === 2 && +yrs[0] > +yrs[1]) period = `${yrs[1]} – ${yrs[0]}`;
      return { period, rest: line.replace(DATE_RE, ' '), duration: dur ? dur[1] : '' };
    }
    const single = line.match(SINGLE_DATE_RE);
    if (single) {
      const dur = line.match(/\|\s*(\d+\s*(?:months?|years?|أشهر|شهر|سنوات|سنة))\s*$/i);
      return { period: single[0].trim(), rest: line.replace(SINGLE_DATE_RE, ' '), duration: dur ? dur[1] : '' };
    }
    return { period: '', rest: line, duration: '' };
  }
  const splitHeadParts = txt => txt.split(/\s*[|]\s*|\s*[—–]\s*|\s+-\s+/)
    .map(x => x.replace(/^[|\s,،]+|[|\s,،]+$/g, '').trim()).filter(Boolean);
  function parseExperience(lines) {
    const entries = []; let cur = null;
    const pushBullet = txt => {
      if (!cur) { cur = { role: '', company: '', period: '', bullets: [] }; entries.push(cur); }
      const clean = txt.replace(/\s+/g, ' ').trim();
      if (clean && !cur.bullets.some(b => b.toLowerCase() === clean.toLowerCase())) cur.bullets.push(clean);
    };
    lines.forEach((raw, idx) => {
      const bullet = isBulletLine(raw);
      const line = stripBullet(raw);
      if (!line) return;
      const { period, rest, duration } = extractPeriod(line);
      const parts = splitHeadParts(rest.replace(/\|\s*\d+\s*(?:months?|years?|أشهر|شهر|سنوات|سنة)\s*$/i, ''));
      const words = line.split(/\s+/).length;
      const next = lines[idx + 1] || '';
      const nextIsBullet = isBulletLine(next);
      /* A heading line: short, no sentence ending, and either carries a
         date/separator or is followed by bullets / an org+date line */
      const looksHead = !bullet && words <= 14 && line.length <= 110 && !/[.؛]$/.test(line) &&
        (Boolean(period) || parts.length >= 2 || nextIsBullet ||
         (cur && cur.bullets.length > 0 && /^[A-Z؀-ۿ]/.test(line) && words <= 9));
      if (bullet) {
        /* Bullet that is really a training/entry title, followed by an
           "Organization | year | duration" line (internship lists) */
        const nxt = extractPeriod(stripBullet(next));
        if (words <= 10 && !/[.؛%]$/.test(line) && !/\d/.test(line) && !VERBS.test(line) && /(training|internship|تدريب)/i.test(line) && nxt.period && !isBulletLine(next) && stripBullet(next).length <= 110) {
          cur = { role: line, company: '', period: '', bullets: [] };
          entries.push(cur);
        } else pushBullet(line);
        return;
      }
      if (looksHead) {
        /* "Organization | 2025 | 2 Months" right after a title bullet/entry */
        if (cur && cur.role && !cur.company && !cur.bullets.length && period) {
          cur.company = parts.join(', ');
          cur.period = duration ? `${period} (${duration})` : period;
          return;
        }
        /* Second line of a two-line head: org name under the role title */
        if (cur && cur.role && !cur.company && !cur.bullets.length && !period && parts.length === 1 && nextIsBullet) {
          cur.company = parts[0];
          return;
        }
        if (cur && cur.role && !cur.company && !cur.bullets.length && period && parts.length >= 1 && words <= 12 &&
            entries.length && cur === entries[entries.length - 1] && !cur.period) {
          cur.company = parts.join(', ');
          cur.period = duration ? `${period} (${duration})` : period;
          return;
        }
        if (cur && cur.role && !cur.bullets.length && !cur.period && nextIsBullet && entries.length) {
          cur.company = [cur.company, parts.join(', ')].filter(Boolean).join(' — ');
          if (period) cur.period = duration ? `${period} (${duration})` : period;
          return;
        }
        cur = {
          role: parts[0] || line,
          company: parts.slice(1).join(', '),
          period: duration && period ? `${period} (${duration})` : period,
          bullets: []
        };
        entries.push(cur);
        return;
      }
      /* Wrapped continuation of the previous bullet, or a plain sentence */
      if (cur && cur.bullets.length && !period && VERBS.test(line) && line.split(/\s+/).length >= 4) {
        pushBullet(line);
      } else if (cur && cur.bullets.length && !period) {
        cur.bullets[cur.bullets.length - 1] += ' ' + line;
      } else if (cur && cur.role && !cur.bullets.length && VERBS.test(line)) {
        pushBullet(line);
      } else if (cur && cur.role && !cur.company && !cur.bullets.length) {
        cur.company = line;
      } else pushBullet(line);
    });
    return entries
      .map(e => ({
        role: e.role.trim(), company: e.company.trim(), period: e.period.trim(),
        bullets: e.bullets.map(b => b.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
      }))
      .filter(e => e.role || e.company)
      .slice(0, 10);
  }
  function parseEducation(lines) {
    const entries = []; let cur = null;
    const DEGREE = /(بكالوريوس|ليسانس|ماجستير|دكتوراه|دبلوم|ثانوية|bachelor|master|phd|doctorate|diploma|b\.?\s?sc|m\.?\s?sc|b\.?\s?a\b|m\.?\s?a\b|degree)/i;
    lines.forEach(raw => {
      const line = stripBullet(raw);
      if (!line || line.length > 160) return;
      const { period, rest } = extractPeriod(line);
      const parts = splitHeadParts(rest)
        .flatMap(x => x.split(/\s*،\s*/)).map(x => x.trim()).filter(Boolean)
        .filter(x => !/^(19|20)\d{2}$/.test(x));
      if (!parts.length) return;
      if (!cur || (DEGREE.test(line) && cur.degree && (cur.school || cur.period))) {
        cur = { degree: parts[0], school: parts.slice(1).join(', '), period };
        entries.push(cur);
      } else if (DEGREE.test(line) && !cur.degree) {
        cur.degree = parts[0];
        if (parts[1] && !cur.school) cur.school = parts.slice(1).join(', ');
        if (period && !cur.period) cur.period = period;
      } else {
        if (!cur.school) cur.school = parts.join(', ');
        else if (line.length <= 80 && !cur.school.includes(parts[0])) cur.school += ', ' + parts.join(', ');
        if (period && !cur.period) cur.period = period;
      }
    });
    return entries.filter(e => e.degree || e.school).slice(0, 4);
  }
  function parseSkills(lines) {
    /* Join wrapped lines, drop category labels, split only at top level */
    const joined = [];
    lines.forEach((raw, i) => {
      const bullet = isBulletLine(raw);
      const line = stripBullet(raw).trim();
      if (!line) return;
      const nextLine = stripBullet(lines[i + 1] || '');
      if (!bullet && !/[,،;]/.test(line) && line.length <= 65 && /[,،;]/.test(nextLine) &&
          !/\d/.test(line)) { joined.push(''); return; }
      const prev = joined[joined.length - 1] || '';
      const unbalanced = (prev.match(/\(/g) || []).length > (prev.match(/\)/g) || []).length;
      if (joined.length && (!bullet || unbalanced || /[,،]$/.test(prev))) {
        joined[joined.length - 1] += ' ' + line;
      } else joined.push(line);
    });
    const out = [], seen = new Set();
    joined.forEach(line => {
      let body = line;
      const cat = body.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
      if (cat && !/https?/i.test(cat[1])) body = cat[2];
      splitTopLevel(body, ',،;•·').forEach(item => {
        const v = item.replace(/^[-–—]\s*/, '').replace(/\.+$/, '').replace(/\s+/g, ' ').trim();
        const k = v.toLowerCase();
        if (v.length >= 2 && v.length <= 115 && !seen.has(k) &&
            (v.match(/\(/g) || []).length === (v.match(/\)/g) || []).length) {
          seen.add(k); out.push(v);
        }
      });
    });
    return out.slice(0, 60);
  }
  function parseCertificates(lines) {
    const out = [];
    lines.forEach(raw => {
      const bullet = isBulletLine(raw);
      const line = stripBullet(raw).trim();
      if (!line) return;
      if (!bullet && out.length && (/^[a-z(]/.test(line) || /[,،]$/.test(out[out.length - 1]))) out[out.length - 1] += ' ' + line;
      else out.push(line);
    });
    return out.map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x.length >= 4).slice(0, 15);
  }
  function parseLanguages(lines, full) {
    const raw = (lines || []).join(' ').trim();
    const src = raw || full;
    const NAMES = 'العربية|الإنجليزية|الانجليزية|الفرنسية|الألمانية|الإسبانية|Arabic|English|French|German|Spanish';
    const found = [];
    const re = new RegExp(`(${NAMES})\\s*(?:[:：]\\s*|\\(\\s*)([^,،()|]{2,40}?)(?=\\s+(?:${NAMES})\\s*[:：(]|[,،)]|$)`, 'gi');
    let m;
    while ((m = re.exec(src)) && found.length < 5) {
      const name = m[1], level = (m[2] || '').replace(/\s+/g, ' ').trim();
      if (!found.some(f => f.toLowerCase().startsWith(name.toLowerCase()))) {
        found.push(level && level.length <= 35 ? `${name} (${level})` : name);
      }
    }
    if (!found.length) {
      const bare = src.match(new RegExp(NAMES, 'gi')) || [];
      [...new Set(bare.map(x => x.trim()))].slice(0, 5).forEach(n => found.push(n));
    }
    if (found.length) return found.join(/[؀-ۿ]/.test(found[0]) ? '، ' : ', ');
    return raw.slice(0, 160);
  }
  const titleCase = txt => /^[A-Z0-9\s|&/()\-–—]+$/.test(txt) && /[A-Z]{3,}/.test(txt)
    ? txt.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())
        .replace(/\b(Hr|It|Ai|Cv|Ats|Sql|Html|Css|Seo|Erp|Sap|Osha|Icdl|Fmcg|Gdp|Glp|Sop|Qc|Qa|Ui|Ux|Pcr|Cbc|Abg)\b/g, x => x.toUpperCase())
    : txt;
  function parseCvText(text, meta = {}) {
    const lines = cleanLines(text);
    const full = lines.join('\n');
    const { sections, found } = splitSections(lines);
    const email = (full.match(/[\w.+-]+@[\w-]+\.[\w.]{2,}/) || [''])[0];
    const phoneRaw = (full.match(/(?:\+?\d[\d\s()-]{8,}\d)/g) || [])
      .map(x => x.trim()).filter(x => x.replace(/\D/g, '').length >= 10 && x.replace(/\D/g, '').length <= 15)
      .sort((a, b) => a.length - b.length)[0] || '';
    const urls = full.match(/(?:https?:\/\/)?(?:www\.)?[\w-]+\.[\w.]{2,}(?:\/[\w\-./?=&%#]*)?/gi) || [];
    const cleanUrl = u => u.replace(/[.,;]+$/, '');
    const linkedin = cleanUrl(urls.find(u => /linkedin\.com/i.test(u)) || '');
    const github = cleanUrl(urls.find(u => /github\.com/i.test(u)) || '');
    const portfolio = cleanUrl(urls.find(u => !/linkedin\.com|github\.com/i.test(u) && /\//.test(u)) || '');
    const head = (sections.head || []).filter(l => !l.includes('@') && !/linkedin|github|https?:|www\./i.test(l));
    let name = '', title = '';
    for (const l of head.slice(0, 8)) {
      const bare = l.replace(/[|].*$/, '').trim();
      const words = bare.split(/\s+/);
      if (!name && words.length >= 2 && words.length <= 6 && !/\d/.test(bare) && bare.length <= 50 &&
          !headingOf(l)) { name = titleCase(bare); continue; }
      if (name && !title && l !== name && l.length <= 70 && !/\d{4}/.test(l) &&
          !l.includes('@') && !GOVS.some(g => l === g) &&
          !/^(egypt|مصر)$/i.test(l)) { title = titleCase(l.trim()); break; }
    }
    const cityLine = lines.slice(0, 10).find(l => GOVS.some(g => new RegExp(`(^|[\\s،,|])${g}($|[\\s،,|])`).test(l)) && l.length <= 110);
    const city = cityLine ? (GOVS.find(g => cityLine.includes(g)) || '') : '';
    let summary = (sections.summary || []).map(stripBullet).join(' ').replace(/\s+/g, ' ').trim();
    if (!summary) {
      const para = head.find(l => l.length >= 90 && l !== name && l !== title);
      if (para) summary = para;
    }
    if (summary.length > 900) {
      const cut = summary.slice(0, 900);
      summary = cut.slice(0, Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('۔ '), 600) + 1).trim();
    }
    const experience = found
      .filter(k => k === 'experience' || k === 'projects')
      .flatMap(k => parseExperience(sections[k] || []))
      .slice(0, 12);
    const education = parseEducation(sections.education || []);
    const skills = parseSkills(sections.skills || []);
    const certificates = parseCertificates(sections.certificates || []);
    const languages = parseLanguages(sections.languages || [], full);
    const arChars = (full.match(/[؀-ۿ]/g) || []).length;
    const enChars = (full.match(/[A-Za-z]/g) || []).length;
    const cvLang = arChars > enChars * 0.5 ? 'ar' : 'en';
    const low = (title + ' ' + title + ' ' + full).toLowerCase();
    const fieldGuess = [
      ['programming', ['javascript', 'html', 'css', 'python', 'برمجة', 'مطوّر', 'مطور', 'developer', 'github', 'front-end', 'software']],
      ['design', ['photoshop', 'illustrator', 'canva', 'تصميم', 'مصمم', 'designer', 'branding', 'graphic']],
      ['marketing', ['تسويق', 'محتوى', 'marketing', 'content writer', 'seo', 'سوشيال ميديا', 'social media']],
      ['hr', ['موارد بشرية', 'توظيف', 'human resources', 'recruitment', ' hr ', 'hr specialist', 'hr coordinator']],
      ['business', ['مبيعات', 'خدمة عملاء', 'sales', 'customer service', 'تطوير أعمال', 'supply chain', 'operations', 'سلاسل الإمداد', 'لوجستيات', 'data analysis', 'data analytics', 'تحليل بيانات', 'business development']]
    ].map(([f, kws]) => [f, kws.reduce((a, k) => a + (low.includes(k) ? (title.toLowerCase().includes(k) ? 3 : 1) : 0), 0)])
      .sort((a, b) => b[1] - a[1])[0];
    return {
      name, title, email, phone: phoneRaw.replace(/[\s()-]+/g, ''), city, linkedin, github, portfolio,
      summary, experience, education, skills, certificates, languages, cvLang,
      field: fieldGuess && fieldGuess[1] >= 2 ? fieldGuess[0] : null,
      sections: found, words: full.split(/\s+/).filter(Boolean).length,
      lines: lines.length, ...meta
    };
  }
  function applyParsed(p, replace) {
    const set = (k, v) => { if (v && (replace || !String(state[k] || '').trim())) state[k] = v; };
    ['name', 'title', 'email', 'phone', 'city', 'linkedin', 'summary', 'languages'].forEach(k => set(k, p[k]));
    if (p.portfolio || p.github) set('portfolio', p.portfolio || p.github);
    if (p.field) state.field = p.field;
    state.cvLang = p.cvLang;
    if (p.certificates && p.certificates.length && (replace || !String(state.extraCerts || '').trim())) {
      state.extraCerts = p.certificates.join('\n');
    }
    if (p.experience.length && (replace || !state.experience.some(e => e.role || e.company))) state.experience = p.experience;
    if (p.education.length && (replace || !state.education.some(e => e.degree || e.school))) state.education = p.education;
    if (p.skills.length) {
      const known = FIELDS[state.field].skills;
      const picked = p.skills.filter(s => known.some(k => k.toLowerCase() === s.toLowerCase()));
      const extra = p.skills.filter(s => !picked.includes(s));
      if (replace) { state.skills = picked; state.extraSkills = extra.join(', '); }
      else {
        state.skills = [...new Set([...state.skills, ...picked])];
        const cur = state.extraSkills.split(/[,،]/).map(x => x.trim()).filter(Boolean);
        state.extraSkills = [...new Set([...cur, ...extra])].join(', ');
      }
    }
    state.uploadMeta = { name: p.fileName || '', ext: p.ext || '', words: p.words, pages: p.pages || 0,
      sections: p.sections, at: new Date().toISOString().slice(0, 10) };
  }

  async function inflate(bytes, format) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function extractDocx(buf) {
    const view = new DataView(buf), bytes = new Uint8Array(buf);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66000); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('docx-zip');
    const count = view.getUint16(eocd + 10, true);
    let off = view.getUint32(eocd + 16, true), entry = null;
    const dec = new TextDecoder();
    for (let i = 0; i < count; i++) {
      if (view.getUint32(off, true) !== 0x02014b50) break;
      const method = view.getUint16(off + 10, true);
      const compSize = view.getUint32(off + 20, true);
      const nameLen = view.getUint16(off + 28, true);
      const extraLen = view.getUint16(off + 30, true);
      const commentLen = view.getUint16(off + 32, true);
      const localOff = view.getUint32(off + 42, true);
      const name = dec.decode(bytes.slice(off + 46, off + 46 + nameLen));
      if (name === 'word/document.xml') entry = { method, compSize, localOff };
      off += 46 + nameLen + extraLen + commentLen;
    }
    if (!entry) throw new Error('docx-xml');
    const lo = entry.localOff;
    const dataStart = lo + 30 + view.getUint16(lo + 26, true) + view.getUint16(lo + 28, true);
    const comp = bytes.slice(dataStart, dataStart + entry.compSize);
    const xmlBytes = entry.method === 8 ? await inflate(comp, 'deflate-raw') : comp;
    const xml = dec.decode(xmlBytes);
    return xml.replace(/<w:tab[^>]*\/>/g, ' ').replace(/<\/w:p>/g, '\n')
      .replace(/<w:br[^>]*\/>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  }
  function pdfStringDecode(raw) {
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === '\\' && i + 1 < raw.length) {
        const n = raw[++i];
        out += n === 'n' ? '\n' : n === 'r' ? '' : n === 't' ? ' ' : n;
      } else out += raw[i];
    }
    if (out.includes('\u0000')) {
      let u = '';
      for (let i = 0; i + 1 < out.length; i += 2) u += String.fromCharCode((out.charCodeAt(i) << 8) | out.charCodeAt(i + 1));
      return u.replace(/^﻿/, '');
    }
    return out;
  }
  async function extractPdfBasic(buf) {
    const bytes = new Uint8Array(buf);
    const latin = new TextDecoder('latin1').decode(bytes);
    const chunks = [];
    const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g; let m;
    while ((m = re.exec(latin))) {
      const start = m.index + m[0].indexOf(m[1]);
      const raw = bytes.slice(start, start + m[1].length);
      let content = null;
      for (const fmt of ['deflate', 'deflate-raw']) {
        try { content = new TextDecoder('latin1').decode(await inflate(raw, fmt)); break; } catch (_) {}
      }
      if (!content) content = m[1];
      if (!/Tj|TJ/.test(content)) continue;
      const parts = [];
      const tok = /\((?:\\.|[^()\\])*\)\s*Tj|\[(?:[^\]])*\]\s*TJ|<([0-9A-Fa-f\s]+)>\s*Tj|(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+T[dD]|T\*/g;
      let tm;
      while ((tm = tok.exec(content))) {
        const s = tm[0];
        if (s.endsWith('Tj') && s.startsWith('(')) parts.push(pdfStringDecode(s.slice(1, s.lastIndexOf(')'))));
        else if (s.endsWith('TJ')) {
          const strs = [...s.matchAll(/\((?:\\.|[^()\\])*\)/g)].map(x => pdfStringDecode(x[0].slice(1, -1)));
          parts.push(strs.join(''));
        } else if (tm[1]) {
          const hex = tm[1].replace(/\s/g, '');
          let str = '';
          for (let i = 0; i + 3 < hex.length; i += 4) str += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16));
          parts.push(str);
        } else parts.push('\n');
      }
      if (parts.length) chunks.push(parts.join(' '));
    }
    return chunks.join('\n');
  }
  let pdfJsPromise = null;
  function loadPdfJs() {
    if (!pdfJsPromise) pdfJsPromise = (async () => {
      const sources = [
        ['assets/vendor/pdf.min.js', 'assets/vendor/pdf.worker.min.js'],
        ['https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
         'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js']
      ];
      let lastErr = null;
      for (const [src, worker] of sources) {
        try {
          await new Promise((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = src; sc.onload = resolve; sc.onerror = reject;
            document.head.appendChild(sc);
          });
          if (!window.pdfjsLib) throw new Error('pdfjs-missing');
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = worker;
          return window.pdfjsLib;
        } catch (e) { lastErr = e; }
      }
      throw lastErr || new Error('pdfjs-load');
    })();
    return pdfJsPromise;
  }
  async function extractPdf(buf) {
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      const pages = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        const rows = [];
        tc.items.forEach(item => {
          if (!item.str || !item.str.trim()) return;
          const x = item.transform ? item.transform[4] : 0;
          const y = item.transform ? item.transform[5] : 0;
          const size = item.transform ? Math.abs(item.transform[3]) || 10 : 10;
          let row = rows.find(r => Math.abs(r.y - y) <= Math.max(2, size * 0.35));
          if (!row) { row = { y, items: [] }; rows.push(row); }
          row.items.push({ str: item.str, x, width: item.width || 0, size, eol: item.hasEOL, dir: item.dir || 'ltr' });
        });
        rows.sort((a, b) => b.y - a.y);
        const lines = rows.map(row => {
          /* Items arrive in visual left-to-right order, Arabic as shaped
             glyphs. Rebuild logical order: reverse RTL runs, and reverse
             run order on Arabic-dominant lines (simple bidi). */
          const visual = [...row.items].sort((a, b) => a.x - b.x);
          const arabic = (visual.map(x => x.str).join('').match(/[؀-ۿ]/g) || []).length;
          const latin = (visual.map(x => x.str).join('').match(/[A-Za-z]/g) || []).length;
          const baseRtl = arabic > latin;
          const runs = [];
          visual.forEach(item => {
            const dir = item.dir === 'rtl' ? 'rtl' : 'ltr';
            const prev = runs[runs.length - 1];
            const gap = prev ? item.x - prev.endX : 0;
            const needSpace = prev && gap > Math.max(1.5, item.size * 0.12) &&
              !prev.text.endsWith(' ') && !item.str.startsWith(' ');
            if (prev && prev.dir === dir) {
              prev.text += (needSpace ? ' ' : '') + item.str;
              prev.endX = item.x + item.width;
            } else {
              runs.push({ dir, text: (needSpace && runs.length ? ' ' : '') + item.str, endX: item.x + item.width });
            }
          });
          const logical = runs.map(r => r.dir === 'rtl'
            ? { ...r, text: [...r.text].reverse().join('') } : r);
          if (baseRtl) logical.reverse();
          return logical.map(r => r.text).join('').replace(/\s{2,}/g, ' ').trim();
        }).filter(Boolean);
        pages.push(lines.join('\n'));
      }
      const text = pages.join('\n');
      if (text.replace(/\s/g, '').length >= 40) return { text, pages: pdf.numPages };
    } catch (_) { /* fall through to the built-in extractor */ }
    return { text: await extractPdfBasic(buf), pages: 0 };
  }
  async function handleCvFile(file, statusEl) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const say = msg => { if (statusEl) statusEl.innerHTML = msg; };
    if (file.size > 10 * 1024 * 1024) { say(t('الملف كبير، الحد 10 ميجا.', 'File too large; the limit is 10 MB.')); return; }
    if (ext === 'doc') {
      say(t('ملف Word القديم (.doc) مش مدعوم؛ احفظه .docx أو PDF وارفعه تاني، أو الصق نص السيرة تحت.', 'Old Word (.doc) is not supported; save it as .docx or PDF and upload again, or paste the CV text below.'));
      return;
    }
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      say(t('ارفع ملف PDF أو Word ‏(.docx) بس.', 'Upload a PDF or Word (.docx) file only.'));
      return;
    }
    say(t('جارٍ قراءة ملفك على جهازك…', 'Reading your file on your device…'));
    try {
      const buf = await file.arrayBuffer();
      let text = '', pages = 0;
      if (ext === 'pdf') ({ text, pages } = await extractPdf(buf));
      else if (ext === 'docx') text = await extractDocx(buf);
      else text = new TextDecoder().decode(buf);
      finishImport(text, { fileName: file.name, ext, pages }, say);
    } catch (e) {
      say(t('تعذرت قراءة الملف. جرّب نسخة PDF نصية أو الصق نص السيرة تحت.', 'Could not read the file. Try a text PDF or paste the CV text below.'));
    }
  }
  function finishImport(text, meta, say) {
    const p = parseCvText(text, meta);
    if (p.words < 30) {
      say(t('الملف مفيهوش نص قابل للقراءة (غالبًا صورة ممسوحة)، فـ ATS نفسه مش هيقراه. الصق نص السيرة تحت أو اعمل نسخة نصية هنا.',
            'The file has no readable text (likely a scanned image), so ATS itself cannot read it. Paste the CV text below or build a text version here.'));
      return;
    }
    const hasData = Boolean(state.summary.trim() || state.experience.some(e => e.role || e.company) || skillsList().length);
    const replace = !hasData || window.confirm(t(
      'لقينا بيانات في سيرتك الحالية. موافق نستبدلها ببيانات الملف المرفوع؟ إلغاء = تعبئة الفارغ فقط.',
      'Your current CV already has data. Replace it with the uploaded file data? Cancel = fill empty fields only.'));
    applyParsed(p, replace);
    save(); render();
    const box = document.getElementById('cv-upload-status');
    if (box) box.innerHTML = `<strong>✓ ${t('اتقرأ ملفك واتعبّت بياناته', 'Your file was read and filled in')}</strong> — ${esc(meta.fileName || '')}
      · ${p.words} ${t('كلمة', 'words')}${p.pages ? ` · ${p.pages} ${t('صفحة', 'pages')}` : ''}
      · ${p.experience.length} ${t('خبرة/مشروع', 'experience/project entries')} · ${p.education.length} ${t('تعليم', 'education')} · ${p.skills.length} ${t('مهارة', 'skills')}${p.certificates.length ? ` · ${p.certificates.length} ${t('شهادة/دورة', 'certificates/courses')}` : ''}
      <br><span class="muted">${t('راجع البيانات تحت وعدّل أي حاجة اتقرت غلط، وشوف تقييمك وخطوات الإصلاح على الشمال.', 'Review the data below, fix anything misread, and see your evaluation and fix steps beside it.')}</span>`;
    document.getElementById('cv-score-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function fieldHtml() {
    const f = FIELDS[state.field];
    const input = (label, name, val, opts = {}) => `<label class="cv-field ${opts.full ? 'full' : ''}">${label}<input data-k="${name}" value="${esc(val)}" ${opts.dir ? `dir="${opts.dir}"` : ''} placeholder="${esc(opts.ph || '')}"></label>`;
    return `
    <div class="cv-layout">
      <section class="cv-panel" aria-label="${t('بيانات السيرة الذاتية', 'CV details')}">
        <h2>${t('عندك CV جاهز؟ ارفعه وقيّمه', 'Already have a CV? Upload and evaluate it')}</h2>
        <div class="cv-drop" id="cv-drop" tabindex="0" role="button" aria-label="${t('رفع ملف السيرة الذاتية', 'Upload CV file')}">
          <div class="cv-drop-icon">⬆</div>
          <strong>${t('اسحب ملف PDF أو Word هنا أو اضغط للاختيار', 'Drag a PDF or Word file here, or click to choose')}</strong>
          <span class="muted small">${t('هنقرأ منه اسمك وتواصلك وخبرتك وتعليمك ومهاراتك ونعبّيها تحت، ونقيّمه بدرجة وقائمة فحص وخطوات إصلاح.', 'We read your name, contact, experience, education and skills, fill them below, and evaluate it with a score, checklist and fix steps.')}</span>
          <span class="cv-privacy">🔒 ${t('الملف بيتعالج على جهازك بس ومش بيترفع لأي خادم.', 'Your file is processed on your device only and is never uploaded to a server.')}</span>
          <input type="file" id="cv-file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
        </div>
        <div id="cv-upload-status" class="cv-upload-status" role="status" aria-live="polite">${state.uploadMeta ? `✓ ${t('آخر ملف اتقيّم', 'Last evaluated file')}: ${esc(state.uploadMeta.name)} · ${state.uploadMeta.words} ${t('كلمة', 'words')}` : ''}</div>
        <details class="cv-paste">
          <summary>${t('أو الصق نص سيرتك هنا', 'Or paste your CV text here')}</summary>
          <label class="cv-field full"><textarea id="cv-paste-text" rows="6" placeholder="${t('الصق نص السيرة كامل…', 'Paste the full CV text…')}"></textarea></label>
          <button type="button" class="cv-btn secondary small" id="cv-paste-go">${t('اقرأ النص وقيّمه', 'Read and evaluate the text')}</button>
        </details>
        <h2 style="margin-top:22px">${t('بياناتك', 'Your details')}</h2>
        <p class="muted small">${t('بياناتك وشهاداتك اتعبّت من حسابك. اختر صياغات جاهزة وعدّلها، وكل حاجة بتتحفظ على جهازك.', 'Your details and certificates were filled from your account. Pick ready-made phrasing and edit it; everything is saved on your device.')}</p>
        <h3>${t('لغة السيرة الذاتية', 'CV language')}</h3>
        <div class="cv-chips" role="group" aria-label="${t('لغة السيرة الذاتية', 'CV language')}">
          <button type="button" class="cv-chip ${!cvEn() ? 'on' : ''}" data-cv-lang="ar">العربية</button>
          <button type="button" class="cv-chip ${cvEn() ? 'on' : ''}" data-cv-lang="en">English</button>
        </div>
        <p class="muted small">${t('دي لغة السيرة نفسها: العناوين والصياغات الجاهزة والمعاينة وملف PDF. بياناتك المكتوبة تفضل زي ما هي، عدّلها بنفسك لو محتاج.', 'This is the language of the CV itself: headings, ready-made phrasing, preview and PDF. Text you typed stays as is; edit it yourself if needed.')}</p>
        <h3>${t('المجال والمسمى الوظيفي', 'Field and job title')}</h3>
        <div class="cv-grid">
          <label class="cv-field">${t('المجال', 'Field')}<select id="cv-field">${Object.entries(FIELDS).map(([k, v]) => `<option value="${k}" ${state.field === k ? 'selected' : ''}>${en() ? v.en : v.ar}</option>`).join('')}</select></label>
          ${input(t('المسمى الوظيفي المستهدف', 'Target job title'), 'title', state.title)}
        </div>
        <div class="cv-chips">${(cvEn() ? f.titles : f.titlesAr).map(x => `<button type="button" class="cv-chip ${state.title === x ? 'on' : ''}" data-title="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <h3>${t('البيانات الشخصية', 'Personal details')}</h3>
        <div class="cv-grid">
          ${input(t('الاسم الكامل', 'Full name'), 'name', state.name)}
          ${input(t('المدينة / المحافظة', 'City / governorate'), 'city', state.city)}
          ${input(t('البريد الإلكتروني', 'Email'), 'email', state.email, { dir: 'ltr' })}
          ${input(t('رقم الهاتف (واتساب)', 'Phone (WhatsApp)'), 'phone', state.phone, { dir: 'ltr' })}
          ${input('LinkedIn', 'linkedin', state.linkedin, { dir: 'ltr', ph: 'https://linkedin.com/in/...' })}
          ${input('GitHub / Portfolio', 'portfolio', state.portfolio || state.github, { dir: 'ltr', ph: 'https://...' })}
        </div>
        <h3>${t('الملخص المهني — اختر صياغة وعدّلها', 'Professional summary — pick and edit')}</h3>
        ${(cvEn() ? f.summaries.en : f.summaries.ar).map(s => `<button type="button" class="cv-template" data-summary="${esc(s)}">${esc(s)}</button>`).join('')}
        <label class="cv-field full">${t('ملخصك', 'Your summary')}<textarea data-k="summary" rows="3">${esc(state.summary)}</textarea></label>
        <h3>${t('الخبرة والتدريب', 'Experience and training')}</h3>
        <div id="cv-exp">${state.experience.map((e, i) => `
          <div class="cv-entry">
            <div class="cv-grid">
              <label class="cv-field">${t('المسمى', 'Role')}<input data-exp="${i}" data-ek="role" value="${esc(e.role)}"></label>
              <label class="cv-field">${t('الجهة / الشركة', 'Organization / company')}<input data-exp="${i}" data-ek="company" value="${esc(e.company)}"></label>
              <label class="cv-field full">${t('الفترة', 'Period')}<input data-exp="${i}" data-ek="period" value="${esc(e.period)}" placeholder="${cvEn() ? 'e.g. 2025 - Present' : 'مثال: 2025 - حتى الآن'}"></label>
              <label class="cv-field full">${t('إنجازاتك (كل إنجاز في سطر، وحط أرقام لو تقدر)', 'Achievements (one per line, add numbers if you can)')}<textarea data-exp="${i}" data-ek="bullets" rows="3">${esc(e.bullets)}</textarea></label>
            </div>
            <div class="cv-chips">${(cvEn() ? f.bullets.en : f.bullets.ar).map(b => `<button type="button" class="cv-chip" data-bullet="${esc(b)}" data-exp-i="${i}">+ ${esc(b)}</button>`).join('')}</div>
            ${state.experience.length > 1 ? `<button type="button" class="cv-btn secondary small" data-del-exp="${i}">${t('حذف', 'Delete')}</button>` : ''}
          </div>`).join('')}</div>
        <button type="button" class="cv-btn secondary small" id="cv-add-exp">+ ${t('إضافة خبرة', 'Add experience')}</button>
        <h3>${t('التعليم', 'Education')}</h3>
        <div id="cv-edu">${state.education.map((e, i) => `
          <div class="cv-entry"><div class="cv-grid">
            <label class="cv-field">${t('المؤهل', 'Degree')}<input data-edu="${i}" data-ek="degree" value="${esc(e.degree)}"></label>
            <label class="cv-field">${t('الجامعة / المدرسة', 'University / school')}<input data-edu="${i}" data-ek="school" value="${esc(e.school)}"></label>
            <label class="cv-field full">${t('سنة التخرج / الفترة', 'Graduation year / period')}<input data-edu="${i}" data-ek="period" value="${esc(e.period)}"></label>
          </div>
          ${state.education.length > 1 ? `<button type="button" class="cv-btn secondary small" data-del-edu="${i}">${t('حذف', 'Delete')}</button>` : ''}
          </div>`).join('')}</div>
        <button type="button" class="cv-btn secondary small" id="cv-add-edu">+ ${t('إضافة تعليم', 'Add education')}</button>
        <h3>${t('المهارات — اختر من الجاهز', 'Skills — pick from suggestions')}</h3>
        <div class="cv-chips">${f.skills.map(s => `<button type="button" class="cv-chip ${state.skills.includes(s) ? 'on' : ''}" data-skill="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <label class="cv-field full">${t('مهارات إضافية (افصل بينها بفاصلة)', 'Extra skills (comma-separated)')}<input data-k="extraSkills" value="${esc(state.extraSkills)}"></label>
        <h3>${t('شهاداتك من NGD Academy', 'Your NGD Academy certificates')}</h3>
        ${certs.length ? certs.map(c => `
          <label class="cv-cert-row"><input type="checkbox" data-cert="${esc(c.id)}" ${state.includeCerts[c.id] !== false ? 'checked' : ''}>
          <span><strong>🎓 ${esc(c.title)}</strong><br><span class="muted small">${c.score ? c.score + '% · ' : ''}${esc(c.date || '')}${c.serial ? ' · ' + esc(c.serial) : ''}</span></span></label>`).join('')
          : `<p class="muted small">${t('لا شهادات بعد؛ أكمل كورسًا واجتز امتحانه النهائي وستظهر شهادتك هنا تلقائيًا.', 'No certificates yet; finish a course and pass its final exam and your certificate will appear here automatically.')}</p>`}
        <label class="cv-field full">${t('شهادات ودورات إضافية (كل واحدة في سطر)', 'Extra certificates and courses (one per line)')}<textarea data-k="extraCerts" rows="3" placeholder="${t('مثال: OSHA — السلامة والصحة المهنية (30 ساعة)', 'e.g. OSHA — General Industry Safety (30 hours)')}">${esc(state.extraCerts || '')}</textarea></label>
        <h3>${t('اللغات', 'Languages')}</h3>
        <label class="cv-field full"><input data-k="languages" value="${esc(state.languages)}" placeholder="${cvEn() ? 'e.g. Arabic (native), English (good)' : 'مثال: العربية (لغة أم)، الإنجليزية (جيد)'}"></label>
        <h3>${t('مطابقة إعلان وظيفة', 'Job-ad matching')}</h3>
        <label class="cv-field full">${t('الصق نص إعلان الوظيفة هنا', 'Paste the job ad text here')}<textarea data-k="jobAd" rows="5" placeholder="${t('الصق متطلبات الوظيفة ومهاراتها…', 'Paste the job requirements and skills…')}">${esc(state.jobAd)}</textarea></label>
        <div id="cv-match"></div>
      </section>
      <div class="cv-preview-wrap">
        <section class="cv-panel" id="cv-score-panel" aria-label="${t('تقييم السيرة الذاتية', 'CV evaluation')}">
          <h2>${t('تقييم سيرتك ودرجة ATS', 'Your CV evaluation & ATS score')}</h2>
          <div id="cv-score"></div>
          <div class="cv-actions">
            <button type="button" class="cv-btn" id="cv-pdf">⬇ ${t('تنزيل PDF', 'Download PDF')}</button>
            <button type="button" class="cv-btn secondary" id="cv-copy">${t('نسخ النص', 'Copy text')}</button>
            <a class="cv-btn secondary" href="student.html">${t('رجوع للوحة الطالب', 'Back to dashboard')}</a>
          </div>
          <p class="muted small">${t('التنزيل يفتح نافذة الطباعة؛ اختر «حفظ كـ PDF». الصيغة عمود واحد بعناوين قياسية عشان أنظمة ATS تقراها صح.', 'Download opens the print dialog; choose “Save as PDF”. Single-column format with standard headings so ATS systems parse it correctly.')}</p>
        </section>
        <div style="height:16px"></div>
        <div id="cv-preview">${previewHtml()}</div>
      </div>
    </div>`;
  }

  function actionButton(a) {
    if (!a) return '';
    return `<button type="button" class="cv-fix-btn" data-fix="${esc(a.id)}" ${a.target ? `data-target="${esc(a.target)}"` : ''}>${t('طبّق الإصلاح', 'Apply fix')}</button>`;
  }
  function renderScore() {
    const ev = evaluate();
    const { score, cats, fixes, match } = ev;
    const box = document.getElementById('cv-score');
    if (box) box.innerHTML = `
      <div class="cv-score"><div class="cv-score-ring" style="--p:${score}"><span>${score}%</span></div>
      <p class="muted">${score >= 85 ? t('ممتاز، سيرتك جاهزة تقريبًا للتقديم.', 'Excellent, your CV is almost ready to apply.') : score >= 60 ? t('جيد، كمّل خطوات الإصلاح تحت.', 'Good, complete the fix steps below.') : t('لسه محتاجة شغل، امشِ على خطوات الإصلاح خطوة خطوة.', 'Needs work; follow the fix steps one by one.')}
      <br><span class="small">${ev.pts}/${ev.max} ${t('نقطة في الفحص', 'checklist points')} · ${ev.words} ${t('كلمة', 'words')}</span></p></div>
      ${fixes.length ? `<h3 class="cv-subhead">${t('أهم خطوات الإصلاح', 'Top fix steps')}</h3>
      <ol class="cv-fixes">${fixes.map(f => `<li><div><strong>${esc(f.label)}</strong> <span class="muted small">(${esc(f.cat)} · −${f.lost})</span><br><span class="muted">${esc(f.fix)}</span></div>${actionButton(f.action)}</li>`).join('')}</ol>` : ''}
      <h3 class="cv-subhead">${t('قائمة الفحص المفصلة', 'Detailed checklist')}</h3>
      ${cats.map(cat => `<div class="cv-cat">
        <div class="cv-cat-head"><strong>${esc(cat.label)}</strong><span>${cat.max ? cat.pct + '%' : t('غير مقاس', 'not measured')}</span></div>
        <div class="cv-bar"><span style="width:${cat.pct}%"></span></div>
        <ul class="cv-checks">${cat.checks.map(c => `<li class="${c.status === 'pass' ? 'ok' : c.status === 'warn' ? 'warn' : c.status === 'na' ? 'na' : 'bad'}">
          ${esc(c.label)} <span class="muted small">${c.status === 'na' ? '' : `${c.pts}/${c.max}`}</span>
          ${c.status !== 'pass' ? `<br><span class="muted small">${esc(c.fix)}</span> ${actionButton(c.action)}` : ''}
        </li>`).join('')}</ul></div>`).join('')}`;
    const m = document.getElementById('cv-match');
    if (m) m.innerHTML = match ? `
      <p><strong>${t('نسبة المطابقة', 'Match rate')}: ${match.pct}%</strong> (${match.matched.length}/${match.kws.length} ${t('كلمة مفتاحية', 'keywords')})</p>
      <div class="cv-bar big"><span style="width:${match.pct}%"></span></div>
      ${match.matched.length ? `<p class="muted small">${t('موجودة في سيرتك', 'Found in your CV')}:</p><div class="cv-kw">${match.matched.map(k => `<span>${esc(k)}</span>`).join('')}</div>` : ''}
      ${match.missing.length ? `<p class="muted small">${t('ناقصة — اضغط أي كلمة عندك فعلًا عشان تضيفها لمهاراتك، وما تضيفش حاجة مش عندك', 'Missing — click any keyword you truly have to add it to your skills; never add what you do not have')}:</p>
      <div class="cv-kw miss">${match.missing.map(k => `<button type="button" data-add-kw="${esc(k)}" title="${t('إضافة لمهاراتي', 'Add to my skills')}">+ ${esc(k)}</button>`).join('')}</div>` : ''}`
      : `<p class="muted small">${t('بعد اللصق هتظهر نسبة المطابقة والكلمات الناقصة.', 'After pasting, the match rate and missing keywords will appear.')}</p>`;
    const pv = document.getElementById('cv-preview');
    if (pv) pv.innerHTML = previewHtml();
    bindScoreActions();
  }
  function focusField(name) {
    const el = app.querySelector(`[data-k="${name}"]`);
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus({ preventScroll: true }); }
  }
  function bindScoreActions() {
    app.querySelectorAll('[data-fix]').forEach(b => b.onclick = () => {
      const id = b.dataset.fix, f = FIELDS[state.field];
      if (id === 'focus') focusField(b.dataset.target);
      else if (id === 'focusJob') focusField('jobAd');
      else if (id === 'focusExp') { const el = app.querySelector('[data-exp="0"]'); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus({ preventScroll: true }); }
      else if (id === 'focusEdu') { const el = app.querySelector('[data-edu="0"]'); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus({ preventScroll: true }); }
      else if (id === 'addSummary') { state.summary = (cvEn() ? f.summaries.en : f.summaries.ar)[0]; save(); render(); focusField('summary'); }
      else if (id === 'addLanguages') {
        state.languages = cvEn() ? 'Arabic (native), English (good)' : 'العربية (لغة أم)، الإنجليزية (جيد)';
        save(); render(); focusField('languages');
      }
      else if (id === 'addBullet') {
        const e = state.experience[0];
        const tpl = (cvEn() ? f.bullets.en : f.bullets.ar).find(x => !e.bullets.includes(x));
        if (tpl) e.bullets = (e.bullets.trim() ? e.bullets.trim() + '\n' : '') + tpl;
        save(); render();
        const el = app.querySelector('[data-exp="0"][data-ek="bullets"]');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus({ preventScroll: true });
      }
      else if (id === 'addNumbers') {
        const e = state.experience[0];
        const hint = cvEn() ? ' [add a number: how many / what %]' : ' [ضيف رقم: كم / كم %]';
        const lines = e.bullets.split('\n');
        const i = lines.findIndex(l => l.trim() && !/\d/.test(l));
        if (i >= 0) lines[i] = lines[i].trim() + hint;
        else lines.push((cvEn() ? 'Achieved [result] for [number] clients/projects' : 'حققت [نتيجة] لعدد [رقم] عميل/مشروع'));
        e.bullets = lines.join('\n'); save(); render();
        const el = app.querySelector('[data-exp="0"][data-ek="bullets"]');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus({ preventScroll: true });
      }
    });
    app.querySelectorAll('[data-add-kw]').forEach(b => b.onclick = () => {
      const kw = b.dataset.addKw;
      const cur = state.extraSkills.split(/[,،]/).map(x => x.trim()).filter(Boolean);
      if (!cur.some(x => x.toLowerCase() === kw.toLowerCase()) &&
          !state.skills.some(x => x.toLowerCase() === kw.toLowerCase())) {
        state.extraSkills = [...cur, kw].join(', ');
      }
      save(); render();
      document.getElementById('cv-match')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
  function refresh() { save(); renderScore(); }
  function render() {
    document.documentElement.lang = lang;
    document.documentElement.dir = en() ? 'ltr' : 'rtl';
    document.getElementById('cv-title').textContent = t('اعمل سيرتك الذاتية بنظام ATS', 'Build your ATS-friendly CV');
    document.getElementById('cv-intro').textContent = t('ارفع سيرتك الجاهزة PDF أو Word وهنقرأ بياناتها ونقيّمها بدرجة وقائمة فحص وخطوات إصلاح، أو اعمل واحدة من الصفر بصياغات جاهزة. وشهاداتك من الأكاديمية تتضاف تلقائيًا.', 'Upload your ready CV as PDF or Word and we will read its data and evaluate it with a score, checklist and fix steps, or build one from scratch with ready-made phrasing. Your academy certificates are added automatically.');
    document.getElementById('cv-brand-sub').textContent = t('أداة عمل CV بنظام ATS', 'ATS CV Builder');
    document.getElementById('cv-nav-dashboard').textContent = t('لوحة الطالب', 'Student dashboard');
    document.getElementById('cv-nav-courses').textContent = t('الكورسات العامة', 'Public courses');
    document.getElementById('logout').textContent = t('تسجيل الخروج', 'Sign out');
    document.getElementById('cv-lang').textContent = en() ? 'العربية' : 'English';
    app.innerHTML = fieldHtml();
    bind(); renderScore();
  }
  function bind() {
    const drop = document.getElementById('cv-drop');
    const fileInput = document.getElementById('cv-file');
    if (drop && fileInput) {
      drop.addEventListener('click', () => fileInput.click());
      drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
      ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
      ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
      drop.addEventListener('drop', e => {
        const file = e.dataTransfer?.files?.[0];
        if (file) handleCvFile(file, document.getElementById('cv-upload-status'));
      });
      fileInput.addEventListener('change', () => {
        if (fileInput.files[0]) handleCvFile(fileInput.files[0], document.getElementById('cv-upload-status'));
        fileInput.value = '';
      });
    }
    const pasteGo = document.getElementById('cv-paste-go');
    if (pasteGo) pasteGo.onclick = () => {
      const text = document.getElementById('cv-paste-text').value;
      finishImport(text, { fileName: t('نص ملصوق', 'Pasted text'), ext: 'txt', pages: 0 },
        msg => { document.getElementById('cv-upload-status').innerHTML = msg; });
    };
    app.querySelectorAll('[data-k]').forEach(el => el.addEventListener('input', () => { state[el.dataset.k] = el.value; refresh(); }));
    app.querySelectorAll('[data-exp]').forEach(el => el.addEventListener('input', () => { state.experience[+el.dataset.exp][el.dataset.ek] = el.value; refresh(); }));
    app.querySelectorAll('[data-edu]').forEach(el => el.addEventListener('input', () => { state.education[+el.dataset.edu][el.dataset.ek] = el.value; refresh(); }));
    app.querySelectorAll('[data-cv-lang]').forEach(b => b.onclick = () => {
      const next = b.dataset.cvLang;
      if (next === state.cvLang) return;
      const from = state.cvLang === 'en' ? 'en' : 'ar';
      /* Swap ready-made phrasing the student picked; never touch typed text */
      Object.values(FIELDS).forEach(f => {
        const fromTitles = from === 'en' ? f.titles : f.titlesAr;
        const toTitles = next === 'en' ? f.titles : f.titlesAr;
        const ti = fromTitles.indexOf(state.title);
        if (ti >= 0) state.title = toTitles[ti];
        const si = f.summaries[from].indexOf(state.summary.trim());
        if (si >= 0) state.summary = f.summaries[next][si];
        state.experience.forEach(e => {
          e.bullets = e.bullets.split('\n').map(line => {
            const bi = f.bullets[from].indexOf(line.trim());
            return bi >= 0 ? f.bullets[next][bi] : line;
          }).join('\n');
        });
      });
      if (profileNames[from] && state.name === profileNames[from] && profileNames[next]) state.name = profileNames[next];
      state.cvLang = next; save(); render();
    });
    document.getElementById('cv-field').addEventListener('change', e => { state.field = e.target.value; save(); render(); });
    app.querySelectorAll('[data-title]').forEach(b => b.onclick = () => { state.title = b.dataset.title; save(); render(); });
    app.querySelectorAll('[data-summary]').forEach(b => b.onclick = () => { state.summary = b.dataset.summary; save(); render(); });
    app.querySelectorAll('[data-bullet]').forEach(b => b.onclick = () => {
      const e = state.experience[+b.dataset.expI];
      e.bullets = (e.bullets.trim() ? e.bullets.trim() + '\n' : '') + b.dataset.bullet;
      save(); render();
    });
    app.querySelectorAll('[data-skill]').forEach(b => b.onclick = () => {
      const s = b.dataset.skill;
      state.skills = state.skills.includes(s) ? state.skills.filter(x => x !== s) : [...state.skills, s];
      save(); render();
    });
    app.querySelectorAll('[data-cert]').forEach(c => c.addEventListener('change', () => { state.includeCerts[c.dataset.cert] = c.checked; refresh(); }));
    app.querySelectorAll('[data-del-exp]').forEach(b => b.onclick = () => { state.experience.splice(+b.dataset.delExp, 1); save(); render(); });
    app.querySelectorAll('[data-del-edu]').forEach(b => b.onclick = () => { state.education.splice(+b.dataset.delEdu, 1); save(); render(); });
    document.getElementById('cv-add-exp').onclick = () => { state.experience.push({ role: '', company: '', period: '', bullets: '' }); save(); render(); };
    document.getElementById('cv-add-edu').onclick = () => { state.education.push({ degree: '', school: '', period: '' }); save(); render(); };
    document.getElementById('cv-pdf').onclick = () => {
      const w = window.open('', '_blank');
      if (!w) { window.print(); return; }
      w.document.write(`<!doctype html><html lang="${state.cvLang || lang}" dir="${cvEn() ? 'ltr' : 'rtl'}"><head><meta charset="utf-8">
        <base href="${location.href}">
        <title>${esc(state.name || 'CV')} - CV</title>
        <link rel="stylesheet" href="assets/cv-builder.css?v=20261225-cv4-fix">
        <style>@page{size:A4;margin:13mm}body{margin:0;background:#fff}
        .cv-preview{border:0;box-shadow:none;border-radius:0;min-height:0;padding:0}
        .cv-sec{break-inside:avoid}</style></head>
        <body>${previewHtml()}<script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>`);
      w.document.close();
    };
    document.getElementById('cv-copy').onclick = async e => {
      try { await navigator.clipboard.writeText(cvText()); e.target.textContent = t('اتنسخ ✓', 'Copied ✓'); }
      catch (_) { e.target.textContent = t('تعذر النسخ', 'Copy failed'); }
      setTimeout(render, 1600);
    };
  }

  document.getElementById('cv-lang').addEventListener('click', () => {
    lang = en() ? 'ar' : 'en';
    try { localStorage.setItem('ngd-lang', lang); } catch (_) {}
    render();
  });
  document.getElementById('logout').addEventListener('click', () => NGDPortal.signOut());

  window.__NGDCV = { parseCvText, evaluate: () => evaluate(), getState: () => state };
  (async () => {
    user = await NGDPortal.requireUser();
    if (!user) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key()) || 'null'); } catch (_) {}
    state = { ...blank(), ...(saved || {}) };
    if (!Array.isArray(state.experience) || !state.experience.length) state.experience = blank().experience;
    if (!Array.isArray(state.education) || !state.education.length) state.education = blank().education;
    if (!Array.isArray(state.skills)) state.skills = [];
    state.includeCerts = state.includeCerts || {};
    if (state.cvLang !== 'ar' && state.cvLang !== 'en') state.cvLang = lang;

    /* Prefill from the student profile (only empty fields) */
    try {
      const { data: p } = await db.from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (p) {
        profileNames = { ar: p.full_name_ar || '', en: p.full_name || '' };
        if (!state.name) state.name = (cvEn() ? p.full_name || p.full_name_ar : p.full_name_ar || p.full_name) || '';
        if (!state.phone) state.phone = p.phone || '';
        if (!state.city) state.city = [p.city, p.governorate].filter(Boolean).join('، ');
        if (!state.linkedin) state.linkedin = p.linkedin_url || '';
        if (!state.portfolio) state.portfolio = p.portfolio_url || p.github_url || '';
        if (!state.title && p.current_job) state.title = p.current_job;
        if (!state.education[0].degree && p.education_level) state.education[0].degree = p.education_level + (p.faculty_specialization ? ' — ' + p.faculty_specialization : '');
        if (!state.education[0].school && p.institution) state.education[0].school = p.institution;
        if (!state.education[0].period && p.study_year_or_graduation_year) state.education[0].period = p.study_year_or_graduation_year;
        if (!state.languages && p.languages) state.languages = p.languages;
        if (!state.extraSkills && p.skills) state.extraSkills = p.skills;
      }
    } catch (_) {}
    if (!state.email) state.email = user.email || '';
    if (!state.name) state.name = user.user_metadata?.full_name || user.user_metadata?.name || '';

    /* Academy certificates: server first, local portal states as fallback */
    const byId = new Map();
    try {
      const { data } = await db.from('ngd_certificates').select('serial,course_id,course_title,student_name,score,issued_at');
      (data || []).forEach(c => byId.set(c.course_id || c.serial, {
        id: c.course_id || c.serial, title: c.course_title || c.course_id,
        score: c.score, serial: c.serial, date: String(c.issued_at || '').slice(0, 10)
      }));
    } catch (_) {}
    try {
      (window.NGD_RECORDED_COURSES?.courses || []).forEach(c => {
        if (byId.has(c.id)) return;
        const st = JSON.parse(localStorage.getItem(`ngd-recorded-${user.id}-${c.id}`) || 'null');
        if (st?.certificate) byId.set(c.id, {
          id: c.id, title: st.certificate.course || c.titleAr || c.title,
          score: st.certificate.score, serial: st.certificate.serial, date: st.certificate.date || ''
        });
      });
    } catch (_) {}
    certs = [...byId.values()];
    save(); render();
  })();
})();
