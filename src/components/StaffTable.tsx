import type { StaffRow } from '../types';

const n = (v: number) => (v ? new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(v) : '—');
const COLS: [string, (s: StaffRow) => string][] = [
  ['Qabul', (s) => n(s.created)],
  ['Olib ketdi', (s) => n(s.pickedUp)],
  ['Yuvdi', (s) => n(s.washed)],
  ['Yuvdi, kv.m', (s) => n(s.washedSqm)],
  ['Upakovka', (s) => n(s.packed)],
  ['Upakovka, kv.m', (s) => n(s.packedSqm)],
  ['Yetkazdi', (s) => n(s.delivered)],
  ['Yetkazdi, kv.m', (s) => n(s.deliveredSqm)],
];

export default function StaffTable({ rows }: { rows: StaffRow[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-4 pt-4"><h2 className="text-sm font-semibold">Xodimlar unumdorligi</h2><p className="text-xs text-gray-500">Har bir bosqich bajarilgan kuni bo'yicha, zakazlar soni</p></div>
      {rows.length === 0 ? <p className="p-4 text-sm text-gray-400">Bu davrda ish bajarilmagan</p> : (
        <div className="mt-3 overflow-x-auto">
          <table className="rtable w-full">
            <thead><tr><th className="th">Xodim</th>{COLS.map(([h]) => <th key={h} className="th !text-right">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.userId}>
                  <td data-label="Xodim" className="td"><div><div className="font-medium">{s.fullName}</div><div className="text-xs text-gray-500">{s.roleName}</div></div></td>
                  {COLS.map(([h, v]) => <td key={h} data-label={h} className="td text-right">{v(s)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
