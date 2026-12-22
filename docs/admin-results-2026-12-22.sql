-- NGD Academy — قراءة الإدارة لنتائج المنصة (2026-12-22)
-- يُشغَّل مرة واحدة في Supabase SQL Editor بحساب الأكاديمية. آمن لإعادة التشغيل.
--
-- لماذا؟ سياسات القراءة الحالية:
--   ngd_exam_attempts / ngd_certificates: الطالب يقرأ صفوفه فقط (own read).
--   ai_answer_ratings: لا قراءة لأحد من الواجهة (إدخال فقط).
-- لذلك قسم «نتائج المنصة» في admin.html لن يعرض بيانات الإدارة قبل تشغيل
-- هذا الملف؛ الواجهة تعرض رسالة تفعيل بدل كسر أي حماية.
--
-- ما يضيفه: سياسة قراءة (SELECT) فقط لمن له role = 'admin' في user_roles،
-- وهي نفس صلاحية دخول لوحة الإدارة. لا كتابة ولا تعديل ولا حذف للإدارة،
-- وتبقى قراءة الطالب لصفوفه كما هي، ولا وصول للزوار (anon).

grant select on public.ngd_exam_attempts to authenticated;
grant select on public.ngd_certificates to authenticated;
grant select on public.ai_answer_ratings to authenticated;

drop policy if exists ngd_attempts_admin_read on public.ngd_exam_attempts;
create policy ngd_attempts_admin_read on public.ngd_exam_attempts
  for select to authenticated
  using (exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = 'admin'
  ));

drop policy if exists ngd_certs_admin_read on public.ngd_certificates;
create policy ngd_certs_admin_read on public.ngd_certificates
  for select to authenticated
  using (exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = 'admin'
  ));

drop policy if exists ai_ratings_admin_read on public.ai_answer_ratings;
create policy ai_ratings_admin_read on public.ai_answer_ratings
  for select to authenticated
  using (exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = 'admin'
  ));

-- تحقق سريع بعد التشغيل (اختياري): يجب أن تظهر السياسات الثلاث الجديدة.
-- select tablename, policyname, cmd from pg_policies
-- where schemaname = 'public'
--   and tablename in ('ngd_exam_attempts','ngd_certificates','ai_answer_ratings')
-- order by tablename, policyname;
