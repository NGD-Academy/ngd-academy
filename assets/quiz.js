/* NGD Academy interactive quizzes: path finder + committee finder.
   Weighted scoring: every answer adds points to several tracks/committees,
   measuring skill, interest, work style and available time.
   Result shows a match percentage, a close alternative, and a note when
   answers point in mixed directions. No login required. */
(function () {
  'use strict';
  var root = document.getElementById('ngd-quiz');
  if (!root) return;
  var kind = root.getAttribute('data-quiz');

  function lang() {
    try { return localStorage.getItem('ngd-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  function t(pair) { return pair[lang() === 'en' ? 1 : 0]; }

  var UI = {
    start: ['ابدأ الاختبار', 'Start the quiz'],
    qOf: ['السؤال', 'Question'],
    of: ['من', 'of'],
    back: ['رجوع', 'Back'],
    restart: ['إعادة الاختبار', 'Retake the quiz'],
    yourResult: ['نتيجتك', 'Your result'],
    match: ['نسبة التوافق', 'Match'],
    alternative: ['بديل قريب يستحق التجربة', 'A close alternative worth trying'],
    mixed: ['إجاباتك رايحة في أكتر من اتجاه، وده طبيعي لو لسه بتستكشف. ابدأ بالنتيجة الأولى وجرّب البديل لو حسيت إنه أقرب لك.',
            'Your answers point in more than one direction, which is normal while exploring. Start with the top result and try the alternative if it feels closer.'],
    startCourse: ['ابدأ الكورس في بوابة الطلاب', 'Start the course in the student portal'],
    firstCourse: ['الكورس اللي تبدأ بيه', 'The course to start with'],
    noCourseYet: ['لسه مفيش كورس مسجل في المسار ده على المنصة، فابدأ بالكورس الأقرب ده وتابع صفحة البرامج للجديد.',
                  'There is no recorded course in this track on the portal yet, so start with this closest course and follow the programs page for new releases.'],
    yourCommittee: ['اللجنة المناسبة لك', 'Your committee'],
    yourRole: ['دورك الأقرب فيها', 'Your closest role in it'],
    applyVolunteer: ['قدّم طلب التطوع', 'Apply to volunteer'],
    otherQuizPath: ['جرّب كمان اختبار اكتشف مسارك', 'Also try the Discover Your Path quiz'],
    otherQuizCommittee: ['جرّب كمان اختبار اختر لجنتك', 'Also try the Choose Your Committee quiz'],
    introPath: ['15 سؤالًا قصيرًا عن اهتمامك ومهارتك وأسلوبك ووقتك، وفي الآخر نقترح لك المسار والكورس اللي تبدأ بيه.',
                '15 short questions about your interests, skills, style and time. At the end we suggest your track and the course to start with.'],
    introCommittee: ['15 سؤالًا قصيرًا عن مهارتك واهتمامك وأسلوب شغلك ووقتك، وفي الآخر نقترح لك لجنة التطوع ودورك فيها.',
                     '15 short questions about your skills, interests, work style and time. At the end we suggest your volunteer committee and your role in it.']
  };

  /* ---------- Path quiz data ---------- */
  var TRACKS = {
    tech:     { name: ['المسار التكنولوجي', 'Technology Track'],
                why: ['بتحب تبني وتجرّب بأدوات رقمية وتحل مشاكل بالتقنية.', 'You like building and experimenting with digital tools and solving problems with technology.'],
                course: 'programming', courseName: ['كورس البرمجة', 'Programming Course'] },
    business: { name: ['الإدارة والأعمال', 'Business & Management'],
                why: ['اهتمامك بالناس والتنظيم وإدارة الشغل وبناء المشاريع.', 'You are drawn to people, organization, managing work and building projects.'],
                course: 'hr-session', courseName: ['سيشن الموارد البشرية', 'HR Session'] },
    creative: { name: ['الإبداع وصناعة المحتوى', 'Creativity & Content Creation'],
                why: ['عندك حس إبداعي وبتحب تصنع محتوى يشد الناس ويوصل فكرة.', 'You have a creative eye and love making content that grabs attention and delivers an idea.'],
                course: 'content-writing', courseName: ['كتابة محتوى السوشيال ميديا', 'Content Writing for Social Media'] },
    personal: { name: ['المهارات الشخصية والمهنية', 'Personal & Professional Skills'],
                why: ['هدفك تطوّر نفسك مهنيًا: حضورك، سيرتك، وتعاملك مع ضغط الشغل.', 'Your goal is professional growth: your presence, your CV, and handling work pressure.'],
                course: 'soft-skills', courseName: ['كورس المهارات الشخصية', 'Soft Skills Course'] },
    languages:{ name: ['اللغات', 'Languages'],
                why: ['اللغة عندك مفتاح الفرص، وبتحب التواصل مع ناس من ثقافات مختلفة.', 'Language is your key to opportunities, and you enjoy connecting across cultures.'],
                course: 'linkedin-session', courseName: ['سيشن لينكدإن', 'LinkedIn Session'], noCourse: true },
    research: { name: ['البحث العلمي والتعلم الأكاديمي', 'Scientific Research & Academic Learning'],
                why: ['بتحب تسأل وتدقق وتوصل للحقيقة بالدليل مش بالانطباع.', 'You love asking, verifying, and reaching truth with evidence, not impressions.'],
                course: 'ai-course', courseName: ['كورس الذكاء الاصطناعي', 'AI Course'], noCourse: true },
    camps:    { name: ['المعسكرات والبرامج المكثفة', 'Camps & Intensive Programs'],
                why: ['بتتعلم أحسن في تجربة مكثفة سريعة مع فريق وتحدي واضح.', 'You learn best in a fast, intensive experience with a team and a clear challenge.'],
                course: 'ai-video-creation', courseName: ['كورس صناعة الفيديو بالذكاء الاصطناعي', 'AI Video Creation Course'], noCourse: true },
    training: { name: ['التدريب والتعليم', 'Training & Education'],
                why: ['بتستمتع تشرح وتبسط المعلومة وتشوف غيرك بيتعلم بسببك.', 'You enjoy explaining, simplifying, and watching others learn because of you.'],
                course: 'soft-skills', courseName: ['كورس المهارات الشخصية', 'Soft Skills Course'], noCourse: true }
  };

  var PATH_Q = [
    [['إيه أكتر حاجة بتشدك لما تتصفح الإنترنت؟', 'What grabs you most online?'], [
      ['أدوات وتطبيقات جديدة أجربها', 'New tools and apps to try', { tech: 3, camps: 1 }],
      ['قصص نجاح شركات ورواد أعمال', 'Company and entrepreneur success stories', { business: 3, personal: 1 }],
      ['تصميمات وفيديوهات ومحتوى ملفت', 'Eye-catching designs, videos and content', { creative: 3 }],
      ['مقالات وأبحاث بتشرح ظواهر', 'Articles and research explaining phenomena', { research: 3, languages: 1 }]]],
    [['هدفك الأساسي من التعلم دلوقتي؟', 'Your main learning goal right now?'], [
      ['أبني مهارة تقنية مطلوبة', 'Build an in-demand technical skill', { tech: 3 }],
      ['أبدأ مشروعي أو أطوّر شغلي', 'Start my project or grow my work', { business: 3, creative: 1 }],
      ['أبني حضور مهني قوي', 'Build a strong professional presence', { personal: 3, languages: 1 }],
      ['أعلّم غيري وأشارك خبرتي', 'Teach others and share my experience', { training: 3, research: 1 }]]],
    [['إيه المهارة الأقرب لك حاليًا؟', 'Which skill is closest to you now?'], [
      ['التعامل مع الكمبيوتر والبرامج', 'Computers and software', { tech: 3 }],
      ['الكتابة وصياغة الأفكار', 'Writing and shaping ideas', { creative: 3, research: 1 }],
      ['الكلام والإقناع والتعامل مع الناس', 'Speaking, persuading, dealing with people', { business: 2, personal: 2, training: 1 }],
      ['لغة أجنبية بحاول أتقنها', 'A foreign language I am working on', { languages: 3 }]]],
    [['بتحب تشتغل إزاي؟', 'How do you like to work?'], [
      ['لوحدي بتركيز عميق', 'Alone, in deep focus', { tech: 2, research: 2 }],
      ['مع فريق وحركة وتفاعل', 'With a team, energy and interaction', { camps: 3, business: 1 }],
      ['أمام جمهور أو كاميرا', 'In front of an audience or camera', { creative: 2, training: 2 }],
      ['بخطط وأتابع تنفيذ غيري', 'Planning and following up on others', { business: 3 }]]],
    [['لو هتعمل مشروع صغير في أسبوع، تختار؟', 'A one-week mini project: you pick?'], [
      ['موقع أو تطبيق بسيط', 'A simple website or app', { tech: 3 }],
      ['حملة محتوى لمنتج', 'A content campaign for a product', { creative: 3, business: 1 }],
      ['ورشة تعليمية لزملائك', 'A teaching workshop for peers', { training: 3, camps: 1 }],
      ['بحث صغير بنتائج موثقة', 'A small documented research piece', { research: 3 }]]],
    [['وقتك المتاح للتعلم أسبوعيًا؟', 'Time you can give to learning weekly?'], [
      ['ساعة أو اتنين', 'One or two hours', { personal: 2, languages: 1 }],
      ['3-5 ساعات بانتظام', '3-5 hours regularly', { tech: 1, creative: 1, business: 1 }],
      ['يوم كامل مكثف مرة واحدة', 'One full intensive day', { camps: 3 }],
      ['كل يوم شوية صغيرين', 'A little every day', { languages: 2, research: 1 }]]],
    [['مستواك الحالي عمومًا؟', 'Your current level overall?'], [
      ['مبتدئ وببدأ من الصفر', 'Beginner, starting from zero', { personal: 2, camps: 1 }],
      ['عندي أساسيات وعايز أتعمق', 'I have basics and want depth', { tech: 1, creative: 1, research: 1 }],
      ['عندي خبرة وعايز أحوّلها لدخل', 'I have experience and want income from it', { business: 2, creative: 1 }],
      ['عندي خبرة وعايز أعلّمها', 'I have experience and want to teach it', { training: 3 }]]],
    [['إيه نوع المشاكل اللي تستمتع بحلها؟', 'Problems you enjoy solving?'], [
      ['مشكلة تقنية ليها حل منطقي', 'A technical problem with a logical fix', { tech: 3 }],
      ['مشكلة تنظيم وفريق ومواعيد', 'Organization, team and deadline issues', { business: 3 }],
      ['فكرة مش واصلة للناس', 'An idea not reaching people', { creative: 2, training: 1 }],
      ['سؤال محدش جاوب عليه بدقة', 'A question nobody answered precisely', { research: 3 }]]],
    [['إيه الأداة اللي تحب تتقنها؟', 'A tool you would love to master?'], [
      ['أدوات ذكاء اصطناعي وبرمجة', 'AI and programming tools', { tech: 3, creative: 1 }],
      ['أدوات تصميم ومونتاج', 'Design and video editing tools', { creative: 3 }],
      ['أدوات إدارة مشاريع وتسويق', 'Project management and marketing tools', { business: 3 }],
      ['منصات لغات وترجمة', 'Language and translation platforms', { languages: 3 }]]],
    [['مين الجمهور اللي تحب تأثر فيه؟', 'The audience you want to impact?'], [
      ['عملاء بيشتروا منتج أو خدمة', 'Customers buying a product or service', { business: 2, creative: 2 }],
      ['طلاب بيتعلموا منك', 'Students learning from you', { training: 3 }],
      ['مجتمع مهني على لينكدإن', 'A professional community on LinkedIn', { personal: 3 }],
      ['باحثين ومهتمين بالعلم', 'Researchers and science lovers', { research: 2, languages: 1 }]]],
    [['شغل أحلامك الأقرب؟', 'Your closest dream job?'], [
      ['مطور أو متخصص تقني', 'Developer or tech specialist', { tech: 3 }],
      ['صاحب مشروع أو مدير', 'Business owner or manager', { business: 3 }],
      ['صانع محتوى أو مصمم', 'Content creator or designer', { creative: 3 }],
      ['مدرب أو محاضر', 'Trainer or lecturer', { training: 3, personal: 1 }]]],
    [['بتتعلم أحسن إزاي؟', 'How do you learn best?'], [
      ['بالتجربة والتطبيق العملي', 'By experimenting and applying', { tech: 2, camps: 2 }],
      ['بمشاهدة أمثلة وحالات حقيقية', 'Watching real examples and cases', { business: 1, creative: 1, personal: 1 }],
      ['بالقراءة والتدقيق والمقارنة', 'Reading, verifying and comparing', { research: 3 }],
      ['بالممارسة اليومية والمحادثة', 'Daily practice and conversation', { languages: 3 }]]],
    [['إيه التحدي اللي نفسك تتغلب عليه؟', 'A challenge you want to overcome?'], [
      ['الخوف من التقنية والكود', 'Fear of technology and code', { tech: 3 }],
      ['ضعف الظهور المهني والسيرة الذاتية', 'Weak professional presence and CV', { personal: 3 }],
      ['التشتت وعدم الاستمرار', 'Distraction and inconsistency', { camps: 2, personal: 1 }],
      ['ضعف لغة أجنبية بيوقف فرصي', 'A weak foreign language blocking opportunities', { languages: 3 }]]],
    [['لو حضرت فعالية، تختار؟', 'At an event, you choose?'], [
      ['هاكاثون أو معسكر مكثف', 'A hackathon or intensive camp', { camps: 3, tech: 1 }],
      ['جلسة عن ريادة الأعمال', 'An entrepreneurship session', { business: 3 }],
      ['ورشة صناعة محتوى', 'A content creation workshop', { creative: 3 }],
      ['محاضرة علمية متخصصة', 'A specialized scientific lecture', { research: 2, training: 1 }]]],
    [['جملة توصفك أكتر؟', 'The sentence that describes you most?'], [
      ['أحب أبني حاجة تشتغل', 'I love building things that work', { tech: 3 }],
      ['أحب أقود وأنظم وأنجز', 'I love leading, organizing, delivering', { business: 3, camps: 1 }],
      ['أحب أبدع وأوصل إحساس', 'I love creating and conveying feeling', { creative: 3 }],
      ['أحب أشرح وأبسط وأعلّم', 'I love explaining, simplifying, teaching', { training: 3 }]]]
  ];

  /* ---------- Committee quiz data ---------- */
  var UNITS = {
    org:        { name: ['لجنة التنظيم', 'Organization Committee'], role: ['منظم فعاليات ومهام', 'Events & tasks organizer'],
                  why: ['بتحب الترتيب والمواعيد وإن كل حاجة تمشي في مكانها.', 'You love order, schedules, and everything running in place.'] },
    hrTraining: { name: ['لجنة إدارة الموارد البشرية', 'Human Resources Committee'], role: ['قسم التدريب والتطوير', 'Training & Development unit'],
                  why: ['بتستمتع تطوّر الناس وتبني مهارات الفريق.', 'You enjoy developing people and building team skills.'] },
    hrFollow:   { name: ['لجنة إدارة الموارد البشرية', 'Human Resources Committee'], role: ['قسم المتابعة وتقييم الأداء', 'Follow-up & Performance Evaluation unit'],
                  why: ['دقيق وبتحب المتابعة والقياس والتحسين المستمر.', 'You are precise and love follow-up, measurement and improvement.'] },
    hrRecruit:  { name: ['لجنة إدارة الموارد البشرية', 'Human Resources Committee'], role: ['قسم التوظيف والاستقطاب', 'Recruitment unit'],
                  why: ['بتعرف تقرأ الناس وتختار الشخص المناسب للمكان المناسب.', 'You read people well and pick the right person for the right place.'] },
    graphic:    { name: ['لجنة المحتوى والتسويق', 'Content & Marketing Committee'], role: ['قسم التصميم الجرافيكي Graphic', 'Graphic Design unit'],
                  why: ['عينك بصرية وبتحب تحوّل الفكرة لتصميم يتشاف.', 'You have a visual eye and turn ideas into designs people notice.'] },
    content:    { name: ['لجنة المحتوى والتسويق', 'Content & Marketing Committee'], role: ['قسم كتابة المحتوى Content Writing', 'Content Writing unit'],
                  why: ['الكلمة لعبتك، وبتعرف تصيغ فكرة تشد وتقنع.', 'Words are your game; you craft ideas that attract and persuade.'] },
    pr:         { name: ['لجنة المحتوى والتسويق', 'Content & Marketing Committee'], role: ['قسم العلاقات العامة Public Relations', 'Public Relations unit'],
                  why: ['اجتماعي وبتحب تبني علاقات وتمثل الكيان بصورة مشرفة.', 'You are social and love building relationships and representing the academy well.'] },
    marketing:  { name: ['لجنة المحتوى والتسويق', 'Content & Marketing Committee'], role: ['قسم التسويق والميديا Marketing & Media', 'Marketing & Media unit'],
                  why: ['بتفكر في الجمهور والانتشار وإزاي الرسالة توصل لأكبر عدد.', 'You think about audience, reach, and getting the message to the most people.'] },
    voice:      { name: ['لجنة المحتوى والتسويق', 'Content & Marketing Committee'], role: ['قسم التعليق الصوتي Voice Over', 'Voice Over unit'],
                  why: ['صوتك وأداؤك بيوصلوا الإحساس قبل الكلام.', 'Your voice and delivery convey feeling before words do.'] }
  };

  var COMMITTEE_Q = [
    [['إيه المهارة اللي الناس بتطلبها منك؟', 'The skill people ask you for?'], [
      ['تنظيم وترتيب أي حاجة', 'Organizing and arranging anything', { org: 3 }],
      ['تصميم أو تعديل صور', 'Designing or editing images', { graphic: 3 }],
      ['كتابة وصياغة', 'Writing and wording', { content: 3 }],
      ['نصيحة في التعامل مع الناس', 'Advice on dealing with people', { hrRecruit: 2, pr: 2 }]]],
    [['في شغل جماعي، دورك الطبيعي؟', 'In group work, your natural role?'], [
      ['أوزع المهام وأتابع المواعيد', 'Assign tasks and track deadlines', { org: 3, hrFollow: 1 }],
      ['أطلع الفكرة الإبداعية', 'Come up with the creative idea', { marketing: 2, content: 1, graphic: 1 }],
      ['أحفز الفريق وأحل الخلافات', 'Motivate the team and resolve conflicts', { hrTraining: 2, hrRecruit: 1 }],
      ['أنفذ الجزء اللي يتشاف', 'Produce the visible part', { graphic: 2, voice: 1 }]]],
    [['بتحب الظهور ولا الكواليس؟', 'Spotlight or behind the scenes?'], [
      ['الظهور وتمثيل الفريق', 'Spotlight, representing the team', { pr: 3, voice: 1 }],
      ['الكواليس بهدوء وتركيز', 'Behind the scenes, calm and focused', { org: 2, hrFollow: 2 }],
      ['صوتي يظهر وشكلي لا', 'My voice shows, not my face', { voice: 3 }],
      ['شغلي يظهر باسمي', 'My work shows with my name', { graphic: 2, content: 2 }]]],
    [['إيه الأداة الأقرب لك؟', 'Your closest tool?'], [
      ['جداول وخطط وقوائم مهام', 'Sheets, plans and task lists', { org: 2, hrFollow: 2 }],
      ['برامج تصميم', 'Design software', { graphic: 3 }],
      ['منصات سوشيال ميديا وتحليلاتها', 'Social platforms and their analytics', { marketing: 3 }],
      ['مايك وتسجيل صوت', 'A microphone and voice recording', { voice: 3 }]]],
    [['مهمة تستمتع بيها فعلًا؟', 'A task you truly enjoy?'], [
      ['مقابلة متطوعين جدد واختيارهم', 'Interviewing and selecting new volunteers', { hrRecruit: 3 }],
      ['تدريب فريق على مهارة', 'Training a team on a skill', { hrTraining: 3 }],
      ['كتابة منشور ينتشر', 'Writing a post that spreads', { content: 2, marketing: 2 }],
      ['تجهيز فعالية من الصفر', 'Preparing an event from scratch', { org: 3 }]]],
    [['تعاملك مع الناس؟', 'How are you with people?'], [
      ['بقرأ الشخص بسرعة', 'I read people quickly', { hrRecruit: 3 }],
      ['ببني علاقات بسهولة', 'I build relationships easily', { pr: 3 }],
      ['بسمع وأدعم وأطوّر', 'I listen, support and develop', { hrTraining: 3 }],
      ['أفضل التعامل المكتوب', 'I prefer written communication', { content: 2, hrFollow: 1 }]]],
    [['اهتمامك بالتفاصيل؟', 'Your attention to detail?'], [
      ['عالي جدًا، الغلطة بتضايقني', 'Very high, mistakes bother me', { hrFollow: 3, org: 1 }],
      ['بصري: ألوان وتناسق', 'Visual: colors and harmony', { graphic: 3 }],
      ['لغوي: صياغة وإملاء', 'Linguistic: wording and spelling', { content: 3 }],
      ['صوتي: نبرة ومخارج حروف', 'Vocal: tone and articulation', { voice: 3 }]]],
    [['وقتك المتاح للتطوع أسبوعيًا؟', 'Time you can volunteer weekly?'], [
      ['ساعات ثابتة كل أسبوع', 'Fixed hours every week', { org: 1, hrFollow: 1, marketing: 1 }],
      ['حسب الفعاليات والمواسم', 'Around events and seasons', { org: 2, pr: 1 }],
      ['مهام سريعة من البيت', 'Quick tasks from home', { graphic: 1, content: 1, voice: 1 }],
      ['متابعة مستمرة للناس', 'Continuous follow-up with people', { hrFollow: 2, hrTraining: 1 }]]],
    [['لو هتساعد في إعلان كورس، دورك؟', 'Helping announce a course, your role?'], [
      ['أصمم الإعلان', 'Design the announcement', { graphic: 3 }],
      ['أكتب نص الإعلان', 'Write the announcement copy', { content: 3 }],
      ['أخطط للنشر والانتشار', 'Plan publishing and reach', { marketing: 3 }],
      ['أسجل تعليق صوتي للإعلان', 'Record the voice-over', { voice: 3 }]]],
    [['إيه اللي يحفزك في التطوع؟', 'What motivates you to volunteer?'], [
      ['أشوف ناس بتتطور بسببي', 'Seeing people grow because of me', { hrTraining: 3 }],
      ['أبني شبكة علاقات قوية', 'Building a strong network', { pr: 3 }],
      ['أطوّر مهارة عملية في مجالي', 'Developing a practical skill in my field', { graphic: 1, content: 1, marketing: 1 }],
      ['أكون جزء من نظام ناجح', 'Being part of a successful system', { org: 2, hrFollow: 1 }]]],
    [['موقف صعب: فريق متأخر عن التسليم، تعمل إيه؟', 'A team is late delivering. You?'], [
      ['أعيد توزيع المهام والمواعيد', 'Redistribute tasks and deadlines', { org: 3 }],
      ['أتواصل مع كل واحد وأفهم السبب', 'Talk to each person and find the cause', { hrFollow: 2, hrRecruit: 1 }],
      ['أدربهم على اللي ناقصهم', 'Train them on what they lack', { hrTraining: 3 }],
      ['أغطي الجزء الإبداعي بنفسي', 'Cover the creative part myself', { graphic: 1, content: 1, marketing: 1 }]]],
    [['محتوى تحب تصنعه؟', 'Content you love making?'], [
      ['تصميمات ومنشورات بصرية', 'Designs and visual posts', { graphic: 3 }],
      ['مقالات ومنشورات مكتوبة', 'Articles and written posts', { content: 3 }],
      ['فيديوهات وريلز تسويقية', 'Marketing videos and reels', { marketing: 3 }],
      ['تسجيلات صوتية وبودكاست', 'Voice recordings and podcasts', { voice: 3 }]]],
    [['تقييمك لنفسك في الكلام أمام الناس؟', 'Speaking in front of people?'], [
      ['ممتاز وبحبه', 'Excellent, I love it', { pr: 3, hrTraining: 1 }],
      ['كويس في مجموعات صغيرة', 'Good in small groups', { hrRecruit: 2, hrTraining: 1 }],
      ['أفضل الصوت المسجل', 'I prefer recorded voice', { voice: 3 }],
      ['أفضل الكتابة عن الكلام', 'I prefer writing over speaking', { content: 3 }]]],
    [['إيه النتيجة اللي تفرحك؟', 'The result that makes you happiest?'], [
      ['فعالية منظمة من غير أخطاء', 'A flawlessly organized event', { org: 3 }],
      ['منشور وصل لآلاف', 'A post reaching thousands', { marketing: 3 }],
      ['متطوع جديد اندمج ونجح', 'A new volunteer who fit in and succeeded', { hrRecruit: 2, hrTraining: 1 }],
      ['أداء الفريق اتحسن بالأرقام', 'Team performance improved in numbers', { hrFollow: 3 }]]],
    [['جملة توصف أسلوبك؟', 'Your style in a sentence?'], [
      ['منظم وملتزم بالمواعيد', 'Organized and deadline-committed', { org: 2, hrFollow: 2 }],
      ['مبدع وبحب أجرب', 'Creative and experimental', { graphic: 1, content: 1, marketing: 1 }],
      ['اجتماعي وبمثل الفريق', 'Social, I represent the team', { pr: 3 }],
      ['داعم وبطوّر اللي حواليا', 'Supportive, I develop those around me', { hrTraining: 3 }]]]
  ];

  var DATA = kind === 'committee'
    ? { questions: COMMITTEE_Q, outcomes: UNITS }
    : { questions: PATH_Q, outcomes: TRACKS };

  var state = { step: -1, answers: [] };

  function maxPossible() {
    var max = {};
    Object.keys(DATA.outcomes).forEach(function (k) { max[k] = 0; });
    DATA.questions.forEach(function (q) {
      var perQ = {};
      q[1].forEach(function (opt) {
        Object.keys(opt[2]).forEach(function (k) {
          perQ[k] = Math.max(perQ[k] || 0, opt[2][k]);
        });
      });
      Object.keys(perQ).forEach(function (k) { max[k] += perQ[k]; });
    });
    return max;
  }

  function score() {
    var totals = {}, max = maxPossible();
    Object.keys(DATA.outcomes).forEach(function (k) { totals[k] = 0; });
    state.answers.forEach(function (a, i) {
      var w = DATA.questions[i][1][a][2];
      Object.keys(w).forEach(function (k) { totals[k] += w[k]; });
    });
    return Object.keys(totals).map(function (k) {
      return { key: k, pct: max[k] ? Math.round(totals[k] / max[k] * 100) : 0 };
    }).sort(function (a, b) { return b.pct - a.pct; });
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render() {
    var total = DATA.questions.length;
    if (state.step < 0) {
      root.innerHTML =
        '<p class="quiz-intro">' + esc(t(kind === 'committee' ? UI.introCommittee : UI.introPath)) + '</p>' +
        '<p class="button-row"><button type="button" class="btn" data-act="start">' + esc(t(UI.start)) + '</button></p>';
      return;
    }
    if (state.step >= total) { renderResult(); return; }
    var q = DATA.questions[state.step];
    var pct = Math.round(state.step / total * 100);
    var html =
      '<div class="quiz-progress" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
      '<span style="width:' + pct + '%"></span></div>' +
      '<p class="quiz-count">' + esc(t(UI.qOf)) + ' ' + (state.step + 1) + ' ' + esc(t(UI.of)) + ' ' + total + '</p>' +
      '<h2 class="quiz-q">' + esc(t(q[0])) + '</h2><div class="quiz-options">';
    q[1].forEach(function (opt, i) {
      html += '<button type="button" class="quiz-opt" data-opt="' + i + '">' + esc(t(opt)) + '</button>';
    });
    html += '</div>';
    if (state.step > 0) {
      html += '<p class="button-row"><button type="button" class="btn btn-secondary" data-act="back">' + esc(t(UI.back)) + '</button></p>';
    }
    root.innerHTML = html;
  }

  function resultBlock(r, isAlt) {
    var o = DATA.outcomes[r.key];
    var html = '<div class="quiz-result' + (isAlt ? ' quiz-alt' : '') + '">';
    if (isAlt) html += '<span class="pill">' + esc(t(UI.alternative)) + '</span>';
    if (kind === 'committee') {
      html += '<h2>' + esc(t(o.name)) + '</h2>' +
        '<p><strong>' + esc(t(UI.yourRole)) + ':</strong> ' + esc(t(o.role)) + '</p>';
    } else {
      html += '<h2>' + esc(t(o.name)) + '</h2>';
    }
    html += '<p class="quiz-match"><strong>' + r.pct + '%</strong> ' + esc(t(UI.match)) + '</p>' +
      '<div class="quiz-progress"><span style="width:' + r.pct + '%"></span></div>' +
      '<p>' + esc(t(o.why)) + '</p>';
    if (kind !== 'committee') {
      html += '<p><strong>' + esc(t(UI.firstCourse)) + ':</strong> ' + esc(t(o.courseName)) + '</p>';
      if (o.noCourse) html += '<p class="notice">' + esc(t(UI.noCourseYet)) + '</p>';
      if (!isAlt) html += '<p class="button-row"><a class="btn" href="student.html?course=' + o.course + '">' + esc(t(UI.startCourse)) + '</a></p>';
    } else if (!isAlt) {
      html += '<p class="button-row"><a class="btn" href="volunteer.html">' + esc(t(UI.applyVolunteer)) + '</a></p>';
    }
    return html + '</div>';
  }

  function renderResult() {
    var ranked = score();
    var top = ranked[0], second = ranked[1];
    var html = '<span class="pill">' + esc(t(UI.yourResult)) + '</span>' + resultBlock(top, false);
    if (second && top.pct - second.pct <= 15) html += resultBlock(second, true);
    if (top.pct < 50 || (second && top.pct - second.pct < 5)) {
      html += '<p class="notice">' + esc(t(UI.mixed)) + '</p>';
    }
    html += '<p class="button-row"><button type="button" class="btn btn-secondary" data-act="restart">' +
      esc(t(UI.restart)) + '</button>' +
      '<a class="btn btn-secondary" href="' + (kind === 'committee' ? 'path-quiz.html' : 'committee-quiz.html') + '">' +
      esc(t(kind === 'committee' ? UI.otherQuizPath : UI.otherQuizCommittee)) + '</a></p>';
    root.innerHTML = html;
  }

  root.addEventListener('click', function (e) {
    var opt = e.target.closest('[data-opt]');
    var act = e.target.closest('[data-act]');
    if (opt) {
      state.answers[state.step] = Number(opt.getAttribute('data-opt'));
      state.step += 1;
      render();
    } else if (act) {
      var a = act.getAttribute('data-act');
      if (a === 'start') state.step = 0;
      if (a === 'back') state.step = Math.max(0, state.step - 1);
      if (a === 'restart') { state.step = -1; state.answers = []; }
      render();
    }
  });

  new MutationObserver(function () { render(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  render();
})();
