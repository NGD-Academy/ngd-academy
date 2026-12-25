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
        ar: ['خريج حديث منظم وسريع التعلم، أبحث عن فرصة بداية مهنية أطبق فيها مهاراتي وأطوّرها داخل فريق عمل محترف.',
             'شخص ملتزم ودقيق، أجيد العمل الجماعي وإدارة الوقت، وأطوّر مهاراتي باستمرار من خلال كورسات تدريبية معتمدة.'],
        en: ['Organized, fast-learning fresh graduate seeking an entry-level opportunity to apply and grow my skills within a professional team.',
             'Committed and detail-oriented, strong in teamwork and time management, continuously developing my skills through certified training courses.'] },
      bullets: {
        ar: ['نظّمت مهام يومية وتابعت تنفيذها بدقة والتزام بالمواعيد', 'تعاونت مع فريق عمل لإنجاز مهام مشتركة وتحقيق أهداف محددة', 'استخدمت أدوات رقمية لتنظيم البيانات ومتابعة التقدم'],
        en: ['Organized daily tasks and followed up on execution accurately and on time', 'Collaborated with a team to complete shared tasks and meet defined goals', 'Used digital tools to organize data and track progress'] },
      skills: ['Microsoft Excel', 'Microsoft Word', 'Time Management', 'Teamwork', 'Communication', 'Problem Solving', 'Data Entry', 'Email Writing'] },
    programming: { ar: 'برمجة وتطوير ويب', en: 'Programming & web development',
      titles: ['Junior Web Developer', 'Front-End Developer', 'Software Developer Trainee'],
      titlesAr: ['مطوّر ويب مبتدئ', 'مطوّر واجهات أمامية', 'متدرب تطوير برمجيات'],
      summaries: {
        ar: ['مطوّر ويب مبتدئ أبني صفحات وتطبيقات ويب متجاوبة باستخدام HTML وCSS وJavaScript، وأطوّر مهاراتي بمشاريع عملية مستمرة.',
             'مهتم بتطوير البرمجيات وحل المشكلات بالكود، أجيد أساسيات البرمجة وبناء واجهات استخدام نظيفة وسريعة.'],
        en: ['Junior web developer building responsive websites and web apps with HTML, CSS and JavaScript, growing through continuous hands-on projects.',
             'Passionate about software development and solving problems with code, with solid programming fundamentals and clean, fast user interfaces.'] },
      bullets: {
        ar: ['بنيت صفحات ويب متجاوبة تعمل على الموبايل والكمبيوتر', 'حوّلت تصميمات جاهزة إلى كود HTML وCSS نظيف ومنظم', 'استخدمت Git لإدارة نسخ المشروع ومتابعة التعديلات'],
        en: ['Built responsive web pages that work on mobile and desktop', 'Turned ready designs into clean, organized HTML and CSS code', 'Used Git for version control and tracking project changes'] },
      skills: ['HTML', 'CSS', 'JavaScript', 'Git', 'GitHub', 'Responsive Design', 'Python', 'Problem Solving', 'REST API', 'VS Code'] },
    design: { ar: 'تصميم وجرافيك', en: 'Design & graphics',
      titles: ['Junior Graphic Designer', 'Social Media Designer', 'AI Design Specialist'],
      titlesAr: ['مصمم جرافيك مبتدئ', 'مصمم سوشيال ميديا', 'أخصائي تصميم بالذكاء الاصطناعي'],
      summaries: {
        ar: ['مصمم جرافيك أبتكر تصميمات سوشيال ميديا جذابة بأدوات التصميم والذكاء الاصطناعي، مع اهتمام بالهوية البصرية وتناسق الألوان.',
             'مصمم مبدع سريع التنفيذ، أحوّل الأفكار إلى تصميمات واضحة تخدم هدف التسويق وتلفت انتباه الجمهور.'],
        en: ['Graphic designer creating eye-catching social media designs with design and AI tools, with strong attention to visual identity and color harmony.',
             'Creative, fast designer turning ideas into clear designs that serve marketing goals and capture audience attention.'] },
      bullets: {
        ar: ['صمّمت منشورات سوشيال ميديا بهوية بصرية موحدة', 'استخدمت أدوات ذكاء اصطناعي لتوليد أفكار وتصميمات أسرع', 'عدّلت التصميمات بناءً على ملاحظات العميل حتى الاعتماد النهائي'],
        en: ['Designed social media posts with a unified visual identity', 'Used AI tools to generate ideas and designs faster', 'Revised designs based on client feedback until final approval'] },
      skills: ['Photoshop', 'Illustrator', 'Canva', 'AI Design Tools', 'Social Media Design', 'Branding', 'Color Theory', 'Typography'] },
    marketing: { ar: 'تسويق وكتابة محتوى', en: 'Marketing & content writing',
      titles: ['Content Writer', 'Social Media Specialist', 'Digital Marketing Trainee'],
      titlesAr: ['كاتب محتوى', 'أخصائي سوشيال ميديا', 'متدرب تسويق رقمي'],
      summaries: {
        ar: ['كاتب محتوى أكتب منشورات ومقالات تسويقية تجذب الجمهور وتخدم هدف العلامة التجارية، مع فهم لأساسيات التسويق الرقمي.',
             'متخصص سوشيال ميديا مبتدئ، أخطط للمحتوى وأكتبه وأتابع تفاعل الجمهور لتحسين النتائج باستمرار.'],
        en: ['Content writer creating marketing posts and articles that engage audiences and serve brand goals, with solid digital marketing fundamentals.',
             'Junior social media specialist who plans and writes content and tracks audience engagement to continuously improve results.'] },
      bullets: {
        ar: ['كتبت محتوى سوشيال ميديا زاد تفاعل الجمهور مع الصفحة', 'أعددت خطة محتوى شهرية بأفكار متنوعة لكل منصة', 'حلّلت أداء المنشورات وعدّلت الأسلوب بناءً على النتائج'],
        en: ['Wrote social media content that increased audience engagement', 'Prepared a monthly content plan with varied ideas per platform', 'Analyzed post performance and adjusted style based on results'] },
      skills: ['Content Writing', 'Social Media Marketing', 'Copywriting', 'SEO Basics', 'Content Planning', 'Facebook Ads', 'Market Research', 'Storytelling'] },
    hr: { ar: 'موارد بشرية وإدارة', en: 'HR & administration',
      titles: ['HR Trainee', 'HR Coordinator', 'Administrative Assistant'],
      titlesAr: ['متدرب موارد بشرية', 'منسق موارد بشرية', 'مساعد إداري'],
      summaries: {
        ar: ['مهتم بمجال الموارد البشرية، أجيد التنظيم والتواصل ومتابعة المهام، وأطوّر مهاراتي في التوظيف والتدريب وإدارة الأفراد.',
             'شخص منظم ودقيق في الأعمال الإدارية، أتابع الملفات والمواعيد وأدعم فرق العمل لتحقيق أهدافها بكفاءة.'],
        en: ['Interested in human resources, strong in organization, communication and follow-up, developing skills in recruitment, training and people management.',
             'Organized and accurate in administrative work, tracking files and schedules and supporting teams to achieve their goals efficiently.'] },
      bullets: {
        ar: ['تابعت ملفات وبيانات منظمة وحافظت على تحديثها باستمرار', 'نسّقت مواعيد واجتماعات وتابعت تنفيذ القرارات', 'ساعدت في تنظيم فعاليات وتدريبات ومتابعة الحضور'],
        en: ['Tracked organized files and data and kept them continuously updated', 'Coordinated schedules and meetings and followed up on decisions', 'Helped organize events and trainings and track attendance'] },
      skills: ['Recruitment Basics', 'Microsoft Excel', 'Data Entry', 'Communication', 'Organization', 'Interview Scheduling', 'Team Coordination', 'Report Writing'] },
    business: { ar: 'أعمال ومهارات مهنية', en: 'Business & professional skills',
      titles: ['Business Development Trainee', 'Operations Assistant', 'Customer Support Specialist'],
      titlesAr: ['متدرب تطوير أعمال', 'مساعد عمليات', 'أخصائي دعم عملاء'],
      summaries: {
        ar: ['مهتم بتطوير الأعمال وخدمة العملاء، أجيد التواصل والإقناع وحل المشكلات، وأبحث عن فرصة للنمو داخل شركة طموحة.',
             'شخص عملي منظم، أفهم أساسيات إدارة الأعمال والتسويق، وأركز على تحقيق نتائج قابلة للقياس.'],
        en: ['Interested in business development and customer service, strong in communication, persuasion and problem solving, seeking growth in an ambitious company.',
             'Practical and organized, with business management and marketing fundamentals, focused on measurable results.'] },
      bullets: {
        ar: ['تواصلت مع عملاء وتابعت طلباتهم حتى إتمامها بنجاح', 'ساعدت في تنظيم عمليات يومية وتقليل الأخطاء والتأخير', 'أعددت تقارير متابعة بسيطة لقياس الأداء والنتائج'],
        en: ['Communicated with customers and followed up on their requests to successful completion', 'Helped organize daily operations and reduce errors and delays', 'Prepared simple follow-up reports to measure performance and results'] },
      skills: ['Customer Service', 'Communication', 'Microsoft Excel', 'Sales Basics', 'Negotiation', 'Problem Solving', 'Time Management', 'Presentation Skills'] }
  };

  const STOP = new Set(('the and for with you your are will this that from have has our their they them then than into about work team years year experience skills ability strong good excellent required requirements job role candidate including using use used day days per all any can who what when where which while within across plus etc able well must should would could may also more most other such only over under between through during before after each both few own same so too very just'.split(' '))
    .concat('في من إلى على أن إن ما لا لم لن هو هي كان كانت يكون تكون مع عن عند لدى بين غير كل أي هذا هذه ذلك تلك الذي التي الذين وهو وهي كما لقد قد يتم تم تكون يكون لديك لديه لديها نحن أنت أنتم خبرة سنوات سنة العمل فريق مهارات قدرة جيد ممتاز مطلوب وظيفة مرشح شامل استخدام يوم أيام'.split(' ')));
  const VERBS = /^(built|designed|wrote|organized|managed|developed|created|led|improved|increased|reduced|coordinated|prepared|analyzed|used|helped|tracked|communicated|بنيت|صمّمت|صممت|كتبت|نظّمت|نظمت|أدرت|طوّرت|طورت|أنشأت|قُدت|حسّنت|حسنت|زدت|قلّلت|نسّقت|نسقت|أعددت|حلّلت|حللت|استخدمت|ساعدت|تابعت|تواصلت|حوّلت|عدّلت|تعاونت)/i;

  let user = null, certs = [], state = null;

  const blank = () => ({
    cvLang: lang, field: 'general', name: '', title: '', email: '', phone: '', city: '',
    linkedin: '', github: '', portfolio: '', summary: '',
    experience: [{ role: '', company: '', period: '', bullets: '' }],
    education: [{ degree: '', school: '', period: '' }],
    skills: [], extraSkills: '', languages: '', jobAd: '', includeCerts: {}
  });
  const key = () => `ngd-cv-${user.id}`;
  const save = () => { try { localStorage.setItem(key(), JSON.stringify(state)); } catch (_) {} };
  const skillsList = () => [...state.skills, ...state.extraSkills.split(/[,،\n]/).map(s => s.trim()).filter(Boolean)];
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
    sec('المهارات', 'Skills', skillsList().join(' · '));
    sec('الشهادات', 'Certificates', includedCerts()
      .map(c => `${c.title} — NGD Academy${c.score ? ' · ' + c.score + '%' : ''}${c.date ? ' · ' + c.date : ''}${c.serial ? ' · ' + (L ? 'Verification' : 'رقم التحقق') + ': ' + c.serial : ''}`).join('\n'));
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
  function atsScore() {
    const bullets = state.experience.flatMap(e => e.bullets.split('\n').map(s => s.trim()).filter(Boolean));
    const m = matchInfo();
    const checks = [
      [t('البريد ورقم الهاتف موجودان', 'Email and phone are present'), /.+@.+\..+/.test(state.email) && state.phone.replace(/\D/g, '').length >= 10, 15],
      [t('مسمى وظيفي واضح', 'Clear job title'), state.title.trim().length >= 3, 5],
      [t('ملخص مهني كافٍ', 'Sufficient professional summary'), state.summary.trim().length >= 80, 10],
      [t('خبرة أو تدريب واحد على الأقل', 'At least one experience or training entry'), state.experience.some(e => e.role.trim() && e.company.trim()), 15],
      [t('نقاط خبرة بأرقام ونتائج', 'Experience bullets with numbers and results'), bullets.some(b => /\d/.test(b)), 10],
      [t('نقاط تبدأ بأفعال قوية', 'Bullets start with strong action verbs'), bullets.length > 0 && bullets.filter(b => VERBS.test(b)).length >= Math.ceil(bullets.length / 2), 5],
      [t('6 مهارات على الأقل', 'At least 6 skills'), skillsList().length >= 6, 10],
      [t('التعليم مكتمل', 'Education is complete'), state.education.some(e => e.degree.trim() && e.school.trim()), 10],
      [t('شهادات الأكاديمية مضافة', 'Academy certificates added'), includedCerts().length > 0, 5],
      [m ? t('مطابقة كلمات إعلان الوظيفة 60٪ فأكثر', 'Job-ad keyword match of 60% or more') : t('الصق إعلان وظيفة لقياس المطابقة', 'Paste a job ad to measure matching'), Boolean(m && m.pct >= 60), 15]
    ];
    return { score: checks.reduce((a, c) => a + (c[1] ? c[2] : 0), 0), checks, match: m };
  }

  function previewHtml() {
    const L = cvEn();
    const contact = [state.email, state.phone, state.city, state.linkedin, state.github, state.portfolio].filter(Boolean).join(' | ');
    const sec = (title, body) => body ? `<h2>${title}</h2>${body}` : '';
    const exp = state.experience.filter(e => e.role || e.company).map(e => `
      <div class="cv-item-head"><span>${esc(e.role)}${e.company ? ' — ' + esc(e.company) : ''}</span><span>${esc(e.period)}</span></div>
      ${e.bullets.trim() ? `<ul>${e.bullets.split('\n').map(s => s.trim()).filter(Boolean).map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`).join('');
    const edu = state.education.filter(e => e.degree || e.school).map(e => `
      <div class="cv-item-head"><span>${esc(e.degree)}</span><span>${esc(e.period)}</span></div>
      ${e.school ? `<p class="cv-item-sub">${esc(e.school)}</p>` : ''}`).join('');
    const certHtml = includedCerts().map(c => `
      <div class="cv-item-head"><span>${esc(c.title)} — NGD Academy</span><span>${esc(c.date || '')}</span></div>
      <p class="cv-item-sub">${L ? 'Certificate' : 'شهادة'}${c.score ? ` · ${c.score}%` : ''}${c.serial ? ` · ${L ? 'Verification' : 'رقم التحقق'}: ${esc(c.serial)}` : ''}</p>`).join('');
    return `<div class="cv-preview" dir="${L ? 'ltr' : 'rtl'}">
      <h1>${esc(state.name || (L ? 'Your Name' : 'اسمك'))}</h1>
      ${state.title ? `<p class="cv-role">${esc(state.title)}</p>` : ''}
      ${contact ? `<p class="cv-contact" dir="auto">${esc(contact)}</p>` : ''}
      ${sec(L ? 'Professional Summary' : 'الملخص المهني', state.summary.trim() ? `<p>${esc(state.summary)}</p>` : '')}
      ${sec(L ? 'Experience' : 'الخبرة', exp)}
      ${sec(L ? 'Education' : 'التعليم', edu)}
      ${sec(L ? 'Skills' : 'المهارات', skillsList().length ? `<p>${esc(skillsList().join(' · '))}</p>` : '')}
      ${sec(L ? 'Certificates' : 'الشهادات', certHtml)}
      ${sec(L ? 'Languages' : 'اللغات', state.languages.trim() ? `<p>${esc(state.languages)}</p>` : '')}
    </div>`;
  }

  function fieldHtml() {
    const f = FIELDS[state.field];
    const input = (label, name, val, opts = {}) => `<label class="cv-field ${opts.full ? 'full' : ''}">${label}<input data-k="${name}" value="${esc(val)}" ${opts.dir ? `dir="${opts.dir}"` : ''} placeholder="${esc(opts.ph || '')}"></label>`;
    return `
    <div class="cv-layout">
      <section class="cv-panel" aria-label="${t('بيانات السيرة الذاتية', 'CV details')}">
        <h2>${t('بياناتك', 'Your details')}</h2>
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
        <h3>${t('اللغات', 'Languages')}</h3>
        <label class="cv-field full"><input data-k="languages" value="${esc(state.languages)}" placeholder="${cvEn() ? 'e.g. Arabic (native), English (good)' : 'مثال: العربية (لغة أم)، الإنجليزية (جيد)'}"></label>
        <h3>${t('مطابقة إعلان وظيفة', 'Job-ad matching')}</h3>
        <label class="cv-field full">${t('الصق نص إعلان الوظيفة هنا', 'Paste the job ad text here')}<textarea data-k="jobAd" rows="5" placeholder="${t('الصق متطلبات الوظيفة ومهاراتها…', 'Paste the job requirements and skills…')}">${esc(state.jobAd)}</textarea></label>
        <div id="cv-match"></div>
      </section>
      <div class="cv-preview-wrap">
        <section class="cv-panel" aria-label="${t('درجة ATS', 'ATS score')}">
          <h2>${t('درجة ATS', 'ATS score')}</h2>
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

  function renderScore() {
    const { score, checks, match } = atsScore();
    const box = document.getElementById('cv-score');
    if (box) box.innerHTML = `
      <div class="cv-score"><div class="cv-score-ring" style="--p:${score}"><span>${score}%</span></div>
      <p class="muted">${score >= 85 ? t('ممتاز، سيرتك جاهزة تقريبًا للتقديم.', 'Excellent, your CV is almost ready to apply.') : score >= 60 ? t('جيد، كمّل النقاط الناقصة تحت.', 'Good, complete the missing points below.') : t('لسه في البداية، امشِ على القائمة تحت خطوة خطوة.', 'Just starting; follow the checklist below step by step.')}</p></div>
      <ul class="cv-checks">${checks.map(c => `<li class="${c[1] ? 'ok' : ''}">${esc(c[0])}</li>`).join('')}</ul>`;
    const m = document.getElementById('cv-match');
    if (m) m.innerHTML = match ? `
      <p><strong>${t('نسبة المطابقة', 'Match rate')}: ${match.pct}%</strong> (${match.matched.length}/${match.kws.length} ${t('كلمة مفتاحية', 'keywords')})</p>
      ${match.matched.length ? `<p class="muted small">${t('موجودة في سيرتك', 'Found in your CV')}:</p><div class="cv-kw">${match.matched.map(k => `<span>${esc(k)}</span>`).join('')}</div>` : ''}
      ${match.missing.length ? `<p class="muted small">${t('ناقصة — ضيفها لو عندك فعلًا، ما تكتبش حاجة مش عندك', 'Missing — add only what you truly have')}:</p><div class="cv-kw miss">${match.missing.map(k => `<span>${esc(k)}</span>`).join('')}</div>` : ''}`
      : `<p class="muted small">${t('بعد اللصق هتظهر نسبة المطابقة والكلمات الناقصة.', 'After pasting, the match rate and missing keywords will appear.')}</p>`;
    const pv = document.getElementById('cv-preview');
    if (pv) pv.innerHTML = previewHtml();
  }
  function refresh() { save(); renderScore(); }
  function render() {
    document.documentElement.lang = lang;
    document.documentElement.dir = en() ? 'ltr' : 'rtl';
    document.getElementById('cv-title').textContent = t('اعمل سيرتك الذاتية بنظام ATS', 'Build your ATS-friendly CV');
    document.getElementById('cv-intro').textContent = t('اختر مجالك وصياغات جاهزة وعدّلها بدل ما تكتب من الصفر، وشوف درجة ATS ومطابقة الكلمات المفتاحية مع إعلان الوظيفة، وشهاداتك من الأكاديمية تتضاف تلقائيًا.', 'Pick your field and ready-made phrasing and edit it instead of writing from scratch, see your ATS score and keyword match against a job ad, and your academy certificates are added automatically.');
    document.getElementById('cv-brand-sub').textContent = t('أداة عمل CV بنظام ATS', 'ATS CV Builder');
    document.getElementById('cv-nav-dashboard').textContent = t('لوحة الطالب', 'Student dashboard');
    document.getElementById('cv-nav-courses').textContent = t('الكورسات العامة', 'Public courses');
    document.getElementById('logout').textContent = t('تسجيل الخروج', 'Sign out');
    document.getElementById('cv-lang').textContent = en() ? 'العربية' : 'English';
    app.innerHTML = fieldHtml();
    bind(); renderScore();
  }
  function bind() {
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
      w.document.write(`<!doctype html><html lang="${state.cvLang || lang}" dir="${cvEn() ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><title>${esc(state.name || 'CV')} - CV</title>
        <style>@page{size:A4;margin:14mm}body{margin:0;font-family:Arial,sans-serif;color:#111}
        .cv-preview{font-size:13.5px;line-height:1.55}.cv-preview h1{font-size:24px;margin:0 0 2px;color:#092342}
        .cv-role{font-size:15px;font-weight:700;color:#86682F;margin:0 0 6px}.cv-contact{font-size:12.5px;color:#333;margin:0 0 14px}
        .cv-preview h2{font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:#092342;border-bottom:2px solid #B48F4C;padding-bottom:3px;margin:16px 0 8px}
        .cv-preview p{margin:0 0 8px}.cv-preview ul{margin:4px 0 8px;padding-inline-start:18px}.cv-preview li{margin:2px 0}
        .cv-item-head{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-weight:700}.cv-item-sub{color:#444;font-style:italic}</style></head>
        <body>${previewHtml()}<script>window.onload=()=>window.print()<\/script></body></html>`);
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
