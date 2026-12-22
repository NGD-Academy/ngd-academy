-- NGD Academy — مجموعة تجربة الطالب (2026-12-22)
-- يُشغَّل مرة واحدة في Supabase SQL Editor بحساب الأكاديمية.
-- آمن لإعادة التشغيل. الواجهة منشورة وتتعامل بأمان قبل تشغيله:
-- الاسم العربي يُحفظ محليًا مؤقتًا، ومواضع الخطأ لا تظهر حتى التفعيل.

-- 1) خانة الاسم بالعربية. full_name الموجودة تصبح الاسم بالإنجليزية
--    وهي المرتبطة بالشهادات (grade_final_exam يقرأ full_name).
alter table public.profiles add column if not exists full_name_ar text;

-- 2) grade_lesson_quiz ترجع تفاصيل كل سؤال بعد الاجتياز فقط
--    (your_index / correct_index / is_correct) لعرض مواضع الخطأ،
--    دون تسريب الإجابات الصحيحة قبل النجاح.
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

revoke all on function public.grade_lesson_quiz(text,text,jsonb) from anon, public;
grant execute on function public.grade_lesson_quiz(text,text,jsonb) to authenticated;
