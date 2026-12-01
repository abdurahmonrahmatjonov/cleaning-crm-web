import { useEffect, useRef, useState } from 'react';
import { fmtMoney } from '../api';
import type { DailyPoint } from '../types';

const SERIES = [
  { key: 'sales', label: 'Sotuv', color: 'var(--viz-1)' },
  { key: 'collected', label: "Yig'ilgan", color: 'var(--viz-2)' },
  { key: 'expenses', label: 'Xarajatlar', color: 'var(--viz-3)' },
] as const;
const H = 240, PAD = { l: 56, r: 12, t: 10, b: 24 };

const compact = (n: number) => (n >= 1e9 ? `${+(n / 1e9).toFixed(1)} mlrd` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)} mln` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)} ming` : String(Math.round(n)));
const niceStep = (max: number) => {
  const raw = Math.max(max, 1) / 4, p = 10 ** Math.floor(Math.log10(raw));
  return p * ([1, 2, 2.5, 5].find((m) => m * p >= raw) ?? 10);
};
const day = (s: string) => `${s.slice(8)}.${s.slice(5, 7)}`;

/** Sales, collected money and expenses per day: lines with a crosshair tooltip, plus a table view. */
export default function DailyChart({ data }: { data: DailyPoint[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [table]);
  useEffect(() => setAt(null), [data]);

  const step = niceStep(Math.max(...data.map((d) => Math.max(d.sales, d.collected, d.expenses)), 0));
  const top = step * 4;
  const x = (i: number) => (data.length === 1 ? (PAD.l + w - PAD.r) / 2 : PAD.l + (i * (w - PAD.l - PAD.r)) / (data.length - 1));
  const y = (v: number) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor((w - PAD.l) / 64))));
  const p = at === null ? null : data[at];
  const move = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    const i = Math.round(((clientX - r.left - PAD.l) / Math.max(1, w - PAD.l - PAD.r)) * (data.length - 1));
    setAt(Math.min(data.length - 1, Math.max(0, i)));
  };

  return (
    <div className="card viz p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-sm font-semibold">Kunlik dinamika</h2>
        <div className="flex flex-wrap gap-3 text-xs text-gray-600">
          {SERIES.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: s.color }} />{s.label}</span>)}
        </div>
        <button type="button" className="ml-auto text-xs font-medium text-brand-700 hover:underline" onClick={() => setTable((t) => !t)}>{table ? 'Grafik' : 'Jadval'}</button>
      </div>
      {table ? (
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-sm tabular-nums">
            <thead><tr><th className="th">Sana</th><th className="th !text-right">Zakazlar</th>{SERIES.map((s) => <th key={s.key} className="th !text-right">{s.label}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((d) => <tr key={d.date}><td className="td">{d.date}</td><td className="td text-right">{d.orders}</td>{SERIES.map((s) => <td key={s.key} className="td whitespace-nowrap text-right">{fmtMoney(d[s.key])}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={box} className="relative outline-none focus-visible:ring-2 focus-visible:ring-brand-600" tabIndex={0} role="group"
          aria-label="Kunlik sotuv, yig'ilgan pul va xarajatlar. Kunlar bo'yicha yurish uchun chap va o'ng tugmalar"
          onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            const d = e.key === 'ArrowLeft' ? -1 : 1;
            setAt((i) => (i === null ? (d > 0 ? 0 : data.length - 1) : Math.min(data.length - 1, Math.max(0, i + d))));
          }}>
          <svg width={w} height={H} className="block" style={{ touchAction: 'pan-y' }} aria-hidden>
            {[0, 1, 2, 3, 4].map((n) => (
              <g key={n}>
                <line x1={PAD.l} x2={w - PAD.r} y1={y(n * step)} y2={y(n * step)} stroke="var(--color-gray-200)" />
                <text x={PAD.l - 8} y={y(n * step) + 4} textAnchor="end" fontSize={11} fill="var(--color-gray-500)">{compact(n * step)}</text>
              </g>
            ))}
            {data.map((d, i) => i % every === 0 && <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" fontSize={11} fill="var(--color-gray-500)">{day(d.date)}</text>)}
            {p && <line x1={x(at!)} x2={x(at!)} y1={PAD.t} y2={H - PAD.b} stroke="var(--color-gray-400)" />}
            {SERIES.map((s) => <polyline key={s.key} points={data.map((d, i) => `${x(i)},${y(d[s.key])}`).join(' ')} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
            {(p || data.length === 1) && SERIES.map((s) => <circle key={s.key} cx={x(at ?? 0)} cy={y((p ?? data[0])[s.key])} r={4} fill={s.color} stroke="var(--color-white)" strokeWidth={2} />)}
          </svg>
          {p && (
            <div role="status" className="pointer-events-none absolute top-2 z-10 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg"
              style={x(at!) > w / 2 ? { right: w - x(at!) + 10 } : { left: x(at!) + 10 }}>
              <div className="mb-1 font-semibold">{p.date} · {p.orders} ta zakaz</div>
              {SERIES.map((s) => <div key={s.key} className="flex items-center gap-2 whitespace-nowrap"><span className="h-0.5 w-3 rounded" style={{ background: s.color }} /><span className="text-gray-500">{s.label}</span><b className="ml-auto tabular-nums">{fmtMoney(p[s.key])}</b></div>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
