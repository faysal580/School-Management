import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

interface Row {
  id: string;
  teacher_code: string;
  category: string;
  name_en: string;
  name_bn: string | null;
  short_name: string | null;
  mobile: string | null;
  order_no: number;
  status: 'Active' | 'Inactive';
  designations: { name_en: string; name_bn: string | null } | null;
}

export default function Teachers() {
  const { t, lang, can } = useApp();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('Active');
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('staff_members')
      .select('id, teacher_code, category, name_en, name_bn, short_name, mobile, order_no, status, designations(name_en, name_bn)')
      .order('order_no', { ascending: true })
      .limit(1000);
    if (error) setError(error.message);
    setRows((data as any) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const s = text.trim().toLowerCase();
    return rows.filter((r) => {
      if (category && r.category !== category) return false;
      if (status && r.status !== status) return false;
      if (!s) return true;
      return (
        r.name_en.toLowerCase().includes(s) ||
        (r.name_bn ?? '').includes(s) ||
        r.teacher_code.toLowerCase().includes(s) ||
        (r.mobile ?? '').includes(s)
      );
    });
  }, [rows, text, category, status]);

  async function toggle(r: Row) {
    const next = r.status === 'Active' ? 'Inactive' : 'Active';
    const { error } = await supabase.from('staff_members').update({ status: next }).eq('id', r.id);
    if (error) setError(error.message);
    else setRows((p) => p.map((x) => (x.id === r.id ? { ...x, status: next } : x)));
  }

  const canEdit = can('teachers.*');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-bold text-slate-900">
          {t('teachers')} <span className="text-sm font-normal text-slate-500">({filtered.length})</span>
        </h1>
        <input className="input !w-56" placeholder={t('search')} value={text} onChange={(e) => setText(e.target.value)} />
        <select className="input !w-36" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t('category')}: All</option>
          <option>Teacher</option>
          <option>Staff</option>
          <option>Admin</option>
        </select>
        <select className="input !w-32" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t('status')}: All</option>
          <option value="Active">{t('active')}</option>
          <option value="Inactive">{t('inactive')}</option>
        </select>
        {canEdit && (
          <Link to="/teachers/new" className="btn btn-primary">+ {t('addTeacher')}</Link>
        )}
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th">#</th>
              <th className="th">ID</th>
              <th className="th">{t('name')}</th>
              <th className="th">{t('shortName')}</th>
              <th className="th">{t('designation')}</th>
              <th className="th">{t('category')}</th>
              <th className="th">{t('mobile2')}</th>
              <th className="th">{t('status')}</th>
              {canEdit && <th className="th text-right">{t('actions')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr><td className="td text-slate-500" colSpan={9}>{t('loading')}</td></tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr><td className="td text-slate-500" colSpan={9}>{t('noData')}</td></tr>
            )}
            {filtered.map((r, i) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="td text-slate-400">{i + 1}</td>
                <td className="td font-mono text-xs">{r.teacher_code}</td>
                <td className="td font-medium">{lang === 'bn' && r.name_bn ? r.name_bn : r.name_en}</td>
                <td className="td">{r.short_name}</td>
                <td className="td">
                  {r.designations && (lang === 'bn' && r.designations.name_bn ? r.designations.name_bn : r.designations.name_en)}
                </td>
                <td className="td">{r.category}</td>
                <td className="td">{r.mobile}</td>
                <td className="td">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      r.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {r.status === 'Active' ? t('active') : t('inactive')}
                  </span>
                </td>
                {canEdit && (
                  <td className="td whitespace-nowrap text-right">
                    <Link to={`/teachers/${r.id}/edit`} className="mr-3 text-sm font-medium text-brand-600 hover:underline">
                      {t('edit')}
                    </Link>
                    <button className="text-sm text-slate-500 hover:text-slate-900 hover:underline" onClick={() => toggle(r)}>
                      {r.status === 'Active' ? t('deactivate') : t('activate')}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
