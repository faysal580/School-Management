-- ============================================================================
-- SCHOOL360 EIMS — STARTER SEED DATA (SUPABASE POSTGRES)
-- ============================================================================

begin;

-- 1. DEMO TENANT (Institute 200897)
insert into public.tenants (
  id,
  code,
  name_en,
  name_bn,
  institute_type,
  eiin_emis,
  establishment_year,
  email,
  mobile,
  website_url,
  address_en,
  address_bn,
  default_lang,
  active_year,
  sms_balance_bdt,
  sms_credits,
  global_config,
  theme_config
)
values (
  '11111111-1111-4111-8111-111111111111',
  '200897',
  'School360 Demo Model High School & College',
  'স্কুল৩৬০ ডেমো মডেল উচ্চ বিদ্যালয় ও কলেজ',
  'School & College',
  '108200',
  1998,
  'info@school360.bd',
  '+8801700000000',
  'https://school360.bd',
  'Dhaka, Bangladesh',
  'ঢাকা, বাংলাদেশ',
  'en',
  2026,
  2500.00,
  5000,
  jsonb_build_object(
    'annual_result_method', 'Total Mark Summation',
    'show_position_on_marksheet', true,
    'calculate_cgpa_when_fail', false,
    'position_basis', 'Based on Class and Section',
    'fee_module_type', 'Standard',
    'accounts_module_type', 'Basic',
    'device_integrated_attendance', true,
    'software_start_year', 2020,
    'software_current_year', 2026,
    'menu_type', 'Left Dark'
  ),
  jsonb_build_object(
    'system_font', 'Inter',
    'report_font', 'Noto Sans Bengali',
    'marksheet_font', 'Noto Sans Bengali'
  )
)
on conflict (code) do nothing;

-- 2. ROLES
insert into public.roles (id, tenant_id, name, description, permissions, is_system)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111111', 'Super Admin', 'Full system and institute configuration access', '["*"]'::jsonb, true),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111111', 'Management', 'Administrative, finance, reports and oversight access', '["dashboard.view","students.*","teachers.*","attendance.*","fees.*","payroll.*","accounts.*","result.*","reports.*"]'::jsonb, true),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111111', 'Sub Teacher', 'Class attendance, marks entry, notebook and routine view', '["dashboard.view","attendance.process","result.marks","routine.view","notebook.*"]'::jsonb, true),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111111', 'Student', 'Student portal access for profile, results, fees and notices', '["student.self.view","result.self.view","fees.self.view"]'::jsonb, true)
on conflict do nothing;

-- 3. BRANCH & ACADEMIC SESSIONS (2025 - 2027)
insert into public.branches (id, tenant_id, name_en, name_bn, mobile, email, is_default)
values (
  '33333333-3333-4333-8333-333333333301',
  '11111111-1111-4111-8111-111111111111',
  'Main Campus',
  'মূল ক্যাম্পাস',
  '+8801700000001',
  'main@school360.bd',
  true
)
on conflict do nothing;

insert into public.academic_sessions (id, tenant_id, year, name_en, name_bn, code, order_no, is_active)
values
  ('44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111111', 2025, 'Session 2025', 'সেশন ২০২৫', '2025', 1, false),
  ('44444444-4444-4444-8444-444444444402', '11111111-1111-4111-8111-111111111111', 2026, 'Session 2026', 'সেশন ২০২৬', '2026', 2, true),
  ('44444444-4444-4444-8444-444444444403', '11111111-1111-4111-8111-111111111111', 2027, 'Session 2027', 'সেশন ২০২৭', '2027', 3, true)
on conflict do nothing;

-- 4. CLASSES (PLAY TO TEN - 12 CLASSES)
insert into public.classes (id, tenant_id, name_en, name_bn, short_form, enabled_session, order_no)
values
  ('55555555-5555-4555-8555-555555555501', '11111111-1111-4111-8111-111111111111', 'PLAY',  'প্লে',        'PL', '2025,2026,2027', 1),
  ('55555555-5555-4555-8555-555555555502', '11111111-1111-4111-8111-111111111111', 'NURSERY','নার্সারি',  'NR', '2025,2026,2027', 2),
  ('55555555-5555-4555-8555-555555555503', '11111111-1111-4111-8111-111111111111', 'KG',    'কেজি',        'KG', '2025,2026,2027', 3),
  ('55555555-5555-4555-8555-555555555504', '11111111-1111-4111-8111-111111111111', 'ONE',   'প্রথম',       '01', '2025,2026,2027', 4),
  ('55555555-5555-4555-8555-555555555505', '11111111-1111-4111-8111-111111111111', 'TWO',   'দ্বিতীয়',    '02', '2025,2026,2027', 5),
  ('55555555-5555-4555-8555-555555555506', '11111111-1111-4111-8111-111111111111', 'THREE', 'তৃতীয়',      '03', '2025,2026,2027', 6),
  ('55555555-5555-4555-8555-555555555507', '11111111-1111-4111-8111-111111111111', 'FOUR',  'চতুর্থ',      '04', '2025,2026,2027', 7),
  ('55555555-5555-4555-8555-555555555508', '11111111-1111-4111-8111-111111111111', 'FIVE',  'পঞ্চম',       '05', '2025,2026,2027', 8),
  ('55555555-5555-4555-8555-555555555509', '11111111-1111-4111-8111-111111111111', 'SIX',   'ষষ্ঠ',        '06', '2025,2026,2027', 9),
  ('55555555-5555-4555-8555-555555555510', '11111111-1111-4111-8111-111111111111', 'SEVEN', 'সপ্তম',       '07', '2025,2026,2027', 10),
  ('55555555-5555-4555-8555-555555555511', '11111111-1111-4111-8111-111111111111', 'EIGHT', 'অষ্টম',       '08', '2025,2026,2027', 11),
  ('55555555-5555-4555-8555-555555555512', '11111111-1111-4111-8111-111111111111', 'NINE',  'নবম',        '09', '2025,2026,2027', 12),
  ('55555555-5555-4555-8555-555555555513', '11111111-1111-4111-8111-111111111111', 'TEN',   'দশম',        '10', '2025,2026,2027', 13)
on conflict do nothing;

-- 5. SHIFTS, SECTIONS, GROUPS, CATEGORIES, SEMESTERS & TERMS
insert into public.shifts (id, tenant_id, name_en, name_bn, login_time, logout_time, late_grace_minutes, absent_grace_minutes, order_no)
values
  ('66666666-6666-4666-8666-666666666601', '11111111-1111-4111-8111-111111111111', 'Morning', 'প্রভাতী', '08:00:00', '12:30:00', 10, 30, 1),
  ('66666666-6666-4666-8666-666666666602', '11111111-1111-4111-8111-111111111111', 'Day',     'দিবা',     '12:45:00', '17:00:00', 10, 30, 2)
on conflict do nothing;

insert into public.sections (id, tenant_id, name_en, name_bn, order_no)
values
  ('77777777-7777-4777-8777-777777777701', '11111111-1111-4111-8111-111111111111', 'A', 'ক', 1),
  ('77777777-7777-4777-8777-777777777702', '11111111-1111-4111-8111-111111111111', 'B', 'খ', 2)
on conflict do nothing;

insert into public.academic_groups (id, tenant_id, name_en, name_bn, code, order_no)
values
  ('88888888-8888-4888-8888-888888888801', '11111111-1111-4111-8111-111111111111', 'N/A',             'প্রযোজ্য নয়', 'NA',  1),
  ('88888888-8888-4888-8888-888888888802', '11111111-1111-4111-8111-111111111111', 'Science',         'বিজ্ঞান',       'SCI', 2),
  ('88888888-8888-4888-8888-888888888803', '11111111-1111-4111-8111-111111111111', 'Business Studies','ব্যবসায় শিক্ষা','BUS', 3),
  ('88888888-8888-4888-8888-888888888804', '11111111-1111-4111-8111-111111111111', 'Humanities',      'মানবিক',       'HUM', 4)
on conflict do nothing;

insert into public.student_categories (id, tenant_id, name_en, name_bn, order_no)
values
  ('99999999-9999-4999-8999-999999999901', '11111111-1111-4111-8111-111111111111', 'General', 'সাধারণ', 1)
on conflict do nothing;

insert into public.semesters (id, tenant_id, name_en, name_bn, level_no)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '11111111-1111-4111-8111-111111111111', 'Annual', 'বার্ষিক', 1)
on conflict do nothing;

insert into public.terms (id, tenant_id, name_en, name_bn, order_no, is_current, is_active)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01', '11111111-1111-4111-8111-111111111111', 'N/A',            'প্রযোজ্য নয়', 1, false, true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02', '11111111-1111-4111-8111-111111111111', 'Half Yearly',    'অর্ধবার্ষিক',   2, true,  true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03', '11111111-1111-4111-8111-111111111111', 'Final Exam',     'বার্ষিক পরীক্ষা',3, false, true)
on conflict do nothing;

-- 6. SUBJECTS & GPA GRADING SCALE
insert into public.subjects (id, tenant_id, name_en, name_bn, short_name, code, order_no)
values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc01', '11111111-1111-4111-8111-111111111111', 'Bangla',             'বাংলা',          'BAN', '101', 1),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc02', '11111111-1111-4111-8111-111111111111', 'English',            'ইংরেজি',        'ENG', '107', 2),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc03', '11111111-1111-4111-8111-111111111111', 'Mathematics',        'গণিত',          'MAT', '109', 3),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc04', '11111111-1111-4111-8111-111111111111', 'Bangladesh & Global Studies', 'বাংলাদেশ ও বিশ্বপরিচয়', 'BGS', '150', 4),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc05', '11111111-1111-4111-8111-111111111111', 'General Science',    'সাধারণ বিজ্ঞান','SCI', '127', 5),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc06', '11111111-1111-4111-8111-111111111111', 'Religion & Moral Edu','ধর্ম ও নৈতিক শিক্ষা','REL','111', 6)
on conflict do nothing;

insert into public.result_grades (id, tenant_id, grade_name, min_mark, max_mark, grade_point, remarks, order_no)
values
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd01', '11111111-1111-4111-8111-111111111111', 'A+', 80.00, 100.00, 5.00, 'Outstanding', 1),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd02', '11111111-1111-4111-8111-111111111111', 'A',  70.00,  79.99, 4.00, 'Very Good',   2),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd03', '11111111-1111-4111-8111-111111111111', 'A-', 60.00,  69.99, 3.50, 'Good',        3),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd04', '11111111-1111-4111-8111-111111111111', 'B',  50.00,  59.99, 3.00, 'Satisfactory',4),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd05', '11111111-1111-4111-8111-111111111111', 'C',  40.00,  49.99, 2.00, 'Acceptable',  5),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd06', '11111111-1111-4111-8111-111111111111', 'D',  33.00,  39.99, 1.00, 'Pass',        6),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd07', '11111111-1111-4111-8111-111111111111', 'F',   0.00,  32.99, 0.00, 'Fail',        7)
on conflict do nothing;

-- 7. DESIGNATIONS, FEE CATEGORIES & DEFAULT SMS TEMPLATES
insert into public.designations (id, tenant_id, name_en, name_bn, num_of_positions, sorting_order, is_teacher_designation)
values
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01', '11111111-1111-4111-8111-111111111111', 'Principal / Head Teacher', 'অধ্যক্ষ / প্রধান শিক্ষক', 1, 1, true),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02', '11111111-1111-4111-8111-111111111111', 'Assistant Teacher',        'সহকারী শিক্ষক',          25, 2, true),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee03', '11111111-1111-4111-8111-111111111111', 'Office Assistant',         'অফিস সহকারী',            5, 3, false)
on conflict do nothing;

insert into public.fee_categories (id, tenant_id, name_en, name_bn, receipt_prefix, remarks)
values
  ('ffffffff-ffff-4fff-8fff-fffffffff101', '11111111-1111-4111-8111-111111111111', 'Monthly & Academic Fees', 'মাসিক ও একাডেমিক ফি', 'FEE-', 'Standard student fees'),
  ('ffffffff-ffff-4fff-8fff-fffffffff102', '11111111-1111-4111-8111-111111111111', 'Admission Fees',            'ভর্তি ফি',             'ADM-', 'Admission & form fees')
on conflict do nothing;

insert into public.fee_sub_categories (id, tenant_id, category_id, name_en, name_bn, is_waiver_applicable, is_absent_fine_applicable, opening_amount, order_no)
values
  ('ffffffff-ffff-4fff-8fff-fffffffff201', '11111111-1111-4111-8111-111111111111', 'ffffffff-ffff-4fff-8fff-fffffffff101', 'Tuition Fee', 'বেতন',          true,  false, 0, 1),
  ('ffffffff-ffff-4fff-8fff-fffffffff202', '11111111-1111-4111-8111-111111111111', 'ffffffff-ffff-4fff-8fff-fffffffff101', 'Exam Fee',    'পরীক্ষার ফি', true,  false, 0, 2),
  ('ffffffff-ffff-4fff-8fff-fffffffff203', '11111111-1111-4111-8111-111111111111', 'ffffffff-ffff-4fff-8fff-fffffffff102', 'Admission Fee','ভর্তি ফি',   false, false, 0, 3)
on conflict do nothing;

insert into public.sms_templates (id, tenant_id, title, body, sms_length, triggers)
values
  (
    '12121212-1212-4121-8121-121212121201',
    '11111111-1111-4111-8111-111111111111',
    'Absent Alert',
    'Dear Guardian, {student_name} (ID: {student_code}) is absent today ({date}). - {institute_name}',
    98,
    '{"student_absent": true}'::jsonb
  ),
  (
    '12121212-1212-4121-8121-121212121202',
    '11111111-1111-4111-8111-111111111111',
    'Fees Collection Receipt',
    'Received BDT {amount} for {student_name} (ID: {student_code}), Receipt #{receipt_no}. - {institute_name}',
    104,
    '{"fees_collection": true}'::jsonb
  )
on conflict do nothing;

-- 8. SAMPLE STAFF, STUDENT & ENROLLMENT (2026)
insert into public.staff_members (
  id, tenant_id, teacher_code, category, name_en, name_bn, short_name, order_no,
  gender, mobile, email, designation_id, status
)
values (
  '13131313-1313-4131-8131-131313131301',
  '11111111-1111-4111-8111-111111111111',
  'TCH-2026-001',
  'Teacher',
  'Md. Karim Uddin',
  'মোঃ করিম উদ্দিন',
  'KRM',
  1,
  'Male',
  '+8801711000001',
  'karim@school360.bd',
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02',
  'Active'
)
on conflict (tenant_id, teacher_code) do nothing;

insert into public.students (
  id, tenant_id, student_code, name_en, name_bn, gender, religion, blood_group,
  father_name_en, father_name_bn, mother_name_en, mother_name_bn,
  guardian1_name, guardian1_mobile, guardian1_relation,
  admitted_class_id, admission_date, status
)
values (
  '14141414-1414-4141-8141-141414141401',
  '11111111-1111-4111-8111-111111111111',
  '20260601001',
  'Tanvir Ahmed',
  'তানভীর আহমেদ',
  'Male',
  'Islam',
  'B+',
  'Rafiqul Islam',
  'রফিকুল ইসলাম',
  'Nasima Begum',
  'নাসিমা বেগম',
  'Rafiqul Islam',
  '+8801811000001',
  'Father',
  '55555555-5555-4555-8555-555555555509',
  '2026-01-05',
  'Active'
)
on conflict (tenant_id, student_code) do nothing;

insert into public.student_enrollments (
  id, tenant_id, student_id, year, id_segment_year, session_id,
  class_id, shift_id, section_id, semester_id, term_id, group_id, category_id, roll_no, is_current
)
values (
  '15151515-1515-4151-8151-151515151501',
  '11111111-1111-4111-8111-111111111111',
  '14141414-1414-4141-8141-141414141401',
  2026,
  2026,
  '44444444-4444-4444-8444-444444444402',
  '55555555-5555-4555-8555-555555555509',
  '66666666-6666-4666-8666-666666666601',
  '77777777-7777-4777-8777-777777777701',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02',
  '88888888-8888-4888-8888-888888888801',
  '99999999-9999-4999-8999-999999999901',
  '1',
  true
)
on conflict do nothing;

commit;