import { useApp } from '../context/AuthContext';
import { label, type Lookups } from '../lib/useLookups';

export interface Filter {
  classId: string;
  shiftId: string;
  sectionId: string;
  groupId: string;
}

export const emptyFilter: Filter = { classId: '', shiftId: '', sectionId: '', groupId: '' };

export default function ClassFilter({
  lk,
  value,
  onChange,
}: {
  lk: Lookups;
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  const { t, lang } = useApp();
  const set = (k: keyof Filter) => (e: React.ChangeEvent<HTMLSelectElement>) =>
    onChange({ ...value, [k]: e.target.value });

  const Sel = ({ k, text, list, required }: { k: keyof Filter; text: string; list: { id: string; name_en: string; name_bn: string | null }[]; required?: boolean }) => (
    <div>
      <label className="label">{text}{required && ' *'}</label>
      <select className="input" value={value[k]} onChange={set(k)}>
        <option value="">{required ? '—' : 'All'}</option>
        {list.map((o) => (
          <option key={o.id} value={o.id}>{label(o, lang)}</option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      {Sel({ k: 'classId', text: t('class'), list: lk.classes, required: true })}
      {Sel({ k: 'shiftId', text: t('shift'), list: lk.shifts })}
      {Sel({ k: 'sectionId', text: t('section'), list: lk.sections })}
      {Sel({ k: 'groupId', text: t('group'), list: lk.groups })}
    </>
  );
}
