import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { label, useLookups } from '../lib/useLookups';
import { downloadXlsx, fetchExportRows } from '../lib/studentExcel';

interface Row {
  id: string;
  roll_no: string | null;
  students: { id: string; student_code: string; name_en: string; name_bn: string | null; guardian1_mobile: string | null; status: string } | null;
  classes: { id: string; name_en: string; name_bn: string | null } | null;
  sections: { name_en: string; name_bn: string | null } | null;
  shifts: { name_en: string; name_bn: string | null } | null;
  academic_groups: { name_en: string; name_bn: string | null } | null;
}

export default function Students() {
  const { t, year, lang, can } = useApp();
  const lk = useLookups();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [classId, setClassId] = useState('');
  const [text, setText] = useState('');
  const [exporting, setExporting] = useState(false);

  async function doExport() {
    setExporting(true);
    try {
      const data = await fetchExportRows(year, classId || undefined);
      if (data.length === 0) alert(t('noData'));
      else await downloadXlsx(data, `students-${year}.xlsx`);
    } catch (e: any) {
      alert(e.message);
    }
    setExporting(false);
  }

  useEffect(() => {
    setLoading(true);
    let q = supabase
      .from('student_enrollments')
      .select(
        'id, roll_no, students(id, student_code, name_en, name_bn, guardian1_mobile, status), classes(id, name_en, name_bn), sections(name_en, name_bn), shifts(name_en, name_bn), academic_groups:group_id(name_en, name_bn)',
      )
      .eq('year', year)
      .eq('is_current', true)
      .limit(1000);
    if (classId) q = q.eq('class_id', classId);
    q.then(({ data, error }) => {
      if (error) console.error(error);
      setRows((data as any) ?? []);
      setLoading(false);
    });
  }, [year, classId]);

  const filtered = useMemo(() => {
    const s = text.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (!s || !r.students) return true;
      return (
        r.students.name_en.toLowerCase().includes(s) ||
        (r.students.name_bn ?? '').includes(s) ||
        r.students.student_code.toLowerCase().includes(s) ||
        (r.students.guardian1_mobile ?? '').includes(s)
      );
    });
    return list.sort((a, b) => Number(a.roll_no) - Number(b.roll_no));
  }, [rows, text]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-bold text-slate-900">
          {t('students')} <span className="text-sm font-normal text-slate-500">({filtered.length})</span>
        </h1>
        <input className="input !w-56" placeholder={t('search')} value={text} onChange={(e) => setText(e.target.value)} />
        <select className="input !w-40" value={classId} onChange={(e) => setClassId(e.target.value)}>
          <option value="">{t('class')}: All</option>
          {lk.classes.map((c) => (
            <option key={c.id} value={c.id}>{label(c, lang)}</option>
          ))}
        </select>
        <button className="btn btn-ghost" disabled={exporting} onClick={doExport}>
          ⬇ {exporting ? '…' : t('export')}
        </button>
        {can('students.*') && (
          <>
            <Link to="/students/bulk" className="btn btn-ghost">⇪ {t('bulkImport')}</Link>
            <Link to="/students/new" className="btn btn-primary">+ {t('addStudent')}</Link>
          </>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th">#</th>
              <th className="th">ID</th>
              <th className="th">{t('name')}</th>
              <th className="th">{t('class')} · {t('shift')} · {t('section')}</th>
              <th className="th">{t('group')}</th>
              <th className="th">{t('roll')}</th>
              <th className="th">{t('mobile')}</th>
              <th className="th">{t('status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr><td className="td text-slate-500" colSpan={8}>{t('loading')}</td></tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr><td className="td text-slate-500" colSpan={8}>{t('noData')}</td></tr>
            )}
            {filtered.map((r, i) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="td text-slate-400">{i + 1}</td>
                <td className="td font-mono text-xs">{r.students?.student_code}</td>
                <td className="td font-medium">
                  {lang === 'bn' && r.students?.name_bn ? r.students.name_bn : r.students?.name_en}
                </td>
                <td className="td">
                  {r.classes && label(r.classes, lang)}
                  {r.shifts && ` · ${label(r.shifts, lang)}`}
                  {r.sections && ` · ${label(r.sections, lang)}`}
                </td>
                <td className="td">{r.academic_groups && label(r.academic_groups, lang)}</td>
                <td className="td">{r.roll_no}</td>
                <td className="td">{r.students?.guardian1_mobile}</td>
                <td className="td">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      r.students?.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {r.students?.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
