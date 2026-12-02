import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { translate, type Lang, type TKey } from '../lib/i18n';

export interface Tenant {
  id: string;
  code: string;
  name_en: string;
  name_bn: string | null;
  active_year: number;
  sms_balance_bdt: number;
  sms_credits: number;
  default_lang: Lang;
}

interface Role {
  name: string;
  permissions: string[];
}

interface AppState {
  session: Session | null;
  loading: boolean;
  tenant: Tenant | null;
  role: Role | null;
  year: number;
  setYear: (y: number) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey) => string;
  can: (perm: string) => boolean;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [year, setYearState] = useState<number>(new Date().getFullYear());
  const [lang, setLangState] = useState<Lang>(
    (localStorage.getItem('lang') as Lang | null) ?? 'en',
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (!s) {
        setTenant(null);
        setRole(null);
        setLoading(false);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    supabase
      .from('tenant_memberships')
      .select('tenants(*), roles(name, permissions)')
      .eq('user_id', session.user.id)
      .eq('status', 'Active')
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error(error);
        const row = data as any;
        if (row?.tenants) {
          const tn = row.tenants as Tenant;
          setTenant(tn);
          setRole((row.roles as Role) ?? null);
          const savedYear = Number(localStorage.getItem('year'));
          setYearState(savedYear || tn.active_year);
          if (!localStorage.getItem('lang')) setLangState(tn.default_lang);
        }
        setLoading(false);
      });
  }, [session]);

  const value = useMemo<AppState>(
    () => ({
      session,
      loading,
      tenant,
      role,
      year,
      setYear: (y) => {
        localStorage.setItem('year', String(y));
        setYearState(y);
      },
      lang,
      setLang: (l) => {
        localStorage.setItem('lang', l);
        setLangState(l);
      },
      t: (k) => translate(lang, k),
      can: (perm) => {
        const p = role?.permissions ?? [];
        return p.includes('*') || p.includes(perm) || p.includes(perm.split('.')[0] + '.*');
      },
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, loading, tenant, role, year, lang],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AuthProvider');
  return v;
}
