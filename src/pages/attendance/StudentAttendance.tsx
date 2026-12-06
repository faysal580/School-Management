import { useMemo, useState } from 'react';
import { useApp } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { useLookups } from '../../lib/useLookups';
import ClassFilter, { emptyFilter, type Filter } from '../../components/ClassFilter';
import { localToday, weekday } from '../../lib/dates';
import { STATUS_STYLE, chunk, fetchRecords, fetchRoster, holidayReason, type Status, type Stu } from '../../lib/attendance';

const STATUSES: Status[] = ['Present', 'Absent', 'Leave', 'Late'];

export default function StudentAttendance() {
  const { t, tenant, year, lang, can } = useApp();
  const lk = useLookups();
  const canEdit = can('attendance.process');

  const [f, setF] = useState<Filter>(emptyFilter);
  const [date, setDate] = useState(localToday());
  const [list, setList] = useState<Stu[] | null>(null);
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [notice, setNotice] = useState('');

  const clear = () => {
    setList(null);
    setOk('');
    setError('');
    setNotice('');
  };

  async function load() {
    if (!f.classId) return;
    setBusy(true);
    clear();
    try {
      const roster = await fetchRoster(year, f);
      const recs = await fetchRecords(roster.map((s) => s.studentId), date, date);
      const existing = new Map(recs.map((r) => [r.student_id, r.status]));
      const m: Record<string, Status> = {};
      roster.forEach((s) => (m[s.studentId] = existing.get(s.studentId) ?? 'Present'));
      setMarks(m);
      setSaved(new Set(existing.keys()));
      setList(roster);
      setDirty(false);

      const holiday = await holidayReason(date, f.classId);
      if (holiday) setNotice(`${t('holiday')}: ${holiday}`);
      else if (weekday(date) === 5) setNotice(t('fridayWarn'));
    } catch (e: any) {
      setError(e.message);
    }
    setBusy(false);
  }

  function setMark(id: string, s: Status) {
    setMarks((p) => ({ ...p, [id]: s }));
    setDirty(true);
    setOk('');
  }

  function markAll(s: Status) {
    if (!list) return;
    const m: Record<string, Status> = {};
    list.forEach((x) => (m[x.studentId] = s));
    setMarks(m);
    setDirty(true);
    setOk('');
  }

  async function save() {
    if (!list || !tenant) return;
    setBusy(true);
    setError('');
    setOk('');
    const rows = list.map((s) => ({
      tenant_id: tenant.id,
      year,
      student_id: s.studentId,
      enrollment_id: s.enrollmentId,
      attendance_date: date,
      period_label: 'First',
      source: 'Manual',
      status: marks[s.studentId],
      in_time: null,
      out_time: null,
    }));
    for (const part of chunk(rows, 200)) {
      const { error } = await supabase
        .from('student_attendance_records')
        .upsert(part, { onConflict: 'tenant_id,student_id,attendance_date,period_label' });
      if (error) {
        setError(error.message);
        setBusy(false);
        return;
      }
    }
    setSaved(new Set(list.map((s) => s.studentId)));
    setDirty(false);
    setOk(`${t('saved')} (${rows.length})`);
    setBusy(false);
  }

  const counts = useMemo(() => {
    const c: Record<Status, number> = { Present: 0, Absent: 0, Leave: 0, Late: 0 };
    (list ?? []).forEach((s) => c[marks[s.studentId] ?? 'Present']++);
    return c;
  }, [list, marks]);

  const unsaved = (list ?? []).filter((s) => !saved.has(s.studentId)).length;
  const statusLabel = (s: Status) =>
    ({ Present: t('present'), Absent: t('absent'), Leave: t('leave'), Late: t('late') })[s];

  return (
    <div className="space-y-4">
      <section className="card grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <label className="label">{t('date')} *</label>
          <input
            className="input"
            type="date"
            value={date}
            max={localToday()}
            onChange={(e) => {
              setDate(e.target.value);
              clear();
            }}
          />
        </div>
        <ClassFilter
          lk={lk}
          value={f}
          onChange={(v) => {
            setF(v);
            clear();
          }}
        />
        <div className="flex items-end">
          <button className="btn btn-primary w-full" disabled={!f.classId || !date || busy || !lk.ready} onClick={load}>
            {busy && !list ? '…' : t('loadList')}
          </button>
        </div>
      </section>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">⚠ {notice}</div>}

      {list && (
        <>
          {list.length === 0 ? (
            <div className="card p-6 text-sm text-slate-500">{t('noData')}</div>
          ) : (
            <section className="card overflow-hidden">
              <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white p-3">
                {STATUSES.map((s) => (
                  <span key={s} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                    {statusLabel(s)}: <b>{counts[s]}</b>
                  </span>
                ))}
                <span className="text-xs text-slate-500">
                  {t('total')}: {list.length}
                  {unsaved > 0 && <> · {unsaved} {t('notSavedYet')}</>}
                </span>
                {canEdit && (
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <button className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => markAll('Present')}>
                      {t('allPresent')}
                    </button>
                    <button className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => markAll('Absent')}>
                      {t('allAbsent')}
                    </button>
                    <button className="btn btn-primary" disabled={busy || (!dirty && unsaved === 0)} onClick={save}>
                      {busy ? '…' : t('saveAtt')}
                    </button>
                  </div>
                )}
              </div>

              {ok && <div className="bg-emerald-50 px-4 py-2 text-sm text-emerald-700">✓ {ok}</div>}
              {dirty && <div className="bg-amber-50 px-4 py-2 text-xs text-amber-800">{t('unsavedChanges')}</div>}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th w-14">{t('roll')}</th>
                      <th className="th">{t('name')}</th>
                      <th className="th hidden sm:table-cell">ID</th>
                      <th className="th text-right">{t('status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {list.map((s) => (
                      <tr key={s.studentId} className={marks[s.studentId] === 'Absent' ? 'bg-rose-50/60' : ''}>
                        <td className="td font-medium">{s.roll}</td>
                        <td className="td">{lang === 'bn' && s.name_bn ? s.name_bn : s.name_en}</td>
                        <td className="td hidden font-mono text-xs text-slate-500 sm:table-cell">{s.code}</td>
                        <td className="td">
                          <div className="flex justify-end gap-1">
                            {STATUSES.map((st) => {
                              const on = marks[s.studentId] === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={!canEdit}
                                  title={statusLabel(st)}
                                  onClick={() => setMark(s.studentId, st)}
                                  className={`h-8 min-w-[2.25rem] rounded-md border px-2 text-xs font-semibold transition ${
                                    on ? STATUS_STYLE[st].on : 'border-slate-300 bg-white text-slate-500 hover:bg-slate-50'
                                  }`}
                                >
                                  {STATUS_STYLE[st].letter}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-slate-200 p-3 text-xs text-slate-500">
                P = {t('present')} · A = {t('absent')} · L = {t('leave')} · T = {t('late')}
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
