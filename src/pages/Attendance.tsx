import { useState } from 'react';
import { useApp } from '../context/AuthContext';
import StudentAttendance from './attendance/StudentAttendance';
import StaffAttendance from './attendance/StaffAttendance';
import MonthlyReport from './attendance/MonthlyReport';

type Tab = 'student' | 'staff' | 'report';

export default function Attendance() {
  const { t, can } = useApp();
  const [tab, setTab] = useState<Tab>('student');

  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: 'student', label: t('studentAtt'), show: true },
    { id: 'staff', label: t('staffAtt'), show: can('attendance.staff') },
    { id: 'report', label: t('monthlyReport'), show: true },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">{t('attendance')}</h1>
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs
          .filter((x) => x.show)
          .map((x) => (
            <button
              key={x.id}
              onClick={() => setTab(x.id)}
              className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition ${
                tab === x.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {x.label}
            </button>
          ))}
      </div>
      {tab === 'student' && <StudentAttendance />}
      {tab === 'staff' && <StaffAttendance />}
      {tab === 'report' && <MonthlyReport />}
    </div>
  );
}
