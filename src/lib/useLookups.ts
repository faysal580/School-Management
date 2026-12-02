import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export interface Opt {
  id: string;
  name_en: string;
  name_bn: string | null;
  short_form?: string | null;
}

export interface Lookups {
  classes: Opt[];
  shifts: Opt[];
  sections: Opt[];
  groups: Opt[];
  categories: Opt[];
  semesters: Opt[];
  terms: Opt[];
}

const empty: Lookups = {
  classes: [], shifts: [], sections: [], groups: [], categories: [], semesters: [], terms: [],
};

export function useLookups() {
  const [data, setData] = useState<Lookups>(empty);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const q = (table: string, cols = 'id, name_en, name_bn') =>
        supabase.from(table).select(cols).order('order_no', { ascending: true });
      const [c, sh, se, g, cat, sem, tm] = await Promise.all([
        q('classes', 'id, name_en, name_bn, short_form'),
        q('shifts'),
        q('sections'),
        q('academic_groups'),
        q('student_categories'),
        supabase.from('semesters').select('id, name_en, name_bn').order('level_no'),
        q('terms'),
      ]);
      setData({
        classes: (c.data as any) ?? [],
        shifts: (sh.data as any) ?? [],
        sections: (se.data as any) ?? [],
        groups: (g.data as any) ?? [],
        categories: (cat.data as any) ?? [],
        semesters: (sem.data as any) ?? [],
        terms: (tm.data as any) ?? [],
      });
      setReady(true);
    })();
  }, []);

  return { ...data, ready };
}

export const label = (o: { name_en: string; name_bn: string | null }, lang: 'en' | 'bn') =>
  lang === 'bn' && o.name_bn ? o.name_bn : o.name_en;
