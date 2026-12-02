import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../context/AuthContext';
import type { TKey } from '../lib/i18n';

interface NavItem {
  to: string;
  label: TKey;
  icon: string;
  ready: boolean;
}

const NAV: NavItem[] = [
  { to: '/', label: 'dashboard', icon: '▦', ready: true },
  { to: '/students', label: 'students', icon: '🎓', ready: true },
  { to: '/teachers', label: 'teachers', icon: '👩‍🏫', ready: false },
  { to: '/attendance', label: 'attendance', icon: '✓', ready: false },
  { to: '/fees', label: 'fees', icon: '৳', ready: false },
  { to: '/payroll', label: 'payroll', icon: '₿', ready: false },
  { to: '/accounts', label: 'accounts', icon: '▤', ready: false },
  { to: '/result', label: 'result', icon: '★', ready: false },
  { to: '/accessories', label: 'accessories', icon: '🖨', ready: false },
  { to: '/sms', label: 'sms', icon: '✉', ready: false },
  { to: '/routine', label: 'routine', icon: '▥', ready: false },
  { to: '/settings', label: 'settings', icon: '⚙', ready: false },
];

export default function Layout() {
  const { t, tenant, role, year, setYear, lang, setLang, signOut, session } = useApp();
  const [open, setOpen] = useState(false);
  const years = [year - 1, year, year + 1].filter((v, i, a) => a.indexOf(v) === i);
  const instName = lang === 'bn' && tenant?.name_bn ? tenant.name_bn : tenant?.name_en;

  return (
    <div className="flex h-full">
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-200 transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-b border-slate-800 px-5 py-4">
          <div className="text-lg font-bold text-white">{t('appName')}</div>
          <div className="mt-0.5 truncate text-xs text-slate-400">
            ID {tenant?.code} · {role?.name}
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.ready ? n.to : '#'}
              onClick={(e) => {
                if (!n.ready) e.preventDefault();
                setOpen(false);
              }}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  isActive && n.ready
                    ? 'bg-brand-600 text-white'
                    : n.ready
                      ? 'hover:bg-slate-800'
                      : 'cursor-not-allowed text-slate-500'
                }`
              }
            >
              <span className="w-5 text-center">{n.icon}</span>
              <span className="flex-1">{t(n.label)}</span>
              {!n.ready && <span className="text-[10px] uppercase text-slate-600">{t('soon')}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-800 p-3 text-xs text-slate-500">
          {session?.user.email}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <button className="btn btn-ghost !px-3 lg:hidden" onClick={() => setOpen(true)}>
            ☰
          </button>
          <div className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700">
            {instName}
          </div>
          <select
            className="input !w-auto"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label={t('year')}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button className="btn btn-ghost" onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}>
            {lang === 'en' ? 'বাংলা' : 'English'}
          </button>
          <button className="btn btn-ghost" onClick={signOut}>
            {t('logout')}
          </button>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
