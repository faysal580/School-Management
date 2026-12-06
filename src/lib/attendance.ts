import { supabase } from './supabase';
import type { Filter } from '../components/ClassFilter';

export type Status = 'Present' | 'Absent' | 'Leave' | 'Late';

export interface Stu {
  enrollmentId: string;
  studentId: string;
  roll: string | null;
  code: string;
  name_en: string;
  name_bn: string | null;
  mobile: string | null;
}

export const STATUS_STYLE: Record<Status, { on: string; letter: string }> = {
  Present: { on: 'bg-emerald-600 text-white border-emerald-600', letter: 'P' },
  Absent: { on: 'bg-rose-600 text-white border-rose-600', letter: 'A' },
  Leave: { on: 'bg-sky-600 text-white border-sky-600', letter: 'L' },
  Late: { on: 'bg-amber-500 text-white border-amber-500', letter: 'T' },
};

export const chunk = <T,>(arr: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};

/** Active students enrolled this year in the chosen class / shift / section / group, ordered by roll. */
export async function fetchRoster(year: number, f: Filter): Promise<Stu[]> {
  let q = supabase
    .from('student_enrollments')
    .select('id, roll_no, student_id, students(student_code, name_en, name_bn, guardian1_mobile, status)')
    .eq('year', year)
    .eq('is_current', true)
    .eq('class_id', f.classId);
  if (f.shiftId) q = q.eq('shift_id', f.shiftId);
  if (f.sectionId) q = q.eq('section_id', f.sectionId);
  if (f.groupId) q = q.eq('group_id', f.groupId);
  const { data, error } = await q.limit(1000);
  if (error) throw new Error(error.message);

  return ((data as any[]) ?? [])
    .filter((r) => r.students && r.students.status === 'Active')
    .map((r) => ({
      enrollmentId: r.id,
      studentId: r.student_id,
      roll: r.roll_no,
      code: r.students.student_code,
      name_en: r.students.name_en,
      name_bn: r.students.name_bn,
      mobile: r.students.guardian1_mobile,
    }))
    .sort((a, b) => Number(a.roll) - Number(b.roll) || a.name_en.localeCompare(b.name_en));
}

/** All attendance rows for the given students between two dates (handles the 1000-row API page limit). */
export async function fetchRecords(
  studentIds: string[],
  from: string,
  to: string,
): Promise<{ student_id: string; attendance_date: string; status: Status }[]> {
  const out: any[] = [];
  for (const ids of chunk(studentIds, 40)) {
    for (let start = 0; ; start += 1000) {
      const { data, error } = await supabase
        .from('student_attendance_records')
        .select('student_id, attendance_date, status')
        .in('student_id', ids)
        .eq('period_label', 'First')
        .gte('attendance_date', from)
        .lte('attendance_date', to)
        .range(start, start + 999);
      if (error) throw new Error(error.message);
      out.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
  }
  return out;
}

/** Returns a warning text if the date is a configured holiday for this class (or for everyone). */
export async function holidayReason(date: string, classId: string): Promise<string | null> {
  const { data } = await supabase.from('holidays').select('reason, class_id').eq('holiday_date', date);
  const hit = ((data as any[]) ?? []).find((h) => !h.class_id || h.class_id === classId);
  return hit ? hit.reason || 'Holiday' : null;
}
