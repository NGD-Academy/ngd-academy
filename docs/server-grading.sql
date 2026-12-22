-- NGD Academy — التصحيح الخادمي والشهادات ولوحة الأوائل وتقييم المساعد (2026-12-20)
-- يُشغَّل مرة واحدة في Supabase SQL Editor بحساب الأكاديمية، ثم يُشغَّل ملف
-- بذرة مفاتيح الإجابات الخاص (غير المنشور في المستودع) الذي سلّمه المساعد لشهاب.
-- الحجم: صفوف صغيرة فقط، بلا ملفات؛ مناسب للطبقة المجانية (500MB قاعدة بيانات).
-- ملحوظة: أسماء جداول/دوال ببادئة ngd_ حتى لا تصطدم بالجداول الحالية.
-- الاسم العربي في الملف الشخصي (full_name يبقى الاسم بالإنجليزية وهو اسم الشهادة):
-- alter table public.profiles add column if not exists full_name_ar text;

create table if not exists public.ngd_answer_keys (
  course_id text not null,
  scope text not null check (scope in ('lesson','final')),
  lesson_id text not null default '',
  question_id text not null,
  correct_index int not null check (correct_index between 0 and 9),
  primary key (course_id, scope, lesson_id, question_id)
);
alter table public.ngd_answer_keys enable row level security;
-- لا سياسات قراءة إطلاقًا: المفاتيح لا تصل للمتصفح، والدوال أدناه security definer.

create table if not exists public.ngd_exam_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  scope text not null check (scope in ('lesson','final')),
  lesson_id text not null default '',
  score int not null check (score between 0 and 100),
  passed boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists ngd_exam_attempts_user_course
  on public.ngd_exam_attempts (user_id, course_id, scope);
alter table public.ngd_exam_attempts enable row level security;
drop policy if exists ngd_attempts_own_read on public.ngd_exam_attempts;
create policy ngd_attempts_own_read on public.ngd_exam_attempts
  for select to authenticated using (user_id = auth.uid());
-- الكتابة من الدوال فقط (لا سياسة insert للمستخدمين).

create table if not exists public.ngd_certificates (
  serial text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  course_title text not null,
  student_name text not null,
  score int not null check (score between 0 and 100),
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);
alter table public.ngd_certificates enable row level security;
drop policy if exists ngd_certs_own_read on public.ngd_certificates;
create policy ngd_certs_own_read on public.ngd_certificates
  for select to authenticated using (user_id = auth.uid());

create table if not exists public.ai_answer_ratings (
  id bigint generated always as identity primary key,
  rating text not null check (rating in ('up','down')),
  lang text not null default 'ar' check (lang in ('ar','en')),
  created_at timestamptz not null default now()
);
alter table public.ai_answer_ratings enable row level security;
drop policy if exists ai_ratings_anon_insert on public.ai_answer_ratings;
create policy ai_ratings_anon_insert on public.ai_answer_ratings
  for insert to anon, authenticated with check (true);
-- لا قراءة للعامة؛ الإدارة تقرأ من لوحة Supabase. لا هوية طالب مع التقييم.

-- لوحة الأوائل: الاسم الأول فقط + النتيجة، بلا بريد أو معرف.
create or replace view public.ngd_leaderboard as
  select c.course_id,
         split_part(c.student_name, ' ', 1) as display_name,
         c.score, c.issued_at
  from public.ngd_certificates c;
revoke all on public.ngd_leaderboard from anon;
grant select on public.ngd_leaderboard to authenticated;

create or replace function public.grade_lesson_quiz(p_course_id text, p_lesson_id text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare total int; correct int; pct int; details jsonb;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select count(*) into total from ngd_answer_keys
   where course_id = p_course_id and scope = 'lesson' and lesson_id = p_lesson_id;
  if total = 0 then raise exception 'no answer keys for lesson'; end if;
  select count(*) into correct from ngd_answer_keys k
   where k.course_id = p_course_id and k.scope = 'lesson' and k.lesson_id = p_lesson_id
     and (p_answers ->> k.question_id)::int = k.correct_index;
  pct := round(correct::numeric / total * 100);
  insert into ngd_exam_attempts (user_id, course_id, scope, lesson_id, score, passed)
  values (auth.uid(), p_course_id, 'lesson', p_lesson_id, pct, pct >= 60);
  -- تفاصيل مواضع الخطأ تُرجع بعد الاجتياز فقط، حتى لا تتسرب الإجابات
  -- الصحيحة قبل النجاح. الواجهة تعرض منها الأسئلة الخاطئة فقط.
  if pct >= 60 then
    select coalesce(jsonb_agg(jsonb_build_object(
             'question_id', k.question_id,
             'your_index', (p_answers ->> k.question_id)::int,
             'correct_index', k.correct_index,
             'is_correct', (p_answers ->> k.question_id)::int = k.correct_index)
           order by k.question_id), '[]'::jsonb)
      into details
      from ngd_answer_keys k
     where k.course_id = p_course_id and k.scope = 'lesson' and k.lesson_id = p_lesson_id;
  else
    details := null;
  end if;
  return jsonb_build_object('score', pct, 'passed', pct >= 60, 'correct', correct,
                            'total', total, 'details', details);
end $$;

create or replace function public.grade_final_exam(p_course_id text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare total int; correct int; pct int; attempts int; cert record; sname text; ctitle text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select count(*) into total from ngd_answer_keys
   where course_id = p_course_id and scope = 'final';
  if total = 0 then raise exception 'no answer keys for course'; end if;
  select count(*) into attempts from ngd_exam_attempts
   where user_id = auth.uid() and course_id = p_course_id and scope = 'final';
  select * into cert from ngd_certificates
   where user_id = auth.uid() and course_id = p_course_id;
  if cert is null and attempts >= 3 then
    raise exception 'max attempts reached';
  end if;
  select count(*) into correct from ngd_answer_keys k
   where k.course_id = p_course_id and k.scope = 'final'
     and (p_answers ->> k.question_id)::int = k.correct_index;
  pct := round(correct::numeric / total * 100);
  insert into ngd_exam_attempts (user_id, course_id, scope, score, passed)
  values (auth.uid(), p_course_id, 'final', pct, pct >= 70);
  if pct >= 70 and cert is null then
    select coalesce(nullif(trim(full_name), ''), 'طالب NGD Academy') into sname
      from public.profiles where id = auth.uid();
    ctitle := coalesce(p_answers ->> '_course_title', p_course_id);
    insert into ngd_certificates (serial, user_id, course_id, course_title, student_name, score)
    values ('NGD-' || upper(substr(md5(auth.uid()::text || p_course_id || now()::text), 1, 10)),
            auth.uid(), p_course_id, ctitle, coalesce(sname, 'طالب NGD Academy'), pct)
    returning * into cert;
  end if;
  return jsonb_build_object('score', pct, 'passed', pct >= 70, 'correct', correct, 'total', total,
    'serial', cert.serial, 'issued_at', cert.issued_at);
end $$;

-- تحقق عام برقم الشهادة فقط (لصفحة التحقق وQR)، بلا كشف أي بيانات أخرى.
create or replace function public.verify_certificate(p_serial text)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object('found', true, 'name', student_name, 'course', course_title,
                            'score', score, 'date', issued_at::date, 'serial', serial)
  from public.ngd_certificates where serial = p_serial;
$$;
revoke all on function public.grade_lesson_quiz(text,text,jsonb) from anon, public;
revoke all on function public.grade_final_exam(text,jsonb) from anon, public;
grant execute on function public.grade_lesson_quiz(text,text,jsonb) to authenticated;
grant execute on function public.grade_final_exam(text,jsonb) to authenticated;
grant execute on function public.verify_certificate(text) to anon, authenticated;
