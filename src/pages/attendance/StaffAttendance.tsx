import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { localToday, weekday } from '../../lib/dates';

type SStatus = 'Present' | 'Absent' | 'Leave' | 'Late' | 'Movement';
const STATUSES: SStatus[] = ['Present', 'Absent', 'Leave', 'Late', 'Movement'];
const LETTER: Record<SStatus, string> = { Present: 'P', Absent: 'A', Leave: 'L', Late: 'T', Movement: 'M' };
const ON: Record<SStatus, string> = {
  Present: 'bg-emerald-600 text-white border-emerald-600',
  Absent: 'bg-rose-600 text-white border-rose-600',
  Leave: 'bg-sky-600 text-white border-sky-600',
  Late: 'bg-amber-500 text-white border-amber-500',
  Movement: 'bg-violet-600 text-white border-violet-600',
};

interface Person {
  id: string;
  code: string;
  name_en: string;
  name_bn: string | null;
  short_name: string | null;
  category: string;
}
interface Mark {
  status: SStatus;
  in_time: string;
  out_time: string;
}

export default function StaffAttendance() {
  const { t, tenant, lang, can } = useApp();
  const canEdit = can('attendance.staff');
  const [date, setDate] = useState(localToday());
  const [people, setPeople] = useState<Person[] | null>(null);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  async function load() {
    setBusy(true);
    setError('');
    setOk('');
    const [s, r] = await Promise.all([
      supabase
        .from('staff_members')
        .select('id, teacher_code, name_en, name_bn, short_name, category')
        .eq('status', 'Active')
        .order('order_no'),
      supabase
        .from('staff_attendance_records')
        .select('staff_id, status, in_time, out_time')
        .eq('attendance_date', date),
    ]);
    if (s.error || r.error) {
      setError((s.error ?? r.error)!.message);
      setBusy(false);
      return;
    }
    const existing = new Map(((r.data as any[]) ?? []).map((x) => [x.staff_id, x]));
    const list: Person[] = ((s.data as any[]) ?? []).map((x) => ({
      id: x.id,
      code: x.teacher_code,
      name_en: x.name_en,
      name_bn: x.name_bn,
      short_name: x.short_name,
      category: x.category,
    }));
    const m: Record<string, Mark> = {};
    list.forEach((p) => {
      const e = existing.get(p.id);
      m[p.id] = {
        status: (e?.status as SStatus) ?? 'Present',
        in_time: e?.in_time ? String(e.in_time).slice(0, 5) : '',
        out_time: e?.out_time ? String(e.out_time).slice(0, 5) : '',
      };
    });
    setMarks(m);
    setPeople(list);
    setDirty(false);
    setBusy(false);
  }

  useEffect(() => {
    load();
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (id: string, v: Partial<Mark>) => {
    setMarks((p) => ({ ...p, [id]: { ...p[id], ...v } }));
    setDirty(true);
    setOk('');
  };

  async function save() {
    if (!people || !tenant) return;
    setBusy(true);
    setError('');
    const rows = people.map((p) => ({
      tenant_id: tenant.id,
      staff_id: p.id,
      attendance_date: date,
      status: marks[p.id].status,
      in_time: marks[p.id].in_time || null,
      out_time: marks[p.id].out_time || null,
    }));
    const { error } = await supabase
      .from('staff_attendance_records')
      .upsert(rows, { onConflict: 'tenant_id,staff_id,attendance_date' });
    if (error) setError(error.message);
    else {
      setDirty(false);
      setOk(`${t('saved')} (${rows.length})`);
    }
    setBusy(false);
  }

  const counts = useMemo(() => {
    const c: Record<SStatus, number> = { Present: 0, Absent: 0, Leave: 0, Late: 0, Movement: 0 };
    (people ?? []).forEach((p) => c[marks[p.id]?.status ?? 'Present']++);
    return c;
  }, [people, marks]);

  const name = (s: SStatus) =>
    ({ Present: t('present'), Absent: t('absent'), Leave: t('leave'), Late: t('late'), Movement: t('movement') })[s];

  return (
    <div className="space-y-4">
      <section className="card flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">{t('date')}</label>
          <input className="input" type="date" value={date} max={localToday()} onChange={(e) => setDate(e.target.value)} />
        </div>
        {weekday(date) === 5 && <span className="text-sm text-amber-700">⚠ {t('fridayWarn')}</span>}
      </section>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {people && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
            {STATUSES.map((s) => (
              <span key={s} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {name(s)}: <b>{counts[s]}</b>
              </span>
            ))}
            {canEdit && (
              <div className="ml-auto flex gap-2">
                <button
                  className="btn btn-ghost !px-3 !py-1.5 text-xs"
                  onClick={() => {
                    const m: Record<string, Mark> = {};
                    people.forEach((p) => (m[p.id] = { ...marks[p.id], status: 'Present' }));
                    setMarks(m);
                    setDirty(true);
                  }}
                >
                  {t('allPresent')}
                </button>
                <button className="btn btn-primary" disabled={busy || !dirty} onClick={save}>
                  {busy ? '…' : t('saveAtt')}
                </button>
              </div>
            )}
          </div>
          {ok && <div className="bg-emerald-50 px-4 py-2 text-sm text-emerald-700">✓ {ok}</div>}
          {people.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t('noData')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="th">#</th>
                    <th className="th">{t('name')}</th>
                    <th className="th">{t('category')}</th>
                    <th className="th">{t('status')}</th>
                    <th className="th">{t('inTime')}</th>
                    <th className="th">{t('outTime')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {people.map((p, i) => (
                    <tr key={p.id} className={marks[p.id].status === 'Absent' ? 'bg-rose-50/60' : ''}>
                      <td className="td text-slate-400">{i + 1}</td>
                      <td className="td">
                        <div className="font-medium">{lang === 'bn' && p.name_bn ? p.name_bn : p.name_en}</div>
                        <div className="font-mono text-xs text-slate-400">{p.code}</div>
                      </td>
                      <td className="td">{p.category}</td>
                      <td className="td">
                        <div className="flex gap-1">
                          {STATUSES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              title={name(st)}
                              disabled={!canEdit}
                              onClick={() => patch(p.id, { status: st })}
                              className={`h-8 min-w-[2.25rem] rounded-md border px-2 text-xs font-semibold transition ${
                                marks[p.id].status === st ? ON[st] : 'border-slate-300 bg-white text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              {LETTER[st]}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="td">
                        <input
                          className="input !w-28 !py-1"
                          type="time"
                          disabled={!canEdit}
                          value={marks[p.id].in_time}
                          onChange={(e) => patch(p.id, { in_time: e.target.value })}
                        />
                      </td>
                      <td className="td">
                        <input
                          className="input !w-28 !py-1"
                          type="time"
                          disabled={!canEdit}
                          value={marks[p.id].out_time}
                          onChange={(e) => patch(p.id, { out_time: e.target.value })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-slate-200 p-3 text-xs text-slate-500">
            P = {t('present')} · A = {t('absent')} · L = {t('leave')} · T = {t('late')} · M = {t('movement')}
          </p>
        </section>
      )}
    </div>
  );
}
