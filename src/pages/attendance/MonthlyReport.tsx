import { useState } from 'react';
import writeXlsxFile from 'write-excel-file/browser';
import { useApp } from '../../context/AuthContext';
import { useLookups } from '../../lib/useLookups';
import ClassFilter, { emptyFilter, type Filter } from '../../components/ClassFilter';
import { currentMonth, daysInMonth } from '../../lib/dates';
import { STATUS_STYLE, fetchRecords, fetchRoster, type Status, type Stu } from '../../lib/attendance';

interface Line {
  s: Stu;
  days: (Status | '')[];
  P: number;
  A: number;
  L: number;
  T: number;
  pct: number;
}

const TEXT: Record<Status, string> = {
  Present: 'text-emerald-700',
  Absent: 'font-bold text-rose-600',
  Leave: 'text-sky-700',
  Late: 'text-amber-600',
};

export default function MonthlyReport() {
  const { t, year, lang } = useApp();
  const lk = useLookups();
  const [f, setF] = useState<Filter>(emptyFilter);
  const [month, setMonth] = useState(currentMonth());
  const [lines, setLines] = useState<Line[] | null>(null);
  const [workDays, setWorkDays] = useState(0);
  const [nDays, setNDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run() {
    if (!f.classId || !month) return;
    setBusy(true);
    setError('');
    setLines(null);
    try {
      const n = daysInMonth(month);
      const roster = await fetchRoster(year, f);
      const recs = await fetchRecords(roster.map((s) => s.studentId), `${month}-01`, `${month}-${String(n).padStart(2, '0')}`);

      const byStudent = new Map<string, Map<number, Status>>();
      const dates = new Set<number>();
      recs.forEach((r) => {
        const d = Number(r.attendance_date.slice(8, 10));
        dates.add(d);
        if (!byStudent.has(r.student_id)) byStudent.set(r.student_id, new Map());
        byStudent.get(r.student_id)!.set(d, r.status);
      });
      const wd = dates.size;

      setLines(
        roster.map((s) => {
          const m = byStudent.get(s.studentId) ?? new Map<number, Status>();
          const days = Array.from({ length: n }, (_, i) => m.get(i + 1) ?? '') as (Status | '')[];
          const c = { P: 0, A: 0, L: 0, T: 0 };
          days.forEach((d) => {
            if (d === 'Present') c.P++;
            else if (d === 'Absent') c.A++;
            else if (d === 'Leave') c.L++;
            else if (d === 'Late') c.T++;
          });
          return { s, days, ...c, pct: wd ? Math.round(((c.P + c.T) / wd) * 1000) / 10 : 0 };
        }),
      );
      setNDays(n);
      setWorkDays(wd);
    } catch (e: any) {
      setError(e.message);
    }
    setBusy(false);
  }

  async function download() {
    if (!lines) return;
    const head = ['Roll', 'ID', 'Name', ...Array.from({ length: nDays }, (_, i) => String(i + 1)), 'Present', 'Absent', 'Leave', 'Late', '%'];
    const bold = head.map((h) => ({ value: h, fontWeight: 'bold' as const }));
    const body = lines.map((l) => [
      l.s.roll ?? '',
      l.s.code,
      l.s.name_en,
      ...l.days.map((d) => (d ? STATUS_STYLE[d].letter : '')),
      l.P,
      l.A,
      l.L,
      l.T,
      l.pct,
    ]);
    await writeXlsxFile([bold, ...body] as any, {
      columns: [{ width: 7 }, { width: 14 }, { width: 28 }, ...Array.from({ length: nDays }, () => ({ width: 4 })), { width: 9 }, { width: 9 }, { width: 8 }, { width: 8 }, { width: 8 }],
    } as any).toFile(`attendance-${month}.xlsx`);
  }

  return (
    <div className="space-y-4">
      <section className="card grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <label className="label">{t('month')} *</label>
          <input className="input" type="month" value={month} onChange={(e) => { setMonth(e.target.value); setLines(null); }} />
        </div>
        <ClassFilter lk={lk} value={f} onChange={(v) => { setF(v); setLines(null); }} />
        <div className="flex items-end">
          <button className="btn btn-primary w-full" disabled={!f.classId || !month || busy || !lk.ready} onClick={run}>
            {busy ? '…' : t('showReport')}
          </button>
        </div>
      </section>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {lines && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-3 text-sm">
            <span>{t('workingDays')}: <b>{workDays}</b></span>
            <span className="text-slate-400">·</span>
            <span>{t('total')}: <b>{lines.length}</b></span>
            {lines.length > 0 && (
              <button className="btn btn-ghost ml-auto !py-1.5 text-xs" onClick={download}>
                ⬇ {t('download')} (.xlsx)
              </button>
            )}
          </div>
          {lines.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t('noData')}</p>
          ) : workDays === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t('noAttendanceMonth')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="th sticky left-0 bg-slate-50">{t('roll')}</th>
                    <th className="th sticky left-12 bg-slate-50 whitespace-nowrap">{t('name')}</th>
                    {Array.from({ length: nDays }, (_, i) => (
                      <th key={i} className="px-1 py-3 text-center text-[11px] font-semibold text-slate-500">{i + 1}</th>
                    ))}
                    <th className="px-2 text-center text-xs font-semibold text-emerald-700">P</th>
                    <th className="px-2 text-center text-xs font-semibold text-rose-600">A</th>
                    <th className="px-2 text-center text-xs font-semibold text-sky-700">L</th>
                    <th className="px-2 text-center text-xs font-semibold text-amber-600">T</th>
                    <th className="px-2 text-center text-xs font-semibold text-slate-600">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.map((l) => (
                    <tr key={l.s.studentId}>
                      <td className="sticky left-0 bg-white px-4 py-2 font-medium">{l.s.roll}</td>
                      <td className="sticky left-12 whitespace-nowrap bg-white px-4 py-2">
                        {lang === 'bn' && l.s.name_bn ? l.s.name_bn : l.s.name_en}
                      </td>
                      {l.days.map((d, i) => (
                        <td key={i} className={`px-1 py-2 text-center text-xs ${d ? TEXT[d] : 'text-slate-300'}`}>
                          {d ? STATUS_STYLE[d].letter : '·'}
                        </td>
                      ))}
                      <td className="px-2 text-center font-medium">{l.P}</td>
                      <td className="px-2 text-center font-medium">{l.A}</td>
                      <td className="px-2 text-center">{l.L}</td>
                      <td className="px-2 text-center">{l.T}</td>
                      <td className="px-2 text-center font-semibold">{l.pct}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-slate-200 p-3 text-xs text-slate-500">
            P = {t('present')} · A = {t('absent')} · L = {t('leave')} · T = {t('late')} · % = (P + T) ÷ {t('workingDays')}
          </p>
        </section>
      )}
    </div>
  );
}
