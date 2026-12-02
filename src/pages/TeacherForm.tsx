import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

interface Desig {
  id: string;
  name_en: string;
  name_bn: string | null;
}

const blank = {
  teacher_code: '',
  category: 'Teacher',
  name_en: '',
  name_bn: '',
  short_name: '',
  order_no: '1',
  gender: 'Male',
  mobile: '',
  email: '',
  designation_id: '',
  father_name_en: '',
  father_name_bn: '',
  mother_name_en: '',
  mother_name_bn: '',
  religion: 'Islam',
  dob: '',
  doj: '',
  blood_group: '',
  employment_type: 'Permanent',
  nid_no: '',
  present_address: '',
  permanent_address: '',
  per_day_salary: '0',
  status: 'Active',
};

type Form = typeof blank;

export default function TeacherForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { t, tenant, year, lang } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState<Form>(blank);
  const [desigs, setDesigs] = useState<Desig[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState('');

  const bind = (k: keyof Form) => ({
    value: f[k],
    onChange: (e: any) => setF((p) => ({ ...p, [k]: e.target.value })),
  });

  useEffect(() => {
    supabase
      .from('designations')
      .select('id, name_en, name_bn')
      .order('sorting_order')
      .then(({ data }) => setDesigs((data as any) ?? []));
  }, []);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('staff_members')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setError(error?.message ?? 'Not found');
        } else {
          const d: any = data;
          const next: any = { ...blank };
          (Object.keys(blank) as (keyof Form)[]).forEach((k) => {
            next[k] = d[k] === null || d[k] === undefined ? blank[k] : String(d[k]);
          });
          setF(next);
        }
        setLoading(false);
      });
  }, [id]);

  async function nextCode(): Promise<string> {
    const prefix = `TCH-${year}-`;
    const { data } = await supabase
      .from('staff_members')
      .select('teacher_code')
      .like('teacher_code', `${prefix}%`)
      .order('teacher_code', { ascending: false })
      .limit(1);
    const last = (data as any)?.[0]?.teacher_code as string | undefined;
    const n = last ? parseInt(last.slice(prefix.length), 10) || 0 : 0;
    return `${prefix}${String(n + 1).padStart(3, '0')}`;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!tenant) return;
    setBusy(true);
    setError('');

    const nz = (v: string) => (v.trim() === '' ? null : v.trim());
    const payload: any = {
      category: f.category,
      name_en: f.name_en.trim(),
      name_bn: nz(f.name_bn),
      short_name: nz(f.short_name),
      order_no: Number(f.order_no) || 0,
      gender: f.gender,
      mobile: nz(f.mobile),
      email: nz(f.email),
      designation_id: f.designation_id || null,
      father_name_en: nz(f.father_name_en),
      father_name_bn: nz(f.father_name_bn),
      mother_name_en: nz(f.mother_name_en),
      mother_name_bn: nz(f.mother_name_bn),
      religion: nz(f.religion),
      dob: f.dob || null,
      doj: f.doj || null,
      blood_group: nz(f.blood_group),
      employment_type: f.employment_type,
      nid_no: nz(f.nid_no),
      present_address: nz(f.present_address),
      permanent_address: nz(f.permanent_address),
      per_day_salary: Number(f.per_day_salary) || 0,
      status: f.status,
    };

    let res;
    if (editing) {
      res = await supabase.from('staff_members').update(payload).eq('id', id!);
    } else {
      payload.tenant_id = tenant.id;
      payload.teacher_code = f.teacher_code.trim() || (await nextCode());
      res = await supabase.from('staff_members').insert(payload);
    }

    if (res.error) {
      setError(
        res.error.code === '23505'
          ? 'This Teacher ID already exists. Use a different ID.'
          : res.error.message,
      );
      setBusy(false);
      return;
    }
    nav('/teachers');
  }

  if (loading) return <p className="text-slate-500">{t('loading')}</p>;

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="mr-auto text-xl font-bold text-slate-900">
          {editing ? t('edit') : t('addTeacher')}
        </h1>
        <Link to="/teachers" className="btn btn-ghost">{t('back')}</Link>
      </div>

      <section className="card grid gap-4 p-5 sm:grid-cols-3">
        <h2 className="text-sm font-semibold text-slate-700 sm:col-span-3">Job</h2>
        <div>
          <label className="label">Teacher ID {editing ? '' : '(blank = auto)'}</label>
          <input className="input" disabled={editing} {...bind('teacher_code')} placeholder={editing ? '' : 'TCH-2026-002'} />
        </div>
        <div>
          <label className="label">{t('category')} *</label>
          <select className="input" {...bind('category')}>
            <option>Teacher</option>
            <option>Staff</option>
            <option>Admin</option>
          </select>
        </div>
        <div>
          <label className="label">{t('designation')}</label>
          <select className="input" {...bind('designation_id')}>
            <option value="">—</option>
            {desigs.map((d) => (
              <option key={d.id} value={d.id}>{lang === 'bn' && d.name_bn ? d.name_bn : d.name_en}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t('employment')}</label>
          <select className="input" {...bind('employment_type')}>
            <option>Permanent</option>
            <option>Per Time</option>
            <option>NonPermanent</option>
          </select>
        </div>
        <div>
          <label className="label">Date of joining</label>
          <input className="input" type="date" {...bind('doj')} />
        </div>
        <div>
          <label className="label">{t('orderNo')}</label>
          <input className="input" type="number" min={0} {...bind('order_no')} />
        </div>
        <div>
          <label className="label">Per day salary (৳)</label>
          <input className="input" type="number" min={0} step="0.01" {...bind('per_day_salary')} />
        </div>
        <div>
          <label className="label">{t('status')}</label>
          <select className="input" {...bind('status')}>
            <option value="Active">{t('active')}</option>
            <option value="Inactive">{t('inactive')}</option>
          </select>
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
          <label className="label">{t('shortName')} *</label>
          <input className="input" required maxLength={12} {...bind('short_name')} />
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
          <label className="label">{t('mobile2')} *</label>
          <input className="input" required inputMode="tel" placeholder="+8801XXXXXXXXX" {...bind('mobile')} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" {...bind('email')} />
        </div>
        <div>
          <label className="label">Religion</label>
          <select className="input" {...bind('religion')}>
            {['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Others'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Blood group</label>
          <select className="input" {...bind('blood_group')}>
            <option value="">—</option>
            {['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-', 'AB-'].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Date of birth</label>
          <input className="input" type="date" {...bind('dob')} />
        </div>
        <div>
          <label className="label">National ID</label>
          <input className="input" {...bind('nid_no')} />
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
        <div className="sm:col-span-2">
          <label className="label">Present address</label>
          <input className="input" {...bind('present_address')} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Permanent address</label>
          <input className="input" {...bind('permanent_address')} />
        </div>
      </section>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="flex justify-end gap-3">
        <Link to="/teachers" className="btn btn-ghost">{t('cancel')}</Link>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? '…' : t('save')}
        </button>
      </div>
    </form>
  );
}
