-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TENANCY, AUTH MAPPING, ROLES & SECURITY
-- ============================================================================
create table tenants (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, -- e.g. '200897'
  name_en text not null,
  name_bn text,
  name_ar text,
  institute_type text, -- School, College, Madrasah, etc.
  eiin_emis text,
  establishment_year int,
  email text,
  mobile text,
  facebook_url text,
  youtube_url text,
  website_url text,
  domain_activation_date date,
  domain_expired_date date,
  address_en text,
  address_bn text,
  address_line2 text,
  address_line3 text,
  logo_url text,
  report_header_url text,
  marksheet_bg_url text,
  default_lang text not null default 'en' check (default_lang in ('en', 'bn')),
  active_year int not null default 2026,
  sms_balance_bdt numeric(12,2) not null default 0,
  sms_credits int not null default 0,
  global_config jsonb not null default '{}'::jsonb,
  general_config jsonb not null default '{}'::jsonb,
  theme_config jsonb not null default '{}'::jsonb,
  payment_gateway_config jsonb not null default '{}'::jsonb,
  payslip_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table branches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  mobile text,
  email text,
  address text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null, -- e.g. Super Admin, Management, Sub Teacher, Student
  description text,
  permissions jsonb not null default '[]'::jsonb,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create table tenant_memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null, -- references auth.users(id)
  role_id uuid references roles(id) on delete set null,
  branch_id uuid references branches(id) on delete set null,
  member_type text not null default 'staff' check (member_type in ('staff', 'student', 'guardian', 'admin')),
  staff_id uuid,
  student_id uuid,
  order_no int not null default 0,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create table user_tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null,
  title text not null,
  notes text,
  due_date date,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table support_tokens (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  token_code text not null,
  subject text not null,
  priority text not null default 'Normal',
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Solved', 'Closed')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table login_histories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null,
  ip_address text,
  user_agent text,
  logged_in_at timestamptz not null default now()
);

create table audit_trails (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid,
  event_type text not null check (event_type in ('Insert', 'Update', 'Delete')),
  feature_name text not null,
  route_path text,
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. BASIC SETTINGS: ACADEMIC STRUCTURE, MAPPINGS & REGIONS
-- ============================================================================
create table divisions (
  id uuid primary key default gen_random_uuid(),
  name_en text not null unique,
  name_bn text
);

create table districts (
  id uuid primary key default gen_random_uuid(),
  division_id uuid not null references divisions(id) on delete cascade,
  name_en text not null,
  name_bn text,
  serial_no int not null default 0
);

create table upazilas (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references districts(id) on delete cascade,
  name_en text not null,
  name_bn text,
  serial_no int not null default 0
);

create table post_offices (
  id uuid primary key default gen_random_uuid(),
  upazila_id uuid not null references upazilas(id) on delete cascade,
  name_en text not null,
  name_bn text,
  postal_code text
);

create table academic_sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  name_en text not null,
  name_bn text,
  code text,
  order_no int not null default 0,
  is_active boolean not null default true
);

create table classes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  short_form text,
  enabled_session text,
  order_no int not null default 0
);

create table sections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0
);

create table shifts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  login_time time,
  logout_time time,
  late_grace_minutes int not null default 0,
  absent_grace_minutes int not null default 0,
  order_no int not null default 0
);

create table faculties (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0,
  status text not null default 'Active'
);

create table academic_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  faculty_id uuid references faculties(id) on delete set null,
  name_en text not null,
  name_bn text,
  code text,
  order_no int not null default 0
);

create table student_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0
);

create table subjects (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  short_name text,
  code text,
  order_no int not null default 0
);

create table rooms (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  seat_capacity int not null default 0,
  columns_count int not null default 0,
  seats_per_column int not null default 0,
  order_no int not null default 0
);

create table semesters (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  level_no int not null default 1
);

create table terms (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0,
  is_current boolean not null default false,
  is_active boolean not null default true
);

create table main_marking_heads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid not null references classes(id) on delete cascade,
  heads jsonb not null default '[]'::jsonb
);

create table result_grades (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  grade_name text not null,
  min_mark numeric(6,2) not null,
  max_mark numeric(6,2) not null,
  grade_point numeric(4,2) not null,
  remarks text,
  order_no int not null default 0
);

create table transport_routes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  fare numeric(10,2) not null default 0
);

-- Mappings
create table class_section_mappings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  shift_id uuid references shifts(id) on delete cascade,
  section_id uuid not null references sections(id) on delete cascade,
  room_id uuid references rooms(id) on delete set null
);

create table class_group_mappings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int,
  class_id uuid not null references classes(id) on delete cascade,
  group_id uuid not null references academic_groups(id) on delete cascade
);

create table class_subject_mappings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int,
  class_id uuid not null references classes(id) on delete cascade,
  semester_id uuid references semesters(id) on delete cascade,
  term_id uuid references terms(id) on delete cascade,
  group_id uuid references academic_groups(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  is_optional boolean not null default false,
  full_marks numeric(6,2) not null default 100
);

create table class_year_month_mappings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid not null references classes(id) on delete cascade,
  month_num int not null check (month_num between 1 and 12)
);

create table class_semester_mappings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid not null references classes(id) on delete cascade,
  semester_id uuid not null references semesters(id) on delete cascade
);

create table class_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid not null references classes(id) on delete cascade,
  per_day_absent_fine numeric(10,2) not null default 0,
  per_day_late_fine numeric(10,2) not null default 0,
  extra_config jsonb not null default '{}'::jsonb
);

-- General Settings catalogs
create table co_curricular_activities (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table moral_behaviors (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  target_audience text,
  order_no int not null default 0
);

create table occupations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table education_boards (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table accessories_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  template_of text,
  template_type text,
  content jsonb not null default '{}'::jsonb
);

create table signatures_config (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  slot_no int not null,
  title text,
  level_en text,
  level_bn text,
  is_used boolean not null default false,
  use_class_teacher boolean not null default false,
  upper_level text,
  signature_url text
);

create table class_wise_signatures (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid references classes(id) on delete cascade,
  shift_id uuid references shifts(id) on delete cascade,
  section_id uuid references sections(id) on delete cascade,
  room_id uuid references rooms(id) on delete set null,
  subject_id uuid references subjects(id) on delete set null,
  staff_id uuid,
  signature_url text
);

create table subject_wise_signatures (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid references classes(id) on delete cascade,
  shift_id uuid references shifts(id) on delete cascade,
  section_id uuid references sections(id) on delete cascade,
  subject_id uuid references subjects(id) on delete cascade,
  staff_id uuid,
  signature_url text
);

-- ============================================================================
-- 3. TEACHER / STAFF & STUDENT MASTER DATA
-- ============================================================================
create table teacher_sections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table designations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  num_of_positions int not null default 1,
  sorting_order int not null default 0,
  is_teacher_designation boolean not null default true
);

create table pay_codes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null,
  description text
);

create table educational_qualifications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  is_active_for_admission boolean not null default true
);

create table staff_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  teacher_code text not null,
  category text not null check (category in ('Teacher', 'Staff', 'Admin')),
  name_en text not null,
  name_bn text,
  short_name text,
  order_no int not null default 0,
  gender text check (gender in ('Male', 'Female', 'Other')),
  mobile text,
  email text,
  designation_id uuid references designations(id) on delete set null,
  father_name_en text,
  father_name_bn text,
  mother_name_en text,
  mother_name_bn text,
  religion text,
  teacher_section_id uuid references teacher_sections(id) on delete set null,
  show_in_dashboard boolean not null default false,
  faculty_id uuid references faculties(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  is_faculty_dean boolean not null default false,
  present_address text,
  permanent_address text,
  family_mobile text,
  teacher_index_no text,
  pay_code_id uuid references pay_codes(id) on delete set null,
  per_day_salary numeric(12,2) not null default 0,
  salary_bank_name text,
  salary_bank_account text,
  subject_id uuid references subjects(id) on delete set null,
  doj date,
  dob date,
  blood_group text,
  employment_type text default 'Permanent',
  process_code text,
  nid_no text,
  mpo_date date,
  mpo_type text,
  is_former boolean not null default false,
  shifts_enabled jsonb not null default '[]'::jsonb,
  office_name text default 'Not Applicable',
  photo_url text,
  signature_url text,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, teacher_code)
);

create table staff_educations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  staff_id uuid not null references staff_members(id) on delete cascade,
  exam_name text,
  board_or_university text,
  group_or_department text,
  result text,
  passing_year text
);

create table students (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_code text not null,
  process_code text,
  name_en text not null,
  name_bn text,
  name_ar text,
  short_name text,
  gender text check (gender in ('Male', 'Female', 'Other')),
  religion text,
  blood_group text,
  dob date,
  birth_cert_no text,
  mobile text,
  email text,
  father_name_en text,
  father_name_bn text,
  father_nid text,
  father_occupation text,
  father_mobile text,
  mother_name_en text,
  mother_name_bn text,
  mother_nid text,
  mother_occupation text,
  mother_mobile text,
  guardian1_name text,
  guardian1_mobile text,
  guardian1_relation text,
  guardian2_name text,
  guardian2_mobile text,
  guardian2_relation text,
  present_address text,
  permanent_address text,
  village_en text,
  village_bn text,
  route_id uuid references transport_routes(id) on delete set null,
  division_id uuid references divisions(id) on delete set null,
  district_id uuid references districts(id) on delete set null,
  upazila_id uuid references upazilas(id) on delete set null,
  post_office_id uuid references post_offices(id) on delete set null,
  admitted_class_id uuid references classes(id) on delete set null,
  admission_date date,
  board_roll text,
  registration_no text,
  responsible_staff_id uuid references staff_members(id) on delete set null,
  photo_url text,
  father_photo_url text,
  mother_photo_url text,
  guardian1_photo_url text,
  guardian2_photo_url text,
  extra_meta jsonb not null default '{}'::jsonb,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, student_code)
);

create table student_enrollments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  year int not null,
  id_segment_year int,
  session_id uuid references academic_sessions(id) on delete set null,
  class_id uuid not null references classes(id) on delete restrict,
  shift_id uuid references shifts(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  semester_id uuid references semesters(id) on delete set null,
  term_id uuid references terms(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  category_id uuid references student_categories(id) on delete set null,
  roll_no text,
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);

create table student_previous_educations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  exam_name text,
  institute_name text,
  board_name text,
  group_name text,
  roll_no text,
  reg_no text,
  gpa text,
  passing_year text
);

create table offense_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0
);

create table disciplinary_actions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  offense_type_id uuid references offense_types(id) on delete set null,
  incident_date date not null,
  title text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table scholarships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid references students(id) on delete set null,
  kind text not null check (kind in ('Merit', 'General')),
  scholarship_type text,
  year int,
  amount numeric(12,2) not null default 0,
  is_percentage boolean not null default false,
  school_name text,
  notes text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. ATTENDANCE, HOLIDAYS, LEAVE & DAILY READ / SALAH
-- ============================================================================
create table holiday_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  short_name text
);

create table holidays (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  holiday_type_id uuid references holiday_types(id) on delete set null,
  holiday_date date not null,
  class_id uuid references classes(id) on delete cascade,
  reason text
);

create table leave_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  short_name text
);

create table teacher_attendance_settings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  day_of_week text not null check (day_of_week in ('Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri')),
  process_code text,
  teacher_code text
);

create table student_attendance_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  student_id uuid not null references students(id) on delete cascade,
  enrollment_id uuid references student_enrollments(id) on delete set null,
  attendance_date date not null,
  period_label text not null default 'First',
  source text not null default 'Manual', -- Manual | Machine
  status text not null check (status in ('Present', 'Absent', 'Leave', 'Late')),
  in_time time,
  out_time time,
  comments text,
  created_at timestamptz not null default now(),
  unique (tenant_id, student_id, attendance_date, period_label)
);

create table student_leaves (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  leave_type_id uuid references leave_types(id) on delete set null,
  from_date date not null,
  to_date date not null,
  reason text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  created_at timestamptz not null default now()
);

create table student_attendance_processes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  mode text not null default 'Exam', -- Exam | Month
  exam_name text,
  month_num int,
  class_id uuid references classes(id) on delete cascade,
  shift_id uuid references shifts(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  semester_id uuid references semesters(id) on delete set null,
  term_id uuid references terms(id) on delete set null,
  from_date date,
  to_date date,
  class_periods int not null default 0,
  created_at timestamptz not null default now()
);

create table daily_read_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  entry_date date not null,
  class_id uuid not null references classes(id) on delete cascade,
  shift_id uuid references shifts(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  subject_id uuid references subjects(id) on delete set null,
  student_id uuid references students(id) on delete cascade,
  details text,
  created_at timestamptz not null default now()
);

create table student_namaz_attendances (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  attendance_date date not null,
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid references classes(id) on delete set null,
  shift_id uuid references shifts(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  semester_id uuid references semesters(id) on delete set null,
  term_id uuid references terms(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  status text not null default 'Present',
  comments text
);

create table staff_attendance_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  staff_id uuid not null references staff_members(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('Present', 'Absent', 'Leave', 'Late', 'Movement')),
  in_time time,
  out_time time,
  remarks text,
  unique (tenant_id, staff_id, attendance_date)
);

create table staff_leaves (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  staff_id uuid not null references staff_members(id) on delete cascade,
  leave_type_id uuid references leave_types(id) on delete set null,
  from_date date not null,
  to_date date not null,
  days_count int not null default 1,
  reason text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected'))
);

create table movement_registers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  staff_id uuid not null references staff_members(id) on delete cascade,
  from_date date not null,
  to_date date not null,
  in_time time,
  out_time time,
  is_auto_login boolean not null default false,
  purpose text
);

-- ============================================================================
-- 5. STUDENT FEES, COLLECTIONS & GATEWAY TRANSACTIONS
-- ============================================================================
create table fee_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  receipt_prefix text,
  remarks text
);

create table fee_sub_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid not null references fee_categories(id) on delete cascade,
  name_en text not null,
  name_bn text,
  is_waiver_applicable boolean not null default true,
  is_absent_fine_applicable boolean not null default false,
  opening_amount numeric(12,2) not null default 0,
  order_no int not null default 0
);

create table fee_allocations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid references classes(id) on delete cascade,
  shift_id uuid references shifts(id) on delete cascade,
  section_id uuid references sections(id) on delete cascade,
  semester_id uuid references semesters(id) on delete set null,
  term_id uuid references terms(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  category_id uuid references student_categories(id) on delete set null,
  fee_category_id uuid references fee_categories(id) on delete set null,
  fee_sub_category_id uuid not null references fee_sub_categories(id) on delete cascade,
  student_id uuid references students(id) on delete cascade, -- null = class/group allocation
  amount numeric(12,2) not null default 0
);

create table student_fee_waivers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  student_id uuid not null references students(id) on delete cascade,
  fee_category_id uuid references fee_categories(id) on delete cascade,
  fee_sub_category_id uuid references fee_sub_categories(id) on delete cascade,
  amount numeric(12,2) not null default 0,
  is_percentage boolean not null default false,
  applicable_from_month int
);

create table other_fees_purposes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table fee_collections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  student_id uuid not null references students(id) on delete cascade,
  enrollment_id uuid references student_enrollments(id) on delete set null,
  receipt_no text not null,
  serial_no text,
  collection_type text not null default 'Manual', -- Manual | POC | CashDeposit | Payslip | Quick | SpecialCare | Other | BoardExam
  fees_month text,
  collection_date date not null default current_date,
  total_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  due_amount numeric(12,2) not null default 0,
  payment_method text default 'Cash',
  purpose_id uuid references other_fees_purposes(id) on delete set null,
  collected_by uuid,
  created_at timestamptz not null default now()
);

create table fee_collection_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  collection_id uuid not null references fee_collections(id) on delete cascade,
  fee_sub_category_id uuid references fee_sub_categories(id) on delete set null,
  month_label text,
  amount numeric(12,2) not null default 0,
  waiver_amount numeric(12,2) not null default 0,
  fine_amount numeric(12,2) not null default 0,
  net_amount numeric(12,2) not null default 0
);

create table gateway_stores (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  vendor text not null, -- bKash, Nagad, Rocket, SSLCommerz, Bank, etc.
  store_id text,
  service_charge numeric(8,4) not null default 0,
  store_password text,
  app_key text,
  app_secret text,
  is_active boolean not null default true
);

create table payment_transactions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  context_type text not null, -- Admission | ConfirmAdmission | StudentFees | Alumni | BoardExam | ManualPayslip
  reference_id text,
  transaction_id text not null,
  payment_method text,
  account_no text,
  payer_name text,
  payer_mobile text,
  student_id uuid references students(id) on delete set null,
  class_id uuid references classes(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  gender text,
  amount numeric(12,2) not null default 0,
  is_paid boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 6. PAYROLL & EMPLOYEE FUNDS
-- ============================================================================
create table salary_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  short_name text,
  entry_type text not null default 'Addition', -- Addition | Deduction
  rounding_type text default 'None',
  flag_label text,
  order_no int not null default 0
);

create table allowance_deduction_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  entry_type text not null check (entry_type in ('Allowance', 'Deduction')),
  rounding_type text default 'None',
  order_no int not null default 0
);

create table salary_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  order_no int not null default 0
);

create table loan_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  is_from_employee_fund boolean not null default false
);

create table staff_other_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0
);

create table salary_type_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  salary_category_id uuid not null references salary_categories(id) on delete cascade,
  salary_type_id uuid not null references salary_types(id) on delete cascade,
  percentage_amount numeric(8,2) not null default 0
);

create table staff_salary_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  staff_id uuid not null references staff_members(id) on delete cascade,
  salary_category_id uuid references salary_categories(id) on delete set null,
  gross_salary numeric(12,2) not null default 0,
  components jsonb not null default '[]'::jsonb
);

create table staff_loans (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  loan_code text not null,
  staff_id uuid not null references staff_members(id) on delete cascade,
  loan_type_id uuid references loan_types(id) on delete set null,
  loan_date date not null,
  amount numeric(12,2) not null default 0,
  remarks text
);

create table misc_salary_adjustments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  staff_id uuid not null references staff_members(id) on delete cascade,
  year int not null,
  month_num int not null,
  adj_type text not null check (adj_type in ('Addition', 'Deduction')),
  amount numeric(12,2) not null default 0,
  notes text
);

create table salary_processes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  month_num int not null,
  status text not null default 'Processed',
  processed_at timestamptz not null default now(),
  unique (tenant_id, year, month_num)
);

create table salary_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  salary_process_id uuid references salary_processes(id) on delete set null,
  staff_id uuid not null references staff_members(id) on delete cascade,
  year int not null,
  month_num int not null,
  gross_amount numeric(12,2) not null default 0,
  deductions_amount numeric(12,2) not null default 0,
  net_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  payment_status text not null default 'Unpaid' check (payment_status in ('Paid', 'Unpaid', 'Partial')),
  paid_at timestamptz
);

create table bank_advice_instructions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  month_num int not null,
  template_name text,
  bank_account_no text,
  bank_account_title text,
  amount numeric(12,2) not null default 0
);

create table fund_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null
);

create table employee_fund_transactions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  tx_code text not null,
  staff_id uuid not null references staff_members(id) on delete cascade,
  fund_type_id uuid references fund_types(id) on delete set null,
  tx_type text not null check (tx_type in ('Deposit', 'Withdraw', 'Interest', 'Adjustment')),
  tx_date date not null,
  amount numeric(12,2) not null default 0,
  notes text
);

-- ============================================================================
-- 7. BASIC ACCOUNTS (CHART OF ACCOUNTS, VOUCHERS & TRANSFERS)
-- ============================================================================
create table asset_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  account_type text,
  code text,
  opening_balance numeric(14,2) not null default 0,
  cost_center_id uuid
);

create table liabilities_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  code text,
  opening_balance numeric(14,2) not null default 0,
  remarks text
);

create table income_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  remarks text
);

create table expense_parent_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  code text
);

create table expense_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  parent_id uuid references expense_parent_categories(id) on delete cascade,
  name_en text not null,
  code text,
  opening_balance numeric(14,2) not null default 0,
  remarks text
);

create table cost_centers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  is_default boolean not null default false,
  opening_balance numeric(14,2) not null default 0,
  asset_category_id uuid references asset_categories(id) on delete set null
);

alter table asset_categories
  add constraint fk_asset_cost_center
  foreign key (cost_center_id) references cost_centers(id) on delete set null;

create table fund_configurations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  class_id uuid not null references classes(id) on delete cascade,
  config jsonb not null default '{}'::jsonb
);

create table checkbooks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  bank_name text not null,
  account_title text not null,
  start_page_no int not null,
  end_page_no int not null
);

create table account_vouchers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  voucher_type text not null check (voucher_type in ('Income', 'Expense', 'Liability', 'FundTransfer', 'CostCenterTransfer')),
  voucher_no text not null,
  voucher_date date not null default current_date,
  asset_category_id uuid references asset_categories(id) on delete set null,
  to_asset_category_id uuid references asset_categories(id) on delete set null,
  liabilities_category_id uuid references liabilities_categories(id) on delete set null,
  income_category_id uuid references income_categories(id) on delete set null,
  expense_category_id uuid references expense_categories(id) on delete set null,
  cost_center_id uuid references cost_centers(id) on delete set null,
  to_cost_center_id uuid references cost_centers(id) on delete set null,
  transaction_type text, -- CASH | CHEQUE | CARD | MFS / ONLINE
  checkbook_id uuid references checkbooks(id) on delete set null,
  cheque_page_no int,
  collected_by text,
  amount numeric(14,2) not null default 0,
  remarks text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. RESULT, EXAMS, SUBJECT ASSIGNMENTS & SHORT ASSESSMENTS
-- ============================================================================
create table exam_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  type_label text,
  class_ids jsonb not null default '[]'::jsonb
);

create table exams (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  term_id uuid references terms(id) on delete set null,
  semester_id uuid references semesters(id) on delete set null,
  exam_type_id uuid references exam_types(id) on delete set null,
  name_en text not null,
  name_bn text,
  is_published boolean not null default false,
  show_on_website boolean not null default false,
  is_locked boolean not null default false,
  exam_order int not null default 0
);

create table student_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  student_id uuid not null references students(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  is_fourth_subject boolean not null default false
);

create table bulk_mark_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  config jsonb not null default '{}'::jsonb
);

create table student_marks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  exam_id uuid not null references exams(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  marks_breakdown jsonb not null default '{}'::jsonb,
  total_obtained numeric(7,2) not null default 0,
  is_absent boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (tenant_id, exam_id, student_id, subject_id)
);

create table short_assessment_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table short_assessments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  term_id uuid references terms(id) on delete set null,
  assessment_type_id uuid references short_assessment_types(id) on delete set null,
  name_en text not null,
  name_bn text,
  assessment_date date
);

create table short_assessment_marks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  short_assessment_id uuid not null references short_assessments(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  obtained_marks numeric(7,2) not null default 0,
  unique (tenant_id, short_assessment_id, student_id, subject_id)
);

create table exam_results (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  exam_id uuid not null references exams(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid references classes(id) on delete set null,
  total_marks numeric(8,2) not null default 0,
  gpa numeric(4,2) not null default 0,
  letter_grade text,
  is_passed boolean not null default false,
  failed_subjects_count int not null default 0,
  class_position int,
  section_position int,
  special_consideration boolean not null default false,
  computed_at timestamptz not null default now(),
  unique (tenant_id, exam_id, student_id)
);

-- ============================================================================
-- 9. ACCESSORIES, CERTIFICATES & DYNAMIC FORMS
-- ============================================================================
create table seat_plans (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  exam_id uuid references exams(id) on delete set null,
  name text not null,
  shift_id uuid references shifts(id) on delete set null,
  room_id uuid references rooms(id) on delete set null,
  allocated_count int not null default 0,
  status text not null default 'Active',
  allocation_json jsonb not null default '[]'::jsonb
);

create table student_documents_register (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  doc_type text not null, -- Testimonial | TC | Certificate | Register
  serial_no text not null,
  student_id uuid references students(id) on delete set null,
  student_name text,
  class_group_label text,
  cgpa_or_credit text,
  issue_date date,
  left_date date,
  template_name text,
  extra_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table dynamic_forms (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  title text not null,
  slug text not null,
  fee_amount numeric(12,2) not null default 0,
  fields_schema jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create table dynamic_form_submissions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  form_id uuid not null references dynamic_forms(id) on delete cascade,
  applicant_name text,
  mobile text,
  payload jsonb not null default '{}'::jsonb,
  payment_status text not null default 'Unpaid',
  submitted_at timestamptz not null default now()
);

-- ============================================================================
-- 10. SMS / COMMUNICATION & APP NOTIFICATIONS
-- ============================================================================
create table sms_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  title text not null,
  body text not null,
  sms_length int not null default 0,
  triggers jsonb not null default '{}'::jsonb
);

create table phonebook_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  note text
);

create table phonebook_contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid references phonebook_categories(id) on delete set null,
  name text not null,
  designation text,
  mobile text not null
);

create table voice_audios (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  title text not null,
  audio_url text not null,
  created_at timestamptz not null default now()
);

create table voice_campaigns (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  audio_id uuid references voice_audios(id) on delete set null,
  created_at timestamptz not null default now()
);

create table voice_sms_dispatches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  campaign_id uuid references voice_campaigns(id) on delete set null,
  class_id uuid references classes(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  cost numeric(12,2) not null default 0,
  status text not null default 'Queued',
  sent_at timestamptz not null default now()
);

create table sms_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  source_type text not null, -- Guardian | Absent | Present | AttendanceSummary | AllStudents | Teacher | Admission | Result | ShortAssessment | FeeDue | PhoneBook | Excel | Birthday | Auto
  recipient_type text,
  recipient_name text,
  mobile text not null,
  message_body text not null,
  sms_count int not null default 1,
  cost numeric(10,2) not null default 0,
  status text not null default 'SUCCESS', -- SUCCESS | ERROR | Invalid MSISDN
  is_auto boolean not null default false,
  sent_at timestamptz not null default now()
);

create table sms_recharges (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  amount_bdt numeric(12,2) not null,
  sms_credits int not null default 0,
  transaction_ref text,
  recharged_at timestamptz not null default now()
);

create table app_announcements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  class_id uuid references classes(id) on delete set null,
  message text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 11. ROUTINES (CLASS & EXAM)
-- ============================================================================
create table class_periods (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0
);

create table routine_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  year int not null,
  from_date date,
  to_date date
);

create table period_time_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  routine_config_id uuid not null references routine_configs(id) on delete cascade,
  shift_id uuid not null references shifts(id) on delete cascade,
  schedule_json jsonb not null default '[]'::jsonb
);

create table class_routines (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  routine_config_id uuid not null references routine_configs(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  shift_id uuid references shifts(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  day_of_week text not null,
  period_id uuid references class_periods(id) on delete set null,
  subject_id uuid references subjects(id) on delete set null,
  staff_id uuid references staff_members(id) on delete set null,
  room_id uuid references rooms(id) on delete set null
);

create table exam_sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  header_text text,
  start_time time,
  end_time time
);

create table exam_routines (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  exam_id uuid not null references exams(id) on delete cascade,
  exam_session_id uuid references exam_sessions(id) on delete set null,
  class_id uuid not null references classes(id) on delete cascade,
  group_id uuid references academic_groups(id) on delete set null,
  subject_id uuid references subjects(id) on delete set null,
  exam_date date,
  start_time time,
  end_time time,
  room_id uuid references rooms(id) on delete set null
);

-- ============================================================================
-- 12. INVENTORY, FIXED ASSETS & HOSTEL
-- ============================================================================
create table inventory_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  code text
);

create table inventory_sub_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid not null references inventory_categories(id) on delete cascade,
  name text not null,
  code text
);

create table warehouses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  location text
);

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  mobile text,
  address text
);

create table inventory_customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  customer_code text,
  name text not null,
  present_address text,
  village_name text,
  mobile text,
  email text,
  designation text,
  division_id uuid references divisions(id) on delete set null,
  district_id uuid references districts(id) on delete set null,
  upazila_id uuid references upazilas(id) on delete set null,
  post_office_id uuid references post_offices(id) on delete set null
);

create table inventory_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  sub_category_id uuid references inventory_sub_categories(id) on delete set null,
  code text not null,
  name text not null,
  opening_qty numeric(12,2) not null default 0,
  stock_qty numeric(12,2) not null default 0,
  sell_price numeric(12,2) not null default 0,
  is_online_sell boolean not null default false
);

create table inventory_purchases (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  purchase_no text not null,
  supplier_id uuid references suppliers(id) on delete set null,
  warehouse_id uuid references warehouses(id) on delete set null,
  purchase_date date not null default current_date,
  discount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  due_amount numeric(12,2) not null default 0,
  items_json jsonb not null default '[]'::jsonb
);

create table inventory_sales (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  invoice_no text not null,
  sale_from text not null default 'Manual', -- Manual | Online
  customer_type text not null default 'Student', -- Student | Other
  customer_id uuid references inventory_customers(id) on delete set null,
  student_id uuid references students(id) on delete set null,
  sale_date date not null default current_date,
  total_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  due_amount numeric(12,2) not null default 0,
  items_json jsonb not null default '[]'::jsonb
);

create table online_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  order_code text not null,
  student_id uuid references students(id) on delete set null,
  customer_name text,
  mobile text,
  total_amount numeric(12,2) not null default 0,
  payment_status text not null default 'Unpaid',
  order_status text not null default 'Pending',
  items_json jsonb not null default '[]'::jsonb,
  ordered_at timestamptz not null default now()
);

-- Fixed Assets
create table fixed_asset_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null
);

create table fixed_asset_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid not null references fixed_asset_categories(id) on delete cascade,
  name text not null
);

create table fixed_asset_locations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  branch_label text,
  building text,
  floor_name text,
  location_type text check (location_type in ('STORE', 'ROOM', 'SERVICE'))
);

create table fixed_asset_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  ref_code text,
  movement_date date not null default current_date,
  movement_type text not null check (movement_type in ('OPENING', 'PURCHASE', 'TRANSFER', 'RETURN', 'STATUS', 'DISPOSAL', 'LOSS')),
  asset_item_id uuid references fixed_asset_items(id) on delete set null,
  quantity int not null default 1,
  source_location_id uuid references fixed_asset_locations(id) on delete set null,
  source_condition text, -- GOOD | REPAIR | UNUSABLE
  destination_location_id uuid references fixed_asset_locations(id) on delete set null,
  destination_condition text, -- GOOD | REPAIR | UNUSABLE
  asset_code text,
  serial_number text,
  acquisition_cost numeric(14,2) not null default 0,
  supplier_id uuid references suppliers(id) on delete set null,
  warranty_until date,
  maintenance_details text,
  service_provider text,
  service_cost numeric(12,2) not null default 0,
  next_service_date date,
  remarks text
);

-- Hostel & Food Stock
create table hostel_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null
);

create table hostel_room_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null
);

create table hostels (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  hostel_type_id uuid references hostel_types(id) on delete set null,
  name text not null,
  address text
);

create table hostel_rooms (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  hostel_id uuid not null references hostels(id) on delete cascade,
  room_type_id uuid references hostel_room_types(id) on delete set null,
  room_label text not null,
  total_seats int not null default 0,
  cost_per_seat numeric(12,2) not null default 0
);

create table hostel_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  hostel_id uuid not null references hostels(id) on delete cascade,
  room_id uuid not null references hostel_rooms(id) on delete cascade,
  hostel_fee numeric(12,2) not null default 0,
  joined_at date not null default current_date
);

create table hostel_food_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  status text not null default 'Active'
);

create table hostel_food_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid references hostel_food_categories(id) on delete set null,
  name text not null,
  unit_type text,
  status text not null default 'Active'
);

create table hostel_food_stocks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  direction text not null check (direction in ('IN', 'OUT')),
  entry_date date not null default current_date,
  food_item_id uuid not null references hostel_food_items(id) on delete cascade,
  qty_kg numeric(12,3) not null default 0,
  qty_piece numeric(12,2) not null default 0,
  qty_liter numeric(12,3) not null default 0,
  meal_type text, -- Breakfast | Lunch | Dinner | Other
  remarks text
);

-- ============================================================================
-- 13. SMALLER MODULES (NOTEBOOK, CALL CENTER, SELF SERVICE, LIBRARY, ETC.)
-- ============================================================================
create table notebooks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  entry_date date not null default current_date,
  class_id uuid references classes(id) on delete set null,
  shift_id uuid references shifts(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  semester_id uuid references semesters(id) on delete set null,
  term_id uuid references terms(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  subject_id uuid references subjects(id) on delete set null,
  content text,
  added_by uuid
);

create table call_center_statuses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null
);

create table call_center_packages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  amount numeric(12,2) not null default 0,
  commission_amount numeric(12,2) not null default 0,
  remarks text
);

create table call_center_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  caller_name text,
  mobile text not null,
  package_id uuid references call_center_packages(id) on delete set null,
  status_id uuid references call_center_statuses(id) on delete set null,
  assigned_user_id uuid,
  note text,
  created_at timestamptz not null default now()
);

create table service_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  is_free boolean not null default false,
  amount numeric(12,2) not null default 0,
  attachment_included boolean not null default false,
  attachment_name text,
  delivery_type text not null default 'Online', -- Online | Physical | Both
  status text not null default 'Active'
);

create table service_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  receipt_no text not null,
  service_type_id uuid references service_types(id) on delete set null,
  requester_name text not null,
  mobile text,
  request_date date not null default current_date,
  delivery_type text,
  amount numeric(12,2) not null default 0,
  attachment_url text,
  status text not null default 'Pending'
);

-- Library
create table library_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  order_no int not null default 0
);

create table library_writers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table library_co_writers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table library_publishers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table library_locations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table library_supplier_sources (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  notes text,
  is_donation boolean not null default false
);

create table library_books (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  isbn text,
  name text not null,
  category_id uuid references library_categories(id) on delete set null,
  writer_id uuid references library_writers(id) on delete set null,
  co_writer_id uuid references library_co_writers(id) on delete set null,
  publisher_id uuid references library_publishers(id) on delete set null,
  location_id uuid references library_locations(id) on delete set null,
  photo_url text,
  total_copies int not null default 0,
  available_copies int not null default 0
);

create table library_book_purchases (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  voucher_no text not null,
  accession_no text,
  supplier_source_id uuid references library_supplier_sources(id) on delete set null,
  purchase_date date not null default current_date,
  book_value numeric(12,2) not null default 0,
  voucher_value numeric(12,2) not null default 0
);

create table library_circulations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  tx_type text not null check (tx_type in ('ISSUE', 'RETURN')),
  ref_no text not null,
  member_type text not null check (member_type in ('Student', 'Teacher')),
  student_id uuid references students(id) on delete set null,
  staff_id uuid references staff_members(id) on delete set null,
  book_id uuid references library_books(id) on delete set null,
  tx_date date not null default current_date,
  fine_amount numeric(10,2) not null default 0,
  discount_amount numeric(10,2) not null default 0,
  paid_amount numeric(10,2) not null default 0,
  remarks text,
  handled_by uuid
);

-- Video Classes
create table video_classes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  title text not null,
  video_url text not null,
  class_id uuid references classes(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  subject_id uuid references subjects(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Donation Book
create table donation_book_statuses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null
);

create table donation_parties (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  mobile text
);

create table donation_books (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text,
  name text not null,
  status_id uuid references donation_book_statuses(id) on delete set null
);

create table donation_book_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  book_id uuid not null references donation_books(id) on delete cascade,
  party_id uuid not null references donation_parties(id) on delete cascade,
  status_id uuid references donation_book_statuses(id) on delete set null,
  assign_date date not null default current_date,
  assign_note text,
  is_returned boolean not null default false,
  return_date date,
  return_note text
);

-- Career
create table job_circulars (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  circular_type text,
  title text not null,
  vacancy int not null default 1,
  form_start date,
  form_end date,
  fee_amount numeric(12,2) not null default 0,
  status text not null default 'Open'
);

create table job_applications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  circular_id uuid not null references job_circulars(id) on delete cascade,
  application_code text not null,
  applicant_name text not null,
  mobile text not null,
  gender text,
  applied_at timestamptz not null default now(),
  payment_status text not null default 'Unpaid',
  amount numeric(12,2) not null default 0,
  details jsonb not null default '{}'::jsonb
);

-- Inspection
create table inspection_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text
);

create table inspection_organizations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text,
  name text not null,
  address text,
  village_name text,
  mobile text,
  division_id uuid references divisions(id) on delete set null,
  district_id uuid references districts(id) on delete set null,
  upazila_id uuid references upazilas(id) on delete set null,
  post_office_id uuid references post_offices(id) on delete set null
);

create table inspection_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  inspection_type_id uuid references inspection_types(id) on delete set null,
  organization_id uuid references inspection_organizations(id) on delete set null,
  class_id uuid references classes(id) on delete set null,
  inspection_date date not null default current_date,
  total_students int not null default 0,
  class_wise_mark numeric(8,2),
  notes text,
  created_by uuid
);

-- ============================================================================
-- 14. WEBSITE, ONLINE ADMISSION, LOTTERY & ALUMNI
-- ============================================================================
create table admission_fee_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  term_id uuid references terms(id) on delete set null,
  semester_id uuid references semesters(id) on delete set null,
  class_id uuid not null references classes(id) on delete cascade,
  amount numeric(12,2) not null default 0
);

create table admission_subject_configs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  semester_id uuid references semesters(id) on delete set null,
  subject_id uuid not null references subjects(id) on delete cascade,
  config jsonb not null default '{}'::jsonb
);

create table admission_wards (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null
);

create table admission_unions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null
);

create table business_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  order_no int not null default 0
);

create table admission_applications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  application_id text not null,
  applicant_name text not null,
  father_name text,
  mother_name text,
  gender text,
  mobile text,
  quota text, -- Freedom Fighters | Dependent | Disability | Other
  siblings_flag text,
  class_id uuid references classes(id) on delete set null,
  shift_id uuid references shifts(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  semester_id uuid references semesters(id) on delete set null,
  term_id uuid references terms(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  subject_id uuid references subjects(id) on delete set null,
  photo_url text,
  payment_status text not null default 'Not Payment', -- Not Payment | Paid
  admitted_status text not null default 'Pending', -- Pending | Admitted
  lottery_status text default 'None', -- Winner | Waiting | None
  lottery_serial int,
  applied_at timestamptz not null default now(),
  unique (tenant_id, year, application_id)
);

-- Alumni
create table alumni_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  short_code text,
  order_no int not null default 0
);

create table alumni_member_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  is_lifetime boolean not null default false,
  years_count int,
  amount numeric(12,2) not null default 0,
  is_active boolean not null default true
);

create table alumni_applications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  year int not null,
  application_id text not null,
  batch_id uuid references alumni_batches(id) on delete set null,
  member_type_id uuid references alumni_member_types(id) on delete set null,
  group_id uuid references academic_groups(id) on delete set null,
  shift_id uuid references shifts(id) on delete set null,
  gender text,
  name text not null,
  mobile text,
  donations numeric(12,2) not null default 0,
  amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  is_manual_payment boolean not null default false,
  payment_status text not null default 'Not Payment',
  confirmation_status text not null default 'Pending',
  last_payment_year int,
  applied_at timestamptz not null default now()
);

-- Website CMS & Content
create table cms_content_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name_en text not null,
  name_bn text,
  icon text,
  order_no int not null default 0
);

create table cms_content_sub_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid not null references cms_content_categories(id) on delete cascade,
  name_en text not null,
  name_bn text,
  content_type text not null default 'List', -- List | Paragraph
  order_no int not null default 0
);

create table cms_contents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  slot_key text not null, -- paragraph | list | menu_list | menu_paragraph | media | interface | slide | popup | person | committee | headmaster | success_student | notice | result_upload | why_choose | news_event | donor | founder | message_card | digital_content | document | home_news | link | video_gallery | photo_event | gallery_image | single_page | instruction
  sub_category_id uuid references cms_content_sub_categories(id) on delete set null,
  menu_key text,
  title_en text,
  title_bn text,
  body_en text,
  body_bn text,
  event_date date,
  publish_date date,
  from_date date,
  to_date date,
  order_no int not null default 0,
  is_active boolean not null default true,
  file_url text,
  media_url text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table contact_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  email text,
  mobile text,
  subject text,
  message text not null,
  received_at timestamptz not null default now()
);

create table program_participants (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category text not null,
  participant_name text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);