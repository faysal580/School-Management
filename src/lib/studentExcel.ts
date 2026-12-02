import writeXlsxFile from 'write-excel-file/browser';
import readXlsxFile from 'read-excel-file/browser';
import { supabase } from './supabase';

export const HEADERS = [
  'Student ID',
  'Roll',
  'Class',
  'Shift',
  'Section',
  'Group',
  'Category',
  'Name (English)',
  'Name (Bangla)',
  'Gender',
  'Religion',
  'Date of Birth',
  'Blood Group',
  'Father Name',
  'Father Name (Bangla)',
  'Mother Name',
  'Mother Name (Bangla)',
  'Guardian Mobile',
  'Present Address',
  'Status',
] as const;

export type Header = (typeof HEADERS)[number];
export type Rec = Partial<Record<Header, string>>;

export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const HEADER_MAP = new Map<string, Header>(HEADERS.map((h) => [norm(h), h]));

const head = () => HEADERS.map((h) => ({ value: h as string, fontWeight: 'bold' as const }));
const widths = () => HEADERS.map((h) => ({ width: Math.max(14, h.length + 4) }));

/** Download the current list (also usable as the file for "Update existing"). */
export async function downloadXlsx(rows: (string | null)[][], fileName: string) {
  await writeXlsxFile([head(), ...rows] as any, { columns: widths() } as any).toFile(fileName);
}

/** Empty template + an Instructions sheet. */
export async function downloadTemplate(fileName = 'student-import-template.xlsx') {
  const example = [
    '',
    '1',
    'SIX',
    'Morning',
    'A',
    'N/A',
    'General',
    'Rahim Uddin',
    'রহিম উদ্দিন',
    'Male',
    'Islam',
    '2014-05-21',
    'B+',
    'Karim Uddin',
    'করিম উদ্দিন',
    'Salma Begum',
    'সালমা বেগম',
    '01712345678',
    'Dhaka',
    '',
  ];
  const notes: (string | null)[][] = [
    ['HOW TO USE'],
    ['1. Fill the "Students" sheet (one student per row). Do not rename or remove the header row.'],
    ['2. Required for new students: Name (English), Class, Roll, Gender.'],
    ['3. Student ID: leave blank to auto-generate (e.g. 2026' + '06' + '001).'],
    ['4. Class / Shift / Section / Group / Category must match the names in Basic Settings (English or Bangla name).'],
    ['5. Gender: Male / Female / Other.   Date of Birth: YYYY-MM-DD or DD/MM/YYYY.'],
    ['6. Guardian Mobile: 01XXXXXXXXX (saved as +8801XXXXXXXXX).'],
    ['7. Status (update mode only): Active / Inactive.'],
    ['8. In UPDATE mode, Student ID is required and EMPTY cells are left unchanged.'],
    [''],
    ['EXAMPLE ROW (do not copy into the Students sheet unless you want this student)'],
    HEADERS.slice() as unknown as string[],
    example,
  ];
  await writeXlsxFile(
    [
      { data: [head()], sheet: 'Students', columns: widths() },
      { data: notes, sheet: 'Instructions', columns: [{ width: 110 }] },
    ] as any,
  ).toFile(fileName);
}

const cellStr = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
};

export interface ParsedFile {
  rows: Rec[];
  missing: Header[];
}

export async function parseStudentFile(file: File, required: Header[]): Promise<ParsedFile> {
  const sheets: any = await readXlsxFile(file);
  const sheet = Array.isArray(sheets)
    ? (sheets.find((s: any) => norm(String(s.sheet)) === 'students') ?? sheets[0])
    : { data: sheets };
  const data: unknown[][] = sheet?.data ?? [];
  if (data.length === 0) return { rows: [], missing: required };

  const colMap: (Header | null)[] = (data[0] as unknown[]).map((c) => HEADER_MAP.get(norm(cellStr(c))) ?? null);
  const present = new Set(colMap.filter(Boolean) as Header[]);
  const missing = required.filter((h) => !present.has(h));

  const rows: Rec[] = [];
  for (const line of data.slice(1)) {
    const rec: Rec = {};
    let any = false;
    colMap.forEach((h, i) => {
      if (!h) return;
      const v = cellStr((line as unknown[])[i]);
      if (v) any = true;
      rec[h] = v;
    });
    if (any) rows.push(rec);
  }
  return { rows, missing };
}

const SELECT =
  'roll_no, classes(name_en, order_no), shifts(name_en), sections(name_en), academic_groups:group_id(name_en), student_categories:category_id(name_en), ' +
  'students(student_code, name_en, name_bn, gender, religion, dob, blood_group, father_name_en, father_name_bn, mother_name_en, mother_name_bn, guardian1_mobile, present_address, status)';

/** Current students of a year (optionally one class), in the same column order as the template. */
export async function fetchExportRows(year: number, classId?: string): Promise<(string | null)[][]> {
  const all: any[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabase
      .from('student_enrollments')
      .select(SELECT)
      .eq('year', year)
      .eq('is_current', true)
      .order('created_at', { ascending: true })
      .range(from, from + 999);
    if (classId) q = q.eq('class_id', classId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    all.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }

  all.sort(
    (a, b) =>
      (a.classes?.order_no ?? 0) - (b.classes?.order_no ?? 0) ||
      String(a.shifts?.name_en ?? '').localeCompare(String(b.shifts?.name_en ?? '')) ||
      String(a.sections?.name_en ?? '').localeCompare(String(b.sections?.name_en ?? '')) ||
      Number(a.roll_no) - Number(b.roll_no),
  );

  return all.map((e) => {
    const s = e.students ?? {};
    return [
      s.student_code ?? '',
      e.roll_no ?? '',
      e.classes?.name_en ?? '',
      e.shifts?.name_en ?? '',
      e.sections?.name_en ?? '',
      e.academic_groups?.name_en ?? '',
      e.student_categories?.name_en ?? '',
      s.name_en ?? '',
      s.name_bn ?? '',
      s.gender ?? '',
      s.religion ?? '',
      s.dob ?? '',
      s.blood_group ?? '',
      s.father_name_en ?? '',
      s.father_name_bn ?? '',
      s.mother_name_en ?? '',
      s.mother_name_bn ?? '',
      s.guardian1_mobile ?? '',
      s.present_address ?? '',
      s.status ?? '',
    ];
  });
}
