import { localToday } from '../lib/dates';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { label, useLookups, type Opt } from '../lib/useLookups';

function Select({
  text, value, onChange, options, lang, required = true,
}: {
  text: string; value: string; onChange: (v: string) => void; options: Opt[]; lang: 'en' | 'bn'; required?: boolean;
}) {
  return (
    <div>
      <label className="label">{text}{required && ' *'}</label>
      <select className="input" required={required} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{label(o, lang)}</option>
        ))}
      </select>
    </div>
  );
}

export default function StudentAdd() {
  const { t, tenant, year, lang } = useApp();
  const lk = useLookups();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [f, setF] = useState({
    class_id: '', shift_id: '', section_id: '', group_id: '', category_id: '',
    semester_id: '', term_id: '', roll_no: '',
    name_en: '', name_bn: '', gender: 'Male', religion: 'Islam', dob: '',
    father_name_en: '', father_name_bn: '', mother_name_en: '', mother_name_bn: '',
    guardian1_mobile: '', student_code: '',
  });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: any) => set(k)(e.target.value) });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!tenant) return;
    setBusy(true);
    setError('');

    const cls = lk.classes.find((c) => c.id === f.class_id);
    let code = f.student_code.trim();
    if (!code) {
      const { count } = await supabase
        .from('student_enrollments')
        .select('id', { count: 'exact', head: true })
        .eq('year', year)
        .eq('class_id', f.class_id);
      code = `${year}${cls?.short_form ?? '00'}${String((count ?? 0) + 1).padStart(3, '0')}`;
    }

    const { data: stu, error: e1 } = await supabase
      .from('students')
      .insert({
        tenant_id: tenant.id,
        student_code: code,
        name_en: f.name_en,
        name_bn: f.name_bn || null,
        gender: f.gender,
        religion: f.religion,
        dob: f.dob || null,
        father_name_en: f.father_name_en || null,
        father_name_bn: f.father_name_bn || null,
        mother_name_en: f.mother_name_en || null,
        mother_name_bn: f.mother_name_bn || null,
        guardian1_mobile: f.guardian1_mobile || null,
        guardian1_name: f.father_name_en || null,
        guardian1_relation: 'Father',
        admitted_class_id: f.class_id,
        admission_date: localToday(),
      })
      .select('id')
      .single();

    if (e1 || !stu) {
      setError(e1?.message ?? 'Failed');
      setBusy(false);
      return;
    }

    const { error: e2 } = await supabase.from('student_enrollments').insert({
      tenant_id: tenant.id,
      student_id: stu.id,
      year,
      id_segment_year: year,
      class_id: f.class_id,
      shift_id: f.shift_id || null,
      section_id: f.section_id || null,
      group_id: f.group_id || null,
      category_id: f.category_id || null,
      semester_id: f.semester_id || null,
      term_id: f.term_id || null,
      roll_no: f.roll_no,
      is_current: true,
    });

    if (e2) {
      await supabase.from('students').delete().eq('id', stu.id); // roll back
      setError(e2.message);
      setBusy(false);
      return;
    }
    nav('/students');
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="mr-auto text-xl font-bold text-slate-900">{t('addStudent')}</h1>
        <Link to="/students" className="btn btn-ghost">{t('back')}</Link>
      </div>

      <section className="card grid gap-4 p-5 sm:grid-cols-3">
        <h2 className="text-sm font-semibold text-slate-700 sm:col-span-3">Academic · {year}</h2>
        <Select lang={lang} text={t('class')} value={f.class_id} onChange={set('class_id')} options={lk.classes} />
        <Select lang={lang} text={t('shift')} value={f.shift_id} onChange={set('shift_id')} options={lk.shifts} />
        <Select lang={lang} text={t('section')} value={f.section_id} onChange={set('section_id')} options={lk.sections} />
        <Select lang={lang} text={t('group')} value={f.group_id} onChange={set('group_id')} options={lk.groups} />
        <Select lang={lang} text="Category" value={f.category_id} onChange={set('category_id')} options={lk.categories} />
        <Select lang={lang} text="Semester" value={f.semester_id} onChange={set('semester_id')} options={lk.semesters} />
        <Select lang={lang} text="Term" value={f.term_id} onChange={set('term_id')} options={lk.terms} />
        <div>
          <label className="label">{t('roll')} *</label>
          <input className="input" required {...bind('roll_no')} />
        </div>
        <div>
          <label className="label">Student ID (blank = auto)</label>
          <input className="input" {...bind('student_code')} />
        </div>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="text-sm font-semibold text-slate-700 sm:col-span-2">Personal</h2>
        <div>
          <label className="label">English Name *</label>
          <input className="input" required {...bind('name_en')} />
        </div>
        <div>
          <label className="label">বাংলা নাম</label>
          <input className="input" {...bind('name_bn')} />
        </div>
        <div>
          <label className="label">Gender *</label>
          <select className="input" {...bind('gender')}>
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>
        <div>
          <label className="label">Religion *</label>
          <select className="input" {...bind('religion')}>
            {['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Others'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Date of birth</label>
          <input className="input" type="date" {...bind('dob')} />
        </div>
        <div>
          <label className="label">{t('mobile')} *</label>
          <input className="input" required inputMode="tel" placeholder="+8801XXXXXXXXX" {...bind('guardian1_mobile')} />
        </div>
        <div>
          <label className="label">Father's Name</label>
          <input className="input" {...bind('father_name_en')} />
        </div>
        <div>
          <label className="label">পিতার নাম</label>
          <input className="input" {...bind('father_name_bn')} />
        </div>
        <div>
          <label className="label">Mother's Name</label>
          <input className="input" {...bind('mother_name_en')} />
        </div>
        <div>
          <label className="label">মাতার নাম</label>
          <input className="input" {...bind('mother_name_bn')} />
        </div>
      </section>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="flex justify-end gap-3">
        <Link to="/students" className="btn btn-ghost">{t('cancel')}</Link>
        <button className="btn btn-primary" disabled={busy || !lk.ready}>
          {busy ? '…' : t('save')}
        </button>
      </div>
    </form>
  );
}
