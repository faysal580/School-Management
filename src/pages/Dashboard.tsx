import { localToday } from '../lib/dates';
import { useEffect, useState } from 'react';
import { useApp } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

interface Stats {
  students: number;
  staff: number;
  present: number;
  absent: number;
  byClass: { name: string; count: number }[];
  receipts: { id: string; receipt_no: string; collection_date: string; paid_amount: number; students: any }[];
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <div className="card p-5">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-2 text-3xl font-bold ${tone}`}>{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const { t, tenant, year, lang } = useApp();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    if (!tenant) return;
    const today = localToday();
    (async () => {
      const [stu, staff, pres, abs, enr, rec] = await Promise.all([
        supabase.from('students').select('id', { count: 'exact', head: true }).eq('status', 'Active'),
        supabase.from('staff_members').select('id', { count: 'exact', head: true }).eq('status', 'Active'),
        supabase.from('student_attendance_records').select('id', { count: 'exact', head: true }).eq('attendance_date', today).in('status', ['Present', 'Late']),
        supabase.from('student_attendance_records').select('id', { count: 'exact', head: true }).eq('attendance_date', today).eq('status', 'Absent'),
        supabase.from('student_enrollments').select('classes(name_en, name_bn, order_no)').eq('year', year).eq('is_current', true),
        supabase.from('fee_collections').select('id, receipt_no, collection_date, paid_amount, students(name_en, name_bn)').order('created_at', { ascending: false }).limit(10),
      ]);

      const map = new Map<string, { name: string; order: number; count: number }>();
      ((enr.data as any[]) ?? []).forEach((r) => {
        const c = r.classes;
        if (!c) return;
        const name = lang === 'bn' && c.name_bn ? c.name_bn : c.name_en;
        const cur = map.get(c.name_en) ?? { name, order: c.order_no, count: 0 };
        cur.count++;
        map.set(c.name_en, cur);
      });

      setStats({
        students: stu.count ?? 0,
        staff: staff.count ?? 0,
        present: pres.count ?? 0,
        absent: abs.count ?? 0,
        byClass: [...map.values()].sort((a, b) => a.order - b.order),
        receipts: (rec.data as any[]) ?? [],
      });
    })();
  }, [tenant, year, lang]);

  if (!stats) return <p className="text-slate-500">{t('loading')}</p>;
  const max = Math.max(1, ...stats.byClass.map((c) => c.count));

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">{t('dashboard')}</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label={t('totalStudents')} value={stats.students} tone="text-brand-600" />
        <Stat label={t('totalStaff')} value={stats.staff} tone="text-violet-600" />
        <Stat label={t('todayPresent')} value={stats.present} tone="text-emerald-600" />
        <Stat label={t('todayAbsent')} value={stats.absent} tone="text-rose-600" />
        <Stat
          label={t('smsBalance')}
          value={`৳${Number(tenant?.sms_balance_bdt ?? 0).toLocaleString()}`}
          tone="text-amber-600"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">{t('classWise')}</h2>
          {stats.byClass.length === 0 ? (
            <p className="text-sm text-slate-500">{t('noData')}</p>
          ) : (
            <ul className="space-y-2">
              {stats.byClass.map((c) => (
                <li key={c.name} className="flex items-center gap-3 text-sm">
                  <span className="w-24 shrink-0 truncate">{c.name}</span>
                  <div className="h-2.5 flex-1 rounded-full bg-slate-100">
                    <div
                      className="h-2.5 rounded-full bg-brand-500"
                      style={{ width: `${(c.count / max) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-medium">{c.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <h2 className="p-5 pb-3 text-sm font-semibold text-slate-700">{t('recentReceipts')}</h2>
          {stats.receipts.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-slate-500">{t('noData')}</p>
          ) : (
            <table className="w-full">
              <tbody className="divide-y divide-slate-100">
                {stats.receipts.map((r) => (
                  <tr key={r.id}>
                    <td className="td font-medium">{r.receipt_no}</td>
                    <td className="td">{lang === 'bn' && r.students?.name_bn ? r.students.name_bn : r.students?.name_en}</td>
                    <td className="td text-slate-500">{r.collection_date}</td>
                    <td className="td text-right font-semibold">৳{Number(r.paid_amount).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
