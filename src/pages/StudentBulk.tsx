import { localToday } from '../lib/dates';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { label, useLookups, type Opt } from '../lib/useLookups';
import {
  downloadTemplate,
  downloadXlsx,
  fetchExportRows,
  norm,
  parseStudentFile,
  type Header,
  type Rec,
} from '../lib/studentExcel';

type Mode = 'add' | 'update';

interface Prepared {
  line: number; // Excel row number
  rec: Rec;
  errors: string[];
  code?: string;
  studentId?: string; // update mode
  student: Record<string, any>;
  enroll: Record<string, any>;
  changes: string[]; // update mode: which columns will change
}

const RELIGIONS = ['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Others'];
const BLOODS = ['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-', 'AB-'];

const find = (list: Opt[], v: string) => {
  const s = norm(v);
  return list.find(
    (o) =>
      o.id === v ||
      norm(o.name_en) === s ||
      (o.name_bn ? norm(o.name_bn) === s : false) ||
      (o.short_form ? norm(o.short_form) === s : false),
  );
};

function parseGender(v: string): string | null {
  const s = v.toLowerCase();
  if (['male', 'm', 'boy', 'ছেলে', 'পুরুষ'].includes(s)) return 'Male';
  if (['female', 'f', 'girl', 'মেয়ে', 'নারী'].includes(s)) return 'Female';
  if (['other', 'others'].includes(s)) return 'Other';
  return null;
}

function parseDate(v: string): string | null {
  let s: string | null = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) s = v;
  else {
    const m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (m) s = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return s && !Number.isNaN(Date.parse(s)) ? s : null;
}

function parseMobile(v: string): string | null {
  let d = v.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d; // Excel dropped the leading 0
  if (d.startsWith('880')) d = d.slice(2);
  if (/^01\d{9}$/.test(d)) return '+88' + d;
  return null;
}

const TEXT_FIELDS: [Header, string][] = [
  ['Name (English)', 'name_en'],
  ['Name (Bangla)', 'name_bn'],
  ['Father Name', 'father_name_en'],
  ['Father Name (Bangla)', 'father_name_bn'],
  ['Mother Name', 'mother_name_en'],
  ['Mother Name (Bangla)', 'mother_name_bn'],
  ['Present Address', 'present_address'],
];

async function runPool<T>(items: T[], size: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) {
        const x = items[i++];
        await fn(x);
      }
    }),
  );
}

export default function StudentBulk() {
  const { t, tenant, year, lang } = useApp();
  const lk = useLookups();
  const [mode, setMode] = useState<Mode>('add');
  const [exportClass, setExportClass] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [termId, setTermId] = useState('');
  const [fileName, setFileName] = useState('');
  const [prepared, setPrepared] = useState<Prepared[] | null>(null);
  const [fatal, setFatal] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState<{ ok: number; fails: { line: number; msg: string }[] } | null>(null);

  // default semester / current term
  useEffect(() => {
    if (!lk.ready) return;
    if (!semesterId && lk.semesters[0]) setSemesterId(lk.semesters[0].id);
    supabase
      .from('terms')
      .select('id')
      .eq('is_current', true)
      .limit(1)
      .then(({ data }) => {
        const cur = (data as any)?.[0]?.id as string | undefined;
        setTermId((p) => p || cur || lk.terms[0]?.id || '');
      });
  }, [lk.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  function reset() {
    setPrepared(null);
    setFatal('');
    setResult(null);
    setFileName('');
  }

  // --- field validation shared by add & update --------------------------------
  function readFields(rec: Rec, errors: string[], allowStatus: boolean) {
    const get = (h: Header) => (rec[h] ?? '').trim();
    const student: Record<string, any> = {};
    const enroll: Record<string, any> = {};
    const changes: string[] = [];
    let cls: Opt | undefined;

    for (const [h, col] of TEXT_FIELDS) {
      if (get(h)) {
        student[col] = get(h);
        changes.push(h);
      }
    }
    if (get('Gender')) {
      const g = parseGender(get('Gender'));
      if (!g) errors.push(`Gender "${get('Gender')}" is not valid`);
      else {
        student.gender = g;
        changes.push('Gender');
      }
    }
    if (get('Religion')) {
      const r = RELIGIONS.find((x) => norm(x) === norm(get('Religion')));
      if (!r) errors.push(`Religion "${get('Religion')}" is not valid`);
      else {
        student.religion = r;
        changes.push('Religion');
      }
    }
    if (get('Date of Birth')) {
      const d = parseDate(get('Date of Birth'));
      if (!d) errors.push(`Date of Birth "${get('Date of Birth')}" is not valid (use YYYY-MM-DD)`);
      else {
        student.dob = d;
        changes.push('Date of Birth');
      }
    }
    if (get('Blood Group')) {
      const b = BLOODS.find((x) => x === get('Blood Group').toUpperCase());
      if (!b) errors.push(`Blood Group "${get('Blood Group')}" is not valid`);
      else {
        student.blood_group = b;
        changes.push('Blood Group');
      }
    }
    if (get('Guardian Mobile')) {
      const m = parseMobile(get('Guardian Mobile'));
      if (!m) errors.push(`Guardian Mobile "${get('Guardian Mobile')}" is not valid`);
      else {
        student.guardian1_mobile = m;
        changes.push('Guardian Mobile');
      }
    }
    if (allowStatus && get('Status')) {
      const s = ['Active', 'Inactive'].find((x) => norm(x) === norm(get('Status')));
      if (!s) errors.push(`Status "${get('Status')}" must be Active or Inactive`);
      else {
        student.status = s;
        changes.push('Status');
      }
    }

    if (get('Roll')) {
      enroll.roll_no = get('Roll');
      changes.push('Roll');
    }
    const look = (h: Header, list: Opt[], col: string) => {
      if (!get(h)) return undefined;
      const o = find(list, get(h));
      if (!o) errors.push(`${h} "${get(h)}" not found`);
      else {
        enroll[col] = o.id;
        changes.push(h);
      }
      return o;
    };
    cls = look('Class', lk.classes, 'class_id');
    look('Shift', lk.shifts, 'shift_id');
    look('Section', lk.sections, 'section_id');
    look('Group', lk.groups, 'group_id');
    look('Category', lk.categories, 'category_id');

    return { student, enroll, changes, cls };
  }

  // --- ADD: validate rows, check duplicates, generate IDs ----------------------
  async function prepareAdd(recs: Rec[]): Promise<Prepared[]> {
    const out: Prepared[] = [];
    const seenCodes = new Set<string>();
    const seenRolls = new Set<string>();
    const classOf = new Map<Prepared, Opt>();

    recs.forEach((rec, i) => {
      const errors: string[] = [];
      const f = readFields(rec, errors, false);
      const p: Prepared = { line: i + 2, rec, errors, student: f.student, enroll: f.enroll, changes: f.changes };

      if (!f.student.name_en) errors.push('Name (English) is required');
      if (!f.student.gender && !(rec.Gender ?? '').trim()) errors.push('Gender is required');
      if (!f.enroll.class_id && !(rec.Class ?? '').trim()) errors.push('Class is required');
      if (!f.enroll.roll_no) errors.push('Roll is required');
      if (f.cls) classOf.set(p, f.cls);

      const code = (rec['Student ID'] ?? '').trim();
      if (code) {
        if (seenCodes.has(code)) errors.push(`Student ID ${code} is repeated in the file`);
        seenCodes.add(code);
        p.code = code;
      }
      const rollKey = [f.enroll.class_id, f.enroll.shift_id, f.enroll.section_id, f.enroll.group_id, f.enroll.roll_no].join('|');
      if (f.enroll.class_id && f.enroll.roll_no) {
        if (seenRolls.has(rollKey)) errors.push(`Roll ${f.enroll.roll_no} is repeated in the same class/section`);
        seenRolls.add(rollKey);
      }

      // defaults
      if (!f.enroll.group_id) {
        const na = lk.groups.find((g) => norm(g.name_en) === 'n/a');
        if (na) p.enroll.group_id = na.id;
      }
      if (!f.enroll.category_id && lk.categories[0]) p.enroll.category_id = lk.categories[0].id;
      p.enroll.semester_id = semesterId || null;
      p.enroll.term_id = termId || null;

      out.push(p);
    });

    // existing Student IDs
    const given = [...seenCodes];
    for (let i = 0; i < given.length; i += 100) {
      const chunk = given.slice(i, i + 100);
      const { data } = await supabase.from('students').select('student_code').in('student_code', chunk);
      const exist = new Set(((data as any[]) ?? []).map((r) => r.student_code as string));
      out.forEach((p) => {
        if (p.code && exist.has(p.code)) p.errors.push(`Student ID ${p.code} already exists`);
      });
    }

    // auto-generate IDs: <year><class short form><nnn>
    const needs = out.filter((p) => !p.code && p.errors.length === 0 && classOf.has(p));
    const prefixes = new Set(needs.map((p) => `${year}${classOf.get(p)!.short_form ?? '00'}`));
    const maxSeq = new Map<string, number>();
    for (const prefix of prefixes) {
      const { data } = await supabase
        .from('students')
        .select('student_code')
        .like('student_code', `${prefix}%`)
        .limit(5000);
      let max = 0;
      [...((data as any[]) ?? []).map((r) => r.student_code as string), ...seenCodes].forEach((c) => {
        if (c.startsWith(prefix) && /^\d+$/.test(c.slice(prefix.length))) max = Math.max(max, parseInt(c.slice(prefix.length), 10));
      });
      maxSeq.set(prefix, max);
    }
    for (const p of needs) {
      const prefix = `${year}${classOf.get(p)!.short_form ?? '00'}`;
      const n = (maxSeq.get(prefix) ?? 0) + 1;
      maxSeq.set(prefix, n);
      p.code = `${prefix}${String(n).padStart(3, '0')}`;
    }

    // final payloads
    const today = localToday();
    out.forEach((p) => {
      if (p.errors.length) return;
      p.student = {
        ...p.student,
        tenant_id: tenant!.id,
        student_code: p.code,
        guardian1_name: p.student.father_name_en ?? null,
        guardian1_relation: p.student.father_name_en ? 'Father' : null,
        admitted_class_id: p.enroll.class_id,
        admission_date: today,
      };
      p.enroll = { ...p.enroll, tenant_id: tenant!.id, year, id_segment_year: year, is_current: true };
    });
    return out;
  }

  // --- UPDATE: match by Student ID -------------------------------------------
  async function prepareUpdate(recs: Rec[]): Promise<Prepared[]> {
    const codes = [...new Set(recs.map((r) => (r['Student ID'] ?? '').trim()).filter(Boolean))];
    const idByCode = new Map<string, string>();
    for (let i = 0; i < codes.length; i += 100) {
      const { data } = await supabase.from('students').select('id, student_code').in('student_code', codes.slice(i, i + 100));
      ((data as any[]) ?? []).forEach((r) => idByCode.set(r.student_code, r.id));
    }
    const seen = new Set<string>();
    return recs.map((rec, i) => {
      const errors: string[] = [];
      const f = readFields(rec, errors, true);
      const code = (rec['Student ID'] ?? '').trim();
      const p: Prepared = { line: i + 2, rec, errors, code, student: f.student, enroll: f.enroll, changes: f.changes };
      if (!code) errors.push('Student ID is required');
      else if (!idByCode.has(code)) errors.push(`Student ID ${code} not found`);
      else if (seen.has(code)) errors.push(`Student ID ${code} is repeated in the file`);
      else p.studentId = idByCode.get(code);
      seen.add(code);
      if (f.changes.length === 0) errors.push('Nothing to update (all cells empty)');
      return p;
    });
  }

  async function onFile(file: File) {
    reset();
    setFileName(file.name);
    setBusy(true);
    try {
      const required: Header[] = mode === 'add' ? ['Name (English)', 'Class', 'Roll', 'Gender'] : ['Student ID'];
      const parsed = await parseStudentFile(file, required);
      if (parsed.missing.length) {
        setFatal(`Missing column(s): ${parsed.missing.join(', ')}. Use the template / exported file.`);
        return;
      }
      if (parsed.rows.length === 0) {
        setFatal('The file has no data rows.');
        return;
      }
      if (parsed.rows.length > 3000) {
        setFatal('Please upload at most 3000 rows at a time.');
        return;
      }
      setPrepared(mode === 'add' ? await prepareAdd(parsed.rows) : await prepareUpdate(parsed.rows));
    } catch (e: any) {
      setFatal(e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  const valid = useMemo(() => (prepared ?? []).filter((p) => p.errors.length === 0), [prepared]);
  const invalid = (prepared?.length ?? 0) - valid.length;

  // --- run -------------------------------------------------------------------
  async function runAdd() {
    const fails: { line: number; msg: string }[] = [];
    let ok = 0;

    async function insertRows(rows: Prepared[]): Promise<void> {
      const { data: ins, error } = await supabase
        .from('students')
        .insert(rows.map((r) => r.student))
        .select('id, student_code');
      if (error) {
        if (rows.length > 1) {
          for (const r of rows) await insertRows([r]); // isolate the bad row
        } else fails.push({ line: rows[0].line, msg: error.message });
        return;
      }
      const idByCode = new Map((ins as any[]).map((s) => [s.student_code as string, s.id as string]));
      const { error: e2 } = await supabase
        .from('student_enrollments')
        .insert(rows.map((r) => ({ ...r.enroll, student_id: idByCode.get(r.code!) })));
      if (e2) {
        await supabase.from('students').delete().in('id', [...idByCode.values()]); // roll back
        if (rows.length > 1) {
          for (const r of rows) await insertRows([r]);
        } else fails.push({ line: rows[0].line, msg: e2.message });
        return;
      }
      ok += rows.length;
    }

    for (let i = 0; i < valid.length; i += 100) {
      await insertRows(valid.slice(i, i + 100));
      setProgress({ done: Math.min(i + 100, valid.length), total: valid.length });
    }
    setResult({ ok, fails });
  }

  async function runUpdate() {
    const fails: { line: number; msg: string }[] = [];
    let ok = 0;
    let done = 0;
    await runPool(valid, 8, async (p) => {
      try {
        if (Object.keys(p.student).length) {
          const { error } = await supabase.from('students').update(p.student).eq('id', p.studentId!);
          if (error) throw new Error(error.message);
        }
        if (Object.keys(p.enroll).length) {
          const { data, error } = await supabase
            .from('student_enrollments')
            .update(p.enroll)
            .eq('student_id', p.studentId!)
            .eq('year', year)
            .eq('is_current', true)
            .select('id');
          if (error) throw new Error(error.message);
          if (!data || data.length === 0) throw new Error(`No ${year} enrollment found for this student`);
        }
        ok++;
      } catch (e: any) {
        fails.push({ line: p.line, msg: e.message });
      }
      done++;
      if (done % 5 === 0 || done === valid.length) setProgress({ done, total: valid.length });
    });
    setResult({ ok, fails: fails.sort((a, b) => a.line - b.line) });
  }

  async function start() {
    if (valid.length === 0) return;
    setBusy(true);
    setProgress({ done: 0, total: valid.length });
    try {
      if (mode === 'add') await runAdd();
      else await runUpdate();
    } catch (e: any) {
      setFatal(e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  async function exportCurrent() {
    setBusy(true);
    try {
      const rows = await fetchExportRows(year, exportClass || undefined);
      if (rows.length === 0) setFatal('No students found for this selection.');
      else await downloadXlsx(rows, `students-${year}${exportClass ? '-class' : ''}.xlsx`);
    } catch (e: any) {
      setFatal(e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  const shown = (prepared ?? []).slice(0, 300);
  const nameOf = (p: Prepared) => p.rec['Name (English)'] || p.rec['Name (Bangla)'] || '';

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center gap-3">
        <h1 className="mr-auto text-xl font-bold text-slate-900">{t('bulkImport')}</h1>
        <Link to="/students" className="btn btn-ghost">{t('back')}</Link>
      </div>

      {/* mode */}
      <div className="card flex flex-wrap gap-2 p-2">
        {(
          [
            ['add', 'Import new students', 'নতুন শিক্ষার্থী ইম্পোর্ট'],
            ['update', 'Update existing students', 'বিদ্যমান শিক্ষার্থী আপডেট'],
          ] as const
        ).map(([m, en, bn]) => (
          <button
            key={m}
            disabled={busy}
            onClick={() => {
              setMode(m);
              reset();
            }}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition ${
              mode === m ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {lang === 'bn' ? bn : en}
          </button>
        ))}
      </div>

      {/* step 1 */}
      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-semibold text-slate-700">1. {mode === 'add' ? 'Get the template' : 'Download current data'}</h2>
        {mode === 'add' ? (
          <>
            <p className="text-sm text-slate-500">
              Fill the Excel file (one student per row). Student ID can be left blank, it is generated automatically.
            </p>
            <button className="btn btn-ghost" disabled={busy} onClick={() => downloadTemplate()}>
              ⬇ Download template (.xlsx)
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-slate-500">
              Download the current list, edit the cells you want to change, keep <b>Student ID</b>, and upload it back.
              Empty cells are left unchanged.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <select className="input !w-48" value={exportClass} onChange={(e) => setExportClass(e.target.value)}>
                <option value="">{t('class')}: All</option>
                {lk.classes.map((c) => (
                  <option key={c.id} value={c.id}>{label(c, lang)}</option>
                ))}
              </select>
              <button className="btn btn-ghost" disabled={busy} onClick={exportCurrent}>
                ⬇ Download students {year} (.xlsx)
              </button>
            </div>
          </>
        )}
      </section>

      {/* step 2 */}
      <section className="card space-y-3 p-5">
        <h2 className="text-sm font-semibold text-slate-700">2. Upload the file ({year})</h2>
        {mode === 'add' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Semester (for all rows)</label>
              <select className="input" value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
                {lk.semesters.map((o) => (
                  <option key={o.id} value={o.id}>{label(o, lang)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Term (for all rows)</label>
              <select className="input" value={termId} onChange={(e) => setTermId(e.target.value)}>
                {lk.terms.map((o) => (
                  <option key={o.id} value={o.id}>{label(o, lang)}</option>
                ))}
              </select>
            </div>
          </div>
        )}
        <input
          type="file"
          accept=".xlsx"
          disabled={busy || !lk.ready}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = '';
          }}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
        />
        <p className="text-xs text-slate-400">Only .xlsx files. If you have a CSV, open it in Excel and “Save as” .xlsx.</p>
        {fatal && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{fatal}</div>}
        {busy && !prepared && !result && <p className="text-sm text-slate-500">{t('loading')}</p>}
      </section>

      {/* step 3 preview */}
      {prepared && !result && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 p-5">
            <h2 className="mr-auto text-sm font-semibold text-slate-700">3. Check &amp; confirm — {fileName}</h2>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">{valid.length} ready</span>
            {invalid > 0 && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">{invalid} with errors (will be skipped)</span>
            )}
            <button className="btn btn-primary" disabled={busy || valid.length === 0} onClick={start}>
              {busy
                ? `${progress.done} / ${progress.total}…`
                : mode === 'add'
                  ? `Import ${valid.length} student(s)`
                  : `Update ${valid.length} student(s)`}
            </button>
          </div>
          <div className="max-h-[420px] overflow-auto border-t border-slate-200">
            <table className="w-full min-w-[640px]">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <th className="th">Row</th>
                  <th className="th">Student ID</th>
                  <th className="th">{t('name')}</th>
                  <th className="th">{t('class')}</th>
                  <th className="th">{t('roll')}</th>
                  <th className="th">{mode === 'add' ? 'Result' : 'Will change'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((p) => (
                  <tr key={p.line} className={p.errors.length ? 'bg-red-50/60' : ''}>
                    <td className="td text-slate-400">{p.line}</td>
                    <td className="td font-mono text-xs">{p.code || '—'}</td>
                    <td className="td">{nameOf(p)}</td>
                    <td className="td">{p.rec.Class}</td>
                    <td className="td">{p.rec.Roll}</td>
                    <td className="td text-xs">
                      {p.errors.length ? (
                        <span className="text-red-700">{p.errors.join('; ')}</span>
                      ) : mode === 'add' ? (
                        <span className="text-emerald-700">OK</span>
                      ) : (
                        <span className="text-slate-600">{p.changes.join(', ')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {prepared.length > shown.length && (
            <p className="border-t border-slate-200 p-3 text-xs text-slate-500">
              Showing first {shown.length} of {prepared.length} rows (all valid rows will be processed).
            </p>
          )}
        </section>
      )}

      {/* result */}
      {result && (
        <section className="card space-y-3 p-5">
          <h2 className="text-sm font-semibold text-slate-700">Done</h2>
          <p className="text-sm">
            <span className="font-semibold text-emerald-700">{result.ok}</span> student(s) {mode === 'add' ? 'imported' : 'updated'}
            {result.fails.length > 0 && (
              <>
                , <span className="font-semibold text-red-700">{result.fails.length}</span> failed
              </>
            )}
            {invalid > 0 && <>, {invalid} skipped (validation errors)</>}.
          </p>
          {result.fails.length > 0 && (
            <ul className="max-h-48 list-disc space-y-1 overflow-auto pl-5 text-xs text-red-700">
              {result.fails.map((f) => (
                <li key={f.line}>Row {f.line}: {f.msg}</li>
              ))}
            </ul>
          )}
          <div className="flex gap-3">
            <Link to="/students" className="btn btn-primary">{t('students')}</Link>
            <button className="btn btn-ghost" onClick={reset}>Upload another file</button>
          </div>
        </section>
      )}
    </div>
  );
}
