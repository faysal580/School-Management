export type Lang = 'en' | 'bn';

const dict = {
  appName: { en: 'School360 EIMS', bn: 'স্কুল৩৬০ ইআইএমএস' },
  login: { en: 'Sign in', bn: 'লগইন' },
  email: { en: 'Email', bn: 'ইমেইল' },
  password: { en: 'Password', bn: 'পাসওয়ার্ড' },
  logout: { en: 'Logout', bn: 'লগআউট' },
  year: { en: 'Year', bn: 'সাল' },
  dashboard: { en: 'Dashboard', bn: 'ড্যাশবোর্ড' },
  students: { en: 'Students', bn: 'শিক্ষার্থী' },
  addStudent: { en: 'Add Student', bn: 'নতুন শিক্ষার্থী' },
  teachers: { en: 'Teachers / Staff', bn: 'শিক্ষক / কর্মচারী' },
  attendance: { en: 'Attendance', bn: 'উপস্থিতি' },
  fees: { en: 'Student Fees', bn: 'ফি' },
  payroll: { en: 'Payroll', bn: 'বেতন' },
  accounts: { en: 'Basic Accounts', bn: 'হিসাব' },
  result: { en: 'Result', bn: 'ফলাফল' },
  accessories: { en: 'Accessories', bn: 'এক্সেসরিজ' },
  sms: { en: 'SMS / Comm.', bn: 'এসএমএস' },
  routine: { en: 'Routine', bn: 'রুটিন' },
  settings: { en: 'Basic Settings', bn: 'বেসিক সেটিংস' },
  soon: { en: 'Coming soon', bn: 'শীঘ্রই আসছে' },
  totalStudents: { en: 'Active Students', bn: 'সক্রিয় শিক্ষার্থী' },
  totalStaff: { en: 'Teachers & Staff', bn: 'শিক্ষক ও কর্মচারী' },
  smsBalance: { en: 'SMS Balance', bn: 'এসএমএস ব্যালেন্স' },
  todayPresent: { en: 'Present Today', bn: 'আজ উপস্থিত' },
  todayAbsent: { en: 'Absent Today', bn: 'আজ অনুপস্থিত' },
  classWise: { en: 'Class Wise Students', bn: 'শ্রেণি অনুযায়ী শিক্ষার্থী' },
  recentReceipts: { en: 'Latest Fee Receipts', bn: 'সর্বশেষ ফি রসিদ' },
  search: { en: 'Search name / ID', bn: 'নাম / আইডি খুঁজুন' },
  class: { en: 'Class', bn: 'শ্রেণি' },
  section: { en: 'Section', bn: 'শাখা' },
  shift: { en: 'Shift', bn: 'শিফট' },
  group: { en: 'Group', bn: 'গ্রুপ' },
  roll: { en: 'Roll', bn: 'রোল' },
  name: { en: 'Name', bn: 'নাম' },
  status: { en: 'Status', bn: 'অবস্থা' },
  mobile: { en: 'Guardian Mobile', bn: 'অভিভাবকের মোবাইল' },
  save: { en: 'Save', bn: 'সংরক্ষণ' },
  cancel: { en: 'Cancel', bn: 'বাতিল' },
  back: { en: 'Back to list', bn: 'তালিকায় ফিরুন' },
  noData: { en: 'No data found', bn: 'কোনো তথ্য নেই' },
  loading: { en: 'Loading…', bn: 'লোড হচ্ছে…' },
  saved: { en: 'Saved successfully', bn: 'সফলভাবে সংরক্ষিত হয়েছে' },
  noAccess: {
    en: 'This account is not linked to any institute. Ask an admin to add you in tenant_memberships.',
    bn: 'এই অ্যাকাউন্ট কোনো প্রতিষ্ঠানের সাথে যুক্ত নয়। অ্যাডমিনকে tenant_memberships এ যুক্ত করতে বলুন।',
  },
} as const;

export type TKey = keyof typeof dict;

export function translate(lang: Lang, key: TKey): string {
  return dict[key][lang];
}
